"use client";

import { useSyncExternalStore } from "react";
import { numerosDaConta, type NumerosDaConta } from "@ee/core/ler-conta";
import { lerTextoDaFoto, podeLerFoto, type EtapaDaLeitura } from "@/infraestrutura/ocr/navegador";

export type { EtapaDaLeitura, NumerosDaConta };

/** Foto da conta → os números que deu para achar (o core decide o que é consumo, valor e mês). */
async function lerContaDaFoto(foto: Blob, aoProgredir: (etapa: EtapaDaLeitura, fracao: number) => void): Promise<NumerosDaConta> {
  return numerosDaConta(await lerTextoDaFoto(foto, aoProgredir));
}

// O que o navegador aguenta não muda com a página aberta: nada a assinar. No servidor (e na hidratação) vale "não",
// e o botão aparece logo depois, sem erro de hidratação.
const semAssinatura = () => () => {};
const noServidor = () => false;

/** A leitura da foto da conta, se este celular aguenta (WebAssembly e worker); se não, `undefined` e o botão não aparece. */
export function useLerContaDaFoto(): typeof lerContaDaFoto | undefined {
  return useSyncExternalStore(semAssinatura, podeLerFoto, noServidor) ? lerContaDaFoto : undefined;
}
