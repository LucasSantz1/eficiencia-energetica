/**
 * Missões da semana (pedido do dono, 27/11): toda segunda-feira, até 3 dicas da casa para experimentar na semana. A
 * pessoa marca o que fez e vê quanto a conta cairia se aquilo virar costume. Nada sai do aparelho.
 *
 * Só entram dicas que não custam nada (hábitos e as orientações gerais "tire da tomada" e "teste de fuga"): missão de
 * uma semana não pode pedir para comprar geladeira. A dica que mais economiza vem sempre; as outras mudam a cada
 * semana, para a lista não ficar parada.
 *
 * Mora numa entrada própria (`@ee/core/missoes`): só a tela de dicas usa.
 */
import { resumirCasa, type PrecoKwh } from "./calculos";
import { simularPlano, type Dica } from "./dicas";
import type { Aparelho, Residencia } from "./tipos";

/** Quantas missões por semana. Suposição de produto (pouco o bastante para dar conta), não é regra do setor. */
export const MISSOES_POR_SEMANA = 3;
/** Quantas semanas o aparelho lembra, para contar as semanas seguidas. Um trimestre basta para a contagem. */
export const SEMANAS_GUARDADAS = 12;

/** Orientações gerais que valem como missão: não custam nada e dá para fazer numa semana. */
const GERAIS_QUE_VALEM = ["tomada", "fuga"];

export interface Missao {
  dicaId: string;
  titulo: string;
  texto: string;
  icone: string;
  /** R$/mês se virar costume; sem valor nas orientações gerais (não dá para calcular). */
  economiaMes?: number;
}

/** O que o aparelho guarda: a semana das missões, as feitas nela e as semanas em que a pessoa fez alguma. */
export interface MissoesGuardadas {
  /** Segunda-feira da semana, "AAAA-MM-DD". */
  semana: string;
  feitas: string[];
  semanasComMissao: string[];
}

const DIA_MS = 24 * 60 * 60 * 1000;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

function doisDigitos(n: number): string {
  return String(n).padStart(2, "0");
}

/** A segunda-feira da semana da data, no relógio do aparelho da pessoa ("AAAA-MM-DD"). */
export function inicioDaSemana(data: Date): string {
  // getDay(): 0 é domingo. A semana começa na segunda, então domingo volta 6 dias.
  const voltar = (data.getDay() + 6) % 7;
  const segunda = new Date(data.getFullYear(), data.getMonth(), data.getDate() - voltar);
  return `${segunda.getFullYear()}-${doisDigitos(segunda.getMonth() + 1)}-${doisDigitos(segunda.getDate())}`;
}

/** Número da semana contado desde 1970, para girar a lista e contar semanas seguidas sem depender de fuso. */
function numeroDaSemana(semana: string): number {
  const [ano = 0, mes = 1, dia = 1] = semana.split("-").map(Number);
  return Math.round(Date.UTC(ano, mes - 1, dia) / DIA_MS / 7);
}

function valeComoMissao(dica: Dica): boolean {
  return (dica.simulavel && dica.tipo === "habito") || GERAIS_QUE_VALEM.includes(dica.id);
}

function paraMissao(dica: Dica): Missao {
  return { dicaId: dica.id, titulo: dica.titulo, texto: dica.texto, icone: dica.icone, economiaMes: dica.simulavel ? dica.economiaMes : undefined };
}

/**
 * As missões da semana, a partir das dicas da casa (já em ordem, da que mais economiza para a que menos). A primeira
 * é sempre a melhor; as outras giram pela lista, uma janela por semana. Mesma semana e mesmas dicas, mesmas missões.
 */
export function escolherMissoes(dicas: Dica[], semana: string): Missao[] {
  // A mesma mudança em dois aparelhos (duas lâmpadas) tem o mesmo título: fica só a primeira, a que mais economiza.
  const candidatas = dicas.filter(valeComoMissao).filter((d, i, todas) => todas.findIndex((outra) => outra.titulo === d.titulo) === i);
  const [melhor, ...resto] = candidatas;
  if (!melhor) return [];
  const vagas = Math.min(MISSOES_POR_SEMANA - 1, resto.length);
  const inicio = resto.length === 0 ? 0 : (numeroDaSemana(semana) * vagas) % resto.length;
  const giradas = Array.from({ length: vagas }, (_, i) => resto[(inicio + i) % resto.length]).filter((d): d is Dica => d !== undefined);
  return [melhor, ...giradas].map(paraMissao);
}

