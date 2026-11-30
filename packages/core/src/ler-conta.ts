/**
 * Foto da conta (pedido do dono, 27/11): acha o consumo (kWh), o valor a pagar e o mês no texto que a leitura da foto
 * (OCR, no aparelho) tirou da conta de luz. Cada distribuidora tem o seu modelo de conta, e a leitura de foto erra;
 * por isso a regra é achar só o que vem ao lado de uma palavra que diz o que é ("Consumo", "Total a pagar",
 * "Referência"). Na dúvida, não preenche: a pessoa digita. O que for achado vai para os campos, e a pessoa confere
 * antes de salvar.
 *
 * Mora numa entrada própria (`@ee/core/ler-conta`): só a leitura da foto usa.
 */
import { LIMITES } from "./limites";

export interface NumerosDaConta {
  kwh?: number;
  valor?: number;
  /** "AAAA-MM". */
  competencia?: string;
}

const MESES = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

/** Maiúsculas, sem acento e com um espaço só: o OCR troca acentos e espaços à toa. */
function normalizar(linha: string): string {
  return linha
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[ \t]+/g, " ")
    .trim();
}

/** "1.234,56" ou "140,25" ou "168" → número. Ponto de milhar e vírgula decimal, como na conta. */
function numeroBrasileiro(texto: string): number | undefined {
  const limpo = texto.replace(/\./g, "").replace(",", ".");
  const numero = Number(limpo);
  return Number.isFinite(numero) ? numero : undefined;
}

const DINHEIRO = /(\d{1,3}(?:\.\d{3})*,\d{2})\b/g;

const PALAVRAS_DO_VALOR = /(TOTAL A PAGAR|VALOR A PAGAR|VALOR TOTAL|TOTAL DA FATURA|VALOR DA FATURA|VALOR DO DOCUMENTO|TOTAL A PAGAR R\$)/;
const PALAVRAS_DO_CONSUMO = /(CONSUMO|FATURADO|ENERGIA ATIVA)/;
const PALAVRAS_DO_MES = /(REFERENCIA|REF\b|MES\/ANO|MES DE|CONTA DE|COMPETENCIA)/;

/** O valor a pagar: o primeiro dinheiro na linha da palavra ou na de baixo (algumas contas põem o valor embaixo). */
function acharValor(linhas: string[]): number | undefined {
  // O alerta do valor (R$ 3.000) separa a conta de casa de um número lido errado (vírgula no lugar errado).
  const maximo = LIMITES.contaValorAcompanhamento.alerta;
  for (let i = 0; i < linhas.length; i += 1) {
    const linha = linhas[i] ?? "";
    const palavra = PALAVRAS_DO_VALOR.exec(linha);
    if (!palavra) continue;
    const depois = `${linha.slice(palavra.index + palavra[0].length)} ${linhas[i + 1] ?? ""}`;
    for (const achado of depois.matchAll(DINHEIRO)) {
      const valor = numeroBrasileiro(achado[1] ?? "");
      if (valor !== undefined && valor > 0 && valor <= maximo) return valor;
    }
  }
  return undefined;
}

const NUMERO = String.raw`(\d{1,3}(?:\.\d{3})+|\d{1,6})(?:,(\d{1,2}))?`;
/** Número colado no "kWh": "168 kWh", "168kWh", "kWh 168", "(kWh): 168". */
const AO_LADO_DO_KWH = [new RegExp(`${NUMERO}\\s*KWH`), new RegExp(`KWH\\)?\\s*:?\\s*${NUMERO}(?!\\s*(?:DIAS|%))`)];

function numeroDoAchado(achado: RegExpExecArray | RegExpMatchArray): number | undefined {
  const inteiro = achado[1] ?? "";
  return numeroBrasileiro(achado[2] === undefined ? inteiro : `${inteiro},${achado[2]}`);
}

/**
 * O consumo: o número colado no "kWh", numa linha que fala de consumo. Ficam de fora as linhas da leitura do relógio
 * (o número da leitura não é o consumo), o dinheiro (R$) e o que passar do alerta do consumo (2.000 kWh): acima disso,
 * é mais provável a leitura ter errado do que a casa ter gastado tanto.
 */
function acharConsumo(linhas: string[]): number | undefined {
  const maximo = LIMITES.contaKwhAcompanhamento.alerta;
  for (const linha of linhas) {
    if (!linha.includes("KWH") || !PALAVRAS_DO_CONSUMO.test(linha) || /LEITURA/.test(linha)) continue;
    const semDinheiro = linha.replace(/R\$ ?\d{1,3}(?:\.\d{3})*,\d{2}/g, " ");
    for (const padrao of AO_LADO_DO_KWH) {
      const achado = padrao.exec(semDinheiro);
      const kwh = achado ? numeroDoAchado(achado) : undefined;
      if (kwh !== undefined && kwh >= 1 && kwh <= maximo) return Math.round(kwh);
    }
  }
  return undefined;
}

/** O mês da conta: "OUT/2026", "10/2026" ou "OUTUBRO DE 2026", na linha de uma palavra de referência. */
function acharMes(linhas: string[]): string | undefined {
  for (const linha of linhas) {
    if (!PALAVRAS_DO_MES.test(linha)) continue;
    const porNome = /\b(JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ)[A-Z]*\.?\s*(?:\/|DE)?\s*(20\d{2})\b/.exec(linha);
    if (porNome) {
      const mes = MESES.indexOf(porNome[1] ?? "") + 1;
      if (mes > 0) return `${porNome[2]}-${String(mes).padStart(2, "0")}`;
    }
    const porNumero = /\b(0?[1-9]|1[0-2])\/(20\d{2})\b/.exec(linha);
    if (porNumero) return `${porNumero[2]}-${(porNumero[1] ?? "").padStart(2, "0")}`;
  }
  return undefined;
}

/** O que dá para achar no texto da conta. Texto sem nada reconhecível devolve um objeto vazio. */
export function numerosDaConta(texto: string): NumerosDaConta {
  // Um texto enorme não é foto de conta: corta para a leitura não demorar (a conta inteira tem uns 5 mil caracteres).
  const linhas = texto.slice(0, 20_000).split(/\r?\n/).map(normalizar).filter(Boolean);
  const numeros: NumerosDaConta = {};
  const kwh = acharConsumo(linhas);
  const valor = acharValor(linhas);
  const competencia = acharMes(linhas);
  if (kwh !== undefined) numeros.kwh = kwh;
  if (valor !== undefined) numeros.valor = valor;
  if (competencia !== undefined) numeros.competencia = competencia;
  return numeros;
}
