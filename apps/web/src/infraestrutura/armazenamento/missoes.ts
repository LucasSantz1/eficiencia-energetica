"use client";

import { useSyncExternalStore } from "react";
import { lerMissoesGuardadas, type MissoesGuardadas } from "@ee/core/missoes";

/**
 * Missões da semana no aparelho (só aqui: não vão para a conta nem para o servidor). Chave própria e pequena, fora da
 * casa salva, para não mudar o formato da casa. Sai com "Apagar todos os meus dados" (apagarMissoes, chamado pela casa).
 */
const CHAVE_DAS_MISSOES = "eficiencia-energetica:missoes";
/** O nosso texto tem umas centenas de caracteres; maior que isto não é nosso e vale como "nada guardado". */
const TAMANHO_MAXIMO = 2000;

const ouvintes = new Set<() => void>();
let emMemoria: { texto: string | null; valor: MissoesGuardadas | undefined } | undefined;

function armazenamento(): Storage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

function lerTexto(): string | null {
  try {
    return armazenamento()?.getItem(CHAVE_DAS_MISSOES) ?? null;
  } catch {
    return null;
  }
}

function interpretar(texto: string | null): MissoesGuardadas | undefined {
  if (texto === null || texto.length > TAMANHO_MAXIMO) return undefined;
  try {
    return lerMissoesGuardadas(JSON.parse(texto));
  } catch {
    return undefined;
  }
}

/** Mesmo texto, mesmo objeto: o useSyncExternalStore pede um retrato estável. */
function retrato(): MissoesGuardadas | undefined {
  const texto = lerTexto();
  if (emMemoria?.texto !== texto) emMemoria = { texto, valor: interpretar(texto) };
  return emMemoria.valor;
}

function avisar() {
  for (const ouvinte of ouvintes) ouvinte();
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

export function useMissoesGuardadas(): MissoesGuardadas | undefined {
  return useSyncExternalStore(assinar, retrato, () => undefined);
}

/** Grava. Armazenamento bloqueado ou cheio não derruba a tela: a missão só não fica lembrada. */
export function guardarMissoes(missoes: MissoesGuardadas) {
  try {
    armazenamento()?.setItem(CHAVE_DAS_MISSOES, JSON.stringify(missoes));
  } catch {
    // Sem espaço ou bloqueado: segue sem lembrar.
  }
  avisar();
}

export function apagarMissoes() {
  try {
    armazenamento()?.removeItem(CHAVE_DAS_MISSOES);
  } catch {
    // Bloqueado: não havia o que apagar.
  }
  avisar();
}
