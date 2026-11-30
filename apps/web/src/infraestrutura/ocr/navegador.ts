"use client";

/**
 * Lê o texto de uma foto da conta de luz no próprio aparelho, com o tesseract.js (pedido do dono, 27/11: "Os dois",
 * guia visual e leitura da foto). A foto não sai do celular: o motor e o português vêm do próprio site (public/ocr/,
 * copiados no build pelo scripts/copiar-ocr.mjs) e rodam num worker. O tesseract.js só é baixado quando a pessoa
 * toca em "Ler da foto" (import dinâmico); o português fica guardado no navegador (IndexedDB) para a próxima vez.
 *
 * O worker precisa de WebAssembly: a CSP do /ocr/ tem 'wasm-unsafe-eval' (só lá; next.config.ts).
 */
export type EtapaDaLeitura = "baixando" | "lendo";

/** Foto maior que isto não é foto de conta (ou o celular não aguentaria abrir). */
export const TAMANHO_MAXIMO_DA_FOTO = 20 * 1024 * 1024;
/** O lado maior da foto é reduzido a isto: lê tão bem quanto a foto cheia e muito mais rápido em celular simples. */
const LADO_MAXIMO = 2000;
const PASTA = "/ocr";

export function podeLerFoto(): boolean {
  return typeof window !== "undefined" && typeof WebAssembly === "object" && typeof Worker === "function" && typeof createImageBitmap === "function";
}

/** Reduz a foto (e já endireita pela orientação da câmera) num canvas, que o tesseract lê direto. */
async function fotoReduzida(foto: Blob): Promise<HTMLCanvasElement> {
  const imagem = await createImageBitmap(foto, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(imagem.width * escala);
  canvas.height = Math.round(imagem.height * escala);
  canvas.getContext("2d")?.drawImage(imagem, 0, 0, canvas.width, canvas.height);
  imagem.close();
  return canvas;
}

export async function lerTextoDaFoto(foto: Blob, aoProgredir: (etapa: EtapaDaLeitura, fracao: number) => void): Promise<string> {
  if (foto.size > TAMANHO_MAXIMO_DA_FOTO) throw new Error("foto-grande");
  aoProgredir("baixando", 0);
  const imagem = await fotoReduzida(foto);
  const { reconhecerTexto } = await import("./motor");
  return reconhecerTexto(imagem, PASTA, (status, fracao) => aoProgredir(status === "recognizing text" ? "lendo" : "baixando", fracao));
}
