// Sem "use client": só uma conferência do navegador, leve, para todas as telas com a conta.

export type EtapaDaLeitura = "baixando" | "lendo";

/** O celular aguenta a leitura da foto: WebAssembly, worker e abrir imagem sem travar a tela. */
export function podeLerFoto(): boolean {
  return typeof window !== "undefined" && typeof WebAssembly === "object" && typeof Worker === "function" && typeof createImageBitmap === "function";
}
