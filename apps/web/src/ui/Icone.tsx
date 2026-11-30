"use client";

import type { ReactNode } from "react";
import { observarEntrada } from "@/ui/entradaDoIcone";
import { ANIMACAO, nomeConhecido, type NomeDoIcone } from "@/ui/nomesDosIcones";

export type { NomeDoIcone };

/**
 * Ícones desenhados para o site, de uma cor só (escolha do dono em 30/11): o traço usa a cor do texto em volta
 * (currentColor) e o preenchimento é a mesma cor, bem clara. Nos quadradinhos (IconeComFundo), é o verde do site.
 *
 * Os desenhos ficam num arquivo só, `public/icones-v2.svg` (um <symbol> por ícone): o navegador baixa uma vez e guarda,
 * e o modo sem internet também. Cinco ícones ficam aqui, desenhados por partes, porque a animação mexe numa parte só
 * (a hélice gira, a porta fecha, o dardo voa, a moeda cai, o cadeado fecha), e o <use> não deixa animar por dentro.
 *
 * Cada ícone anima uma vez quando aparece na tela (entradaDoIcone.ts + globals.css); com "menos movimento", não anima.
 * Nome desconhecido vira a tomada ("plug"), nunca um buraco.
 */
const ARQUIVO_DOS_ICONES = "/icones-v2.svg";

/** Traço de 3 px, igual ao do arquivo de ícones. */
const TRACO = { stroke: "currentColor", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const CLARO = { fill: "currentColor", fillOpacity: 0.18 } as const;
/** Os brilhos e as partes "vazias" usam a cor do papel (--folga, globals.css). */
const FOLGA = "var(--folga, #fff)";

function Ventilador() {
  return (
    <>
      <circle cx="32" cy="26" r="20" {...CLARO} {...TRACO} />
      <g className="icone-helice">
        <path d="M32 26c-2-8 2-14 8-13 4 1 3 7-8 13zM32 26c8 2 11 8 7 12-3 3-8-1-7-12zM32 26c-6 6-13 6-14 1-1-4 5-6 14-1z" fill="currentColor" />
        <circle cx="32" cy="26" r="3.5" fill={FOLGA} {...TRACO} />
      </g>
      <path d="M32 46v10M22 58h20" fill="none" {...TRACO} />
    </>
  );
}

function Geladeira() {
  return (
    <>
      <rect x="14" y="6" width="36" height="52" rx="7" {...CLARO} {...TRACO} />
      {/* O que aparece com a porta aberta: o congelador e uma prateleira. */}
      <rect x="17" y="9" width="30" height="15" rx="3" fill="currentColor" fillOpacity={0.35} />
      <path d="M19 17h26" fill="none" stroke={FOLGA} strokeWidth={2} strokeLinecap="round" />
      <g className="icone-porta">
        <rect x="14" y="6" width="36" height="20" rx="7" fill={FOLGA} {...TRACO} />
        <rect x="19.5" y="12" width="3.5" height="8" rx="1.75" fill="currentColor" />
      </g>
      <path d="M14 26h36" fill="none" {...TRACO} />
      <rect x="19.5" y="32" width="3.5" height="12" rx="1.75" fill="currentColor" />
      <path d="M19 58v3M45 58v3" fill="none" {...TRACO} />
    </>
  );
}

function Meta() {
  return (
    <>
      <g className="icone-alvo">
        <circle cx="30" cy="34" r="24" fill={FOLGA} {...TRACO} />
        <circle cx="30" cy="34" r="16" {...CLARO} {...TRACO} />
        <circle cx="30" cy="34" r="8" fill="currentColor" fillOpacity={0.45} {...TRACO} />
      </g>
      <g className="icone-dardo">
        <path d="M30 34L52 12" fill="none" {...TRACO} />
        <path d="M48 10l8-2-2 8-6 2z" fill="currentColor" {...TRACO} />
      </g>
    </>
  );
}

/** "Preço da luz": a nota fica no meio do quadrado (pedido do dono, 30/11) e a moeda cai sobre ela. */
function Dinheiro() {
  return (
    <>
      <rect x="6" y="14" width="44" height="28" rx="5" {...CLARO} {...TRACO} />
      <circle cx="28" cy="28" r="7.5" fill={FOLGA} {...TRACO} />
      <path d="M28 23.5v9M30.5 25.2c-.6-.8-1.5-1.2-2.6-1.2-1.4 0-2.4.7-2.4 1.8 0 2.6 5.2 1.4 5.2 4.1 0 1.1-1.1 1.9-2.7 1.9-1.2 0-2.2-.5-2.8-1.3" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <g className="icone-moeda">
        <circle cx="46" cy="42" r="10" fill={FOLGA} {...TRACO} />
        <path d="M46 37v10" fill="none" {...TRACO} />
      </g>
    </>
  );
}

/** "Seus dados": o arco do cadeado desce e fecha, e a fechadura gira como uma chave. */
function Cadeado() {
  return (
    <>
      <path className="icone-arco" d="M20 28v-8a12 12 0 0 1 24 0v8" fill="none" {...TRACO} />
      <rect x="12" y="28" width="40" height="28" rx="6" {...CLARO} {...TRACO} />
      <g className="icone-fechadura">
        <circle cx="32" cy="40" r="4" fill="currentColor" />
        <path d="M32 44v5" fill="none" {...TRACO} />
      </g>
    </>
  );
}

const POR_PARTES: Partial<Record<NomeDoIcone, () => ReactNode>> = {
  fan: Ventilador,
  refrigerator: Geladeira,
  meta: Meta,
  dinheiro: Dinheiro,
  cadeado: Cadeado,
};

/**
 * Um ícone. Enfeite por padrão (`aria-hidden`): o texto ao lado já diz o que é. Com `rotulo`, vira imagem com nome
 * (quando o ícone está sozinho). A cor vem do texto em volta (ex.: `text-energia`).
 */
export function Icone({ nome, className = "size-6", rotulo }: { nome: string | undefined; className?: string; rotulo?: string }) {
  const conhecido = nomeConhecido(nome);
  const Partes = POR_PARTES[conhecido];
  return (
    <svg
      ref={observarEntrada}
      viewBox="0 0 64 64"
      className={`icone shrink-0 overflow-visible ${className}`}
      data-anim={ANIMACAO[conhecido]}
      aria-hidden={rotulo ? undefined : true}
      role={rotulo ? "img" : undefined}
      aria-label={rotulo}
      focusable="false"
    >
      {Partes ? <Partes /> : <use href={`${ARQUIVO_DOS_ICONES}#${conhecido}`} />}
    </svg>
  );
}

const TAMANHOS = {
  pequeno: { fundo: "size-9 rounded-[0.7rem]", icone: "size-6" },
  medio: { fundo: "size-11 rounded-[0.85rem]", icone: "size-8" },
  grande: { fundo: "size-14 rounded-[1.05rem]", icone: "size-10" },
} as const;

/** O ícone num quadradinho verde-claro, com o desenho no verde do site. Apagado (aparelho desligado), fica cinza. */
export function IconeComFundo({ nome, tamanho = "medio", className = "", apagado = false }: { nome: string | undefined; tamanho?: keyof typeof TAMANHOS; className?: string; apagado?: boolean }) {
  const medida = TAMANHOS[tamanho];
  return (
    <span aria-hidden className={`icone-fundo grid shrink-0 place-items-center ${medida.fundo} ${apagado ? "bg-fundo text-tinta-suave opacity-70" : "bg-energia-claro text-energia"} ${className}`}>
      <Icone nome={nome} className={medida.icone} />
    </span>
  );
}
