// Sem "use client": só funções que rodam quando chamadas no navegador.

/**
 * A chave das Missões da semana no aparelho, e o apagar. Separado de missoes.ts de propósito: a casa (que vai em toda
 * tela) chama o apagarMissoes no "Apagar tudo", e não precisa levar junto o leitor das missões do core.
 */
export const CHAVE_DAS_MISSOES = "eficiencia-energetica:missoes";

const ouvintes = new Set<() => void>();

export function assinarMissoes(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

export function avisarMissoes() {
  for (const ouvinte of ouvintes) ouvinte();
}

export function armazenamentoDasMissoes(): Storage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

export function apagarMissoes() {
  try {
    armazenamentoDasMissoes()?.removeItem(CHAVE_DAS_MISSOES);
  } catch {
    // Bloqueado: não havia o que apagar.
  }
  avisarMissoes();
}
