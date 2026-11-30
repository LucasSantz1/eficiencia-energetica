/**
 * Cartaz para a geladeira (pedido do dono, 27/11): uma folha A4 com quanto custa usar os aparelhos que mais pesam na
 * conta ("1 banho de 8 minutos", "1 hora de ar-condicionado") e os combinados da casa (as dicas que não custam nada).
 * Só monta os números; a folha fica no site.
 *
 * O custo de um uso é energia × preço do kWh, para um aparelho só (sem a quantidade). É estimativa: a conta real tem
 * impostos, iluminação pública e, com Tarifa Social, os primeiros kWh de graça.
 *
 * Mora numa entrada própria (`@ee/core/cartaz`): só a página do cartaz usa.
 */
import { DIAS_NO_MES, consumoMensalKwh, type PrecoKwh, type ResumoCasa } from "./calculos";
import type { Dica } from "./dicas";
import type { Aparelho } from "./tipos";

/** Quantos aparelhos cabem no cartaz com letra grande. Suposição de UX (uma folha A4), não é regra do setor. */
export const APARELHOS_NO_CARTAZ = 4;
/** Quantos combinados cabem no cartaz. Suposição de UX, não é regra do setor. */
export const COMBINADOS_NO_CARTAZ = 3;
/** Ligado 20 horas ou mais por dia conta como "o dia todo" (geladeira, roteador): o custo vai por dia. */
const MINUTOS_DO_DIA_TODO = 20 * 60;
/** Usado menos de 1 hora por dia (micro-ondas, ferro): o custo vai por 10 minutos, que é o uso de verdade. */
const MINUTOS_DE_USO_CURTO = 60;

export interface UsoDoCartaz {
  aparelhoId: string;
  nome: string;
  /** "1 banho de 8 minutos", "1 hora ligado", "10 minutos ligado", "1 dia ligado". */
  uso: string;
  reais: number;
}

export interface Combinado {
  dicaId: string;
  titulo: string;
  economiaMes?: number;
}

function reaisDeKwh(kwh: number, preco: PrecoKwh): number {
  return kwh * preco.valor;
}

/** Quanto custa um uso do aparelho (uma unidade), na medida que faz sentido para ele. */
export function custoDeUmUso(aparelho: Aparelho, preco: PrecoKwh): Pick<UsoDoCartaz, "uso" | "reais"> {
  const unidade = { ...aparelho, quantidade: 1 };
  const kw = Math.max(0, aparelho.potenciaW) / 1000;
  const ciclo = aparelho.fatorCiclo ?? 1;

  if (aparelho.banho && aparelho.banho.minutosPorBanho > 0) {
    const minutos = aparelho.banho.minutosPorBanho;
    return { uso: `1 banho de ${minutos} ${minutos === 1 ? "minuto" : "minutos"}`, reais: reaisDeKwh((kw * minutos) / 60, preco) };
  }
  // Consumo pela etiqueta (geladeira) ou ligado quase o dia todo: por dia, do jeito que a pessoa usa.
  if (aparelho.kwhMesInformado !== undefined || aparelho.minutosPorDia >= MINUTOS_DO_DIA_TODO) {
    return { uso: "1 dia ligado", reais: reaisDeKwh(consumoMensalKwh({ ...unidade, diasPorSemana: 7 }) / DIAS_NO_MES, preco) };
  }
  if (aparelho.minutosPorDia < MINUTOS_DE_USO_CURTO) {
    return { uso: "10 minutos ligado", reais: reaisDeKwh((kw * ciclo * 10) / 60, preco) };
  }
  return { uso: "1 hora ligado", reais: reaisDeKwh(kw * ciclo, preco) };
}

/** Os aparelhos que mais pesam na conta, com o custo de um uso de cada. Aparelho sem consumo fica de fora. */
export function usosDoCartaz(resumo: Pick<ResumoCasa, "aparelhos">, preco: PrecoKwh): UsoDoCartaz[] {
  return resumo.aparelhos
    .filter((item) => item.valorMes > 0)
    // Dois ventiladores com o mesmo nome dariam duas linhas iguais: fica o que mais pesa, e a vaga vai para outro.
    .filter((item, i, todos) => todos.findIndex((outro) => outro.aparelho.nome === item.aparelho.nome) === i)
    .slice(0, APARELHOS_NO_CARTAZ)
    .map(({ aparelho }) => ({ aparelhoId: aparelho.id, nome: aparelho.nome, ...custoDeUmUso(aparelho, preco) }));
}

/**
 * Os combinados da casa: primeiro as dicas do plano que não custam nada, depois as que mais economizam entre as que
 * não custam nada, até encher a lista. Comprar aparelho não é combinado de geladeira. Títulos repetidos (duas
 * lâmpadas) saem.
 */
export function combinadosDoCartaz(dicas: Dica[], plano: string[]): Combinado[] {
  const semCusto = dicas.filter((d) => d.simulavel && d.tipo === "habito");
  const escolhidas = [...semCusto.filter((d) => plano.includes(d.id)), ...semCusto.filter((d) => !plano.includes(d.id))];
  return escolhidas
    .filter((d, i, todas) => todas.findIndex((outra) => outra.titulo === d.titulo) === i)
    .slice(0, COMBINADOS_NO_CARTAZ)
    .map((d) => ({ dicaId: d.id, titulo: d.titulo, economiaMes: d.economiaMes }));
}