/** O guardado, posto na semana de hoje: semana nova começa sem nada feito, e as semanas antigas demais saem. */
export function naSemanaDeHoje(guardado: MissoesGuardadas | undefined, semana: string): MissoesGuardadas {
  const recentes = (guardado?.semanasComMissao ?? []).filter((s) => {
    const distancia = numeroDaSemana(semana) - numeroDaSemana(s);
    return distancia >= 0 && distancia < SEMANAS_GUARDADAS;
  });
  if (!guardado || guardado.semana !== semana) return { semana, feitas: [], semanasComMissao: recentes };
  return { ...guardado, semanasComMissao: recentes };
}

/** Marca ou desmarca uma missão. A semana conta como "com missão" enquanto houver pelo menos uma feita. */
export function alternarMissao(guardado: MissoesGuardadas, dicaId: string): MissoesGuardadas {
  const feitas = guardado.feitas.includes(dicaId) ? guardado.feitas.filter((id) => id !== dicaId) : [...guardado.feitas, dicaId];
  const outras = guardado.semanasComMissao.filter((s) => s !== guardado.semana);
  return { ...guardado, feitas, semanasComMissao: feitas.length > 0 ? [...outras, guardado.semana].sort() : outras };
}

/**
 * Quantas semanas seguidas com pelo menos uma missão feita, até a semana de hoje. A semana de hoje ainda sem nada não
 * quebra a sequência (ela ainda está acontecendo): conta a partir da semana passada.
 */
export function semanasSeguidas(guardado: MissoesGuardadas): number {
  const feitas = new Set(guardado.semanasComMissao.map(numeroDaSemana));
  let semana = numeroDaSemana(guardado.semana);
  if (!feitas.has(semana)) semana -= 1;
  let total = 0;
  while (feitas.has(semana)) {
    total += 1;
    semana -= 1;
  }
  return total;
}

/**
 * Quanto a conta cai se as missões com cálculo virarem costume, todas juntas. Não é a soma de cada uma: duas missões
 * no mesmo aparelho e o consumo mínimo mudam o total, então a casa é recalculada com todas aplicadas.
 */
export function economiaDasMissoes(aparelhos: Aparelho[], missoes: Missao[], residencia: Pick<Residencia, "beneficio" | "ligacao" | "contaReferencia">, preco: PrecoKwh): number {
  const comCalculo = missoes.filter((m) => m.economiaMes !== undefined).map((m) => m.dicaId);
  if (comCalculo.length === 0) return 0;
  const antes = resumirCasa(aparelhos, residencia, preco).conta.valor;
  const depois = resumirCasa(simularPlano(aparelhos, comCalculo), residencia, preco).conta.valor;
  return Math.max(0, antes - depois);
}

function listaDeTextos(valor: unknown, maximo: number, valido: (s: string) => boolean): string[] {
  if (!Array.isArray(valor)) return [];
  return valor.filter((v): v is string => typeof v === "string" && v.length <= 80 && valido(v)).slice(0, maximo);
}

/** Lê o que veio do aparelho (pode ser qualquer coisa). O que não for do formato vira "nada guardado". */
export function lerMissoesGuardadas(bruto: unknown): MissoesGuardadas | undefined {
  if (typeof bruto !== "object" || bruto === null) return undefined;
  const semana = Reflect.get(bruto, "semana");
  if (typeof semana !== "string" || !DATA.test(semana)) return undefined;
  return {
    semana,
    feitas: [...new Set(listaDeTextos(Reflect.get(bruto, "feitas"), MISSOES_POR_SEMANA * 4, () => true))],
    semanasComMissao: [...new Set(listaDeTextos(Reflect.get(bruto, "semanasComMissao"), SEMANAS_GUARDADAS, (s) => DATA.test(s)))].sort(),
  };
}
