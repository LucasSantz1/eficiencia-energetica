// Sem "use client": só uma função, chamada no navegador pelo "Apagar todos os meus dados".

/**
 * O tesseract.js guarda o dicionário de português no IndexedDB (base "keyval-store", do idb-keyval) para não baixar de
 * novo. Não é dado da pessoa (é igual para todo mundo), mas o "Apagar todos os meus dados" apaga o que o site deixou
 * no aparelho (B3 da seguranca; /privacidade). Separado do navegador.ts para a casa não levar o código da leitura.
 */
export function apagarDicionarioDaLeitura() {
  try {
    if (typeof indexedDB !== "undefined") indexedDB.deleteDatabase("keyval-store");
  } catch {
    // Bloqueado: não havia o que apagar.
  }
}
