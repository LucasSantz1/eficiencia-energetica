"use client";

import { useMemo } from "react";
import type { PrecoKwh } from "@ee/core";
import { combinadosDoCartaz, usosDoCartaz, type Combinado, type UsoDoCartaz } from "@ee/core/cartaz";
import { useCasa } from "./casa";
import { useResumo } from "./resumo";

export interface Cartaz {
  carregando: boolean;
  /** Sem o preço da luz da cidade, os valores não saem. */
  semPreco: boolean;
  contaMes: number;
  metaMensal: number | undefined;
  usos: UsoDoCartaz[];
  combinados: Combinado[];
  preco: PrecoKwh;
  tarifaSocial: boolean;
}

/** Cartaz para a geladeira (27/11): junta a estimativa da casa, a meta e o plano, e pede ao core o que vai na folha. */
export function useCartaz(): Cartaz {
  const { resumo, dicas, plano, preco, residencia, carregando, arquivo } = useResumo();
  const metaMensal = useCasa((s) => s.metaMensal);
  return useMemo(
    () => ({
      carregando: carregando && !arquivo,
      semPreco: preco.valor <= 0,
      contaMes: resumo.conta.valor,
      metaMensal,
      usos: usosDoCartaz(resumo, preco),
      combinados: combinadosDoCartaz(dicas, plano),
      preco,
      tarifaSocial: residencia?.beneficio === "tarifa-social",
    }),
    [resumo, dicas, plano, preco, residencia, carregando, arquivo, metaMensal],
  );
}
