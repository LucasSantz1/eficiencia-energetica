"use client";

import { useMemo } from "react";
import { alternarMissao, economiaDasMissoes, escolherMissoes, inicioDaSemana, naSemanaDeHoje, semanasSeguidas, type Missao } from "@ee/core/missoes";
import { guardarMissoes, useMissoesGuardadas } from "@/infraestrutura/armazenamento/missoes";
import { useResumo } from "./resumo";

export interface MissoesDaSemana {
  missoes: Missao[];
  /** Ids das missões desta semana já marcadas como feitas. */
  feitas: string[];
  /** Semanas seguidas com pelo menos uma missão feita (contando esta, se já tiver alguma). */
  seguidas: number;
  /** R$/mês se as missões com cálculo virarem costume, todas juntas (estimativa). */
  economiaJunta: number;
  alternar: (dicaId: string) => void;
}

/**
 * Missões da semana: escolhe no core até 3 dicas que não custam nada, a partir das dicas da casa, e lembra no aparelho
 * quais a pessoa fez. A semana é a do relógio do aparelho (começa na segunda).
 */
export function useMissoesDaSemana(): MissoesDaSemana {
  const { dicas, aparelhos, residencia, preco } = useResumo();
  const guardado = useMissoesGuardadas();

  return useMemo(() => {
    const semana = inicioDaSemana(new Date());
    const missoes = residencia ? escolherMissoes(dicas, semana) : [];
    const daSemana = naSemanaDeHoje(guardado, semana);
    // Só contam as feitas que ainda são missão (o aparelho pode ter saído da casa no meio da semana).
    const feitas = daSemana.feitas.filter((id) => missoes.some((m) => m.dicaId === id));
    const economiaJunta = residencia ? economiaDasMissoes(aparelhos, missoes, residencia, preco) : 0;
    return {
      missoes,
      feitas,
      seguidas: semanasSeguidas(daSemana),
      economiaJunta,
      alternar: (dicaId: string) => guardarMissoes(alternarMissao(naSemanaDeHoje(guardado, inicioDaSemana(new Date())), dicaId)),
    };
  }, [dicas, aparelhos, residencia, preco, guardado]);
}
