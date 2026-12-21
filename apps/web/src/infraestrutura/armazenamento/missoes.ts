"use client";

import { useSyncExternalStore } from "react";
import { lerMissoesGuardadas, type MissoesGuardadas } from "@ee/core/missoes";
import { armazenamentoDasMissoes, assinarMissoes, avisarMissoes, CHAVE_DAS_MISSOES } from "@/infraestrutura/armazenamento/missoes-chave";

/**
 * Missões da semana no aparelho (só aqui: não vão para a conta nem para o servidor). Chave própria e pequena, fora da
 * casa salva, para não mudar o formato da casa. Sai com "Apagar todos os meus dados" (apagarMissoes, em
 * missoes-chave.ts, chamado pela casa).
 *
 * O nosso texto tem umas centenas de caracteres; maior que TAMANHO_MAXIMO não é nosso e vale como "nada guardado".
 */
const TAMANHO_MAXIMO = 2000;

let emMemoria: { texto: string | null; valor: MissoesGuardadas | undefined } | undefined;

function lerTexto(): string | null {
  try {
    return armazenamentoDasMissoes()?.getItem(CHAVE_DAS_MISSOES) ?? null;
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

export function useMissoesGuardadas(): MissoesGuardadas | undefined {
  return useSyncExternalStore(assinarMissoes, retrato, () => undefined);
}

/** Grava. Armazenamento bloqueado ou cheio não derruba a tela: a missão só não fica lembrada. */
export function guardarMissoes(missoes: MissoesGuardadas) {
  try {
    armazenamentoDasMissoes()?.setItem(CHAVE_DAS_MISSOES, JSON.stringify(missoes));
  } catch {
    // Sem espaço ou bloqueado: segue sem lembrar.
  }
  avisarMissoes();
}
