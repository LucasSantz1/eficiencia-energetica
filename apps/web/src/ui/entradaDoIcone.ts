/**
 * Faz cada ícone animar uma vez quando aparece na tela (pedido do dono, 30/11: "na entrada, não quando passar o
 * dedo"). Um observador só para o site inteiro: o ícone entra na fila quando é desenhado e sai dela quando aparece.
 * O JavaScript só marca `data-entrou`; quem anima é o CSS (globals.css), com transform e opacity, sem nada por quadro.
 *
 * Ícones que aparecem juntos entram um depois do outro (`--atraso-icone`), até um limite, para uma lista longa não
 * ficar esperando. Com "menos movimento" no celular, nada é observado nem marcado.
 */
const INTERVALO_MS = 110;
const MAXIMO_NA_FILA = 8;

let observador: IntersectionObserver | undefined;

function marcarEntrada(entradas: IntersectionObserverEntry[]) {
  let posicao = 0;
  for (const entrada of entradas) {
    if (!entrada.isIntersecting) continue;
    const icone = entrada.target;
    observador?.unobserve(icone);
    if (!(icone instanceof SVGElement)) continue;
    // No quadradinho (IconeComFundo), o atraso fica nele, para ele e o desenho dentro entrarem juntos.
    const fundo = icone.parentElement?.classList.contains("icone-fundo") ? icone.parentElement : icone;
    fundo.style.setProperty("--atraso-icone", `${Math.min(posicao, MAXIMO_NA_FILA) * INTERVALO_MS}ms`);
    icone.dataset.entrou = "";
    posicao += 1;
  }
}

function podeAnimar(): boolean {
  return typeof IntersectionObserver !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Ref do <svg> do ícone (React 19: a função devolvida é a limpeza, quando o ícone sai da tela). */
export function observarEntrada(icone: SVGSVGElement | null): (() => void) | undefined {
  if (!icone || "entrou" in icone.dataset || !podeAnimar()) return undefined;
  observador ??= new IntersectionObserver(marcarEntrada, { threshold: 0.6 });
  observador.observe(icone);
  return () => observador?.unobserve(icone);
}
