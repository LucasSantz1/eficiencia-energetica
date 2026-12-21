"use client";

import { numerosDaConta, type NumerosDaConta } from "@ee/core/ler-conta";
import { FotoQueNaoAbre, lerTextoDaFoto, type EtapaDaLeitura } from "@/infraestrutura/ocr/navegador";

/**
 * Foto da conta → os números que deu para achar (o core decide o que é consumo, valor e mês), ou "foto-que-nao-abre"
 * quando a foto é grande demais ou não é imagem (a pessoa precisa de outra foto, não de internet). Outra falha lança.
 * Baixado só quando a pessoa escolhe a foto (ler-conta.ts importa este arquivo com import()).
 */
export async function lerContaDaFoto(foto: Blob, aoProgredir: (etapa: EtapaDaLeitura, fracao: number) => void): Promise<NumerosDaConta | "foto-que-nao-abre"> {
  try {
    return numerosDaConta(await lerTextoDaFoto(foto, aoProgredir));
  } catch (erro) {
    if (erro instanceof FotoQueNaoAbre) return "foto-que-nao-abre";
    throw erro;
  }
}
