"use client";

import { createWorker, OEM } from "tesseract.js";

/**
 * O tesseract.js em si. Fica num arquivo próprio só para ser baixado sob demanda: o navegador.ts o importa com
 * import() quando a pessoa toca em "Ler da foto", e as outras telas nunca baixam este código.
 */
export async function reconhecerTexto(imagem: HTMLCanvasElement, pasta: string, aoProgredir: (status: string, fracao: number) => void): Promise<string> {
  const worker = await createWorker("por", OEM.LSTM_ONLY, {
    workerPath: `${pasta}/worker.min.js`,
    corePath: pasta,
    langPath: pasta,
    // Sem blob: a CSP só deixa worker do próprio site ('self').
    workerBlobURL: false,
    gzip: true,
    logger: (mensagem) => aoProgredir(mensagem.status, mensagem.progress),
  });
  try {
    const { data } = await worker.recognize(imagem);
    return data.text;
  } finally {
    await worker.terminate();
  }
}
