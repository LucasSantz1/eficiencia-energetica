"use client";

import { useSyncExternalStore } from "react";
import type { NumerosDaConta } from "@ee/core/ler-conta";
import { podeLerFoto, type EtapaDaLeitura } from "@/infraestrutura/ocr/suporte";

export type { EtapaDaLeitura, NumerosDaConta };

type LerContaDaFoto = (foto: Blob, aoProgredir: (etapa: EtapaDaLeitura, fracao: number) => void) => Promise<NumerosDaConta | "foto-que-nao-abre">;

/** A leitura em si (o core que acha os números e o motor) só baixa quando a pessoa escolhe a foto. */
const lerContaDaFoto: LerContaDaFoto = async (foto, aoProgredir) => (await import("./leituraDaFoto")).lerContaDaFoto(foto, aoProgredir);

// O que o navegador aguenta não muda com a página aberta: nada a assinar. No servidor (e na hidratação) vale "não",
// e o botão aparece logo depois, sem erro de hidratação.
const semAssinatura = () => () => {};
const noServidor = () => false;

/** A leitura da foto da conta, se este celular aguenta (WebAssembly e worker); se não, `undefined` e o botão não aparece. */
export function useLerContaDaFoto(): LerContaDaFoto | undefined {
  return useSyncExternalStore(semAssinatura, podeLerFoto, noServidor) ? lerContaDaFoto : undefined;
}
