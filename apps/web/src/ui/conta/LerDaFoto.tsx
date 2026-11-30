"use client";

import { Camera } from "lucide-react";
import { useId, useRef, useState } from "react";
import { formatarKwh, formatarReais } from "@ee/core";
import type { NumerosDaConta } from "@ee/core/ler-conta";
import { classesDeBotao } from "@/ui/estilosDeBotao";

export type LerFoto = (foto: File, aoProgredir: (etapa: "baixando" | "lendo", fracao: number) => void) => Promise<NumerosDaConta>;

type Situacao =
  | { tipo: "parado" }
  | { tipo: "trabalhando"; etapa: "baixando" | "lendo"; fracao: number }
  | { tipo: "achou"; numeros: NumerosDaConta }
  | { tipo: "nada" }
  | { tipo: "falhou" };

/**
 * "Ler da foto da conta" (pedido do dono, 27/11): a pessoa tira ou escolhe a foto, o celular lê e preenche os campos.
 * A leitura erra às vezes: o aviso pede para conferir, e os campos continuam editáveis. Quem lê é a função `ler`, que a
 * tela passa (a interface não sabe como a leitura é feita).
 */
export function LerDaFoto({ ler, aoAchar }: { ler: LerFoto; aoAchar: (numeros: NumerosDaConta) => void }) {
  const entrada = useRef<HTMLInputElement>(null);
  const idDaAjuda = useId();
  const [situacao, setSituacao] = useState<Situacao>({ tipo: "parado" });
  const trabalhando = situacao.tipo === "trabalhando";

  async function lerFoto(foto: File | undefined) {
    if (!foto) return;
    setSituacao({ tipo: "trabalhando", etapa: "baixando", fracao: 0 });
    try {
      const numeros = await ler(foto, (etapa, fracao) => setSituacao({ tipo: "trabalhando", etapa, fracao }));
      if (numeros.kwh === undefined && numeros.valor === undefined) {
        setSituacao({ tipo: "nada" });
        return;
      }
      aoAchar(numeros);
      setSituacao({ tipo: "achou", numeros });
    } catch {
      setSituacao({ tipo: "falhou" });
    }
  }

  return (
    <div className="rounded-[var(--radius-controle)] border-2 border-dashed border-linha p-4">
      <button type="button" disabled={trabalhando} aria-describedby={idDaAjuda} onClick={() => entrada.current?.click()} className={`${classesDeBotao("secundario")} w-full`}>
        <Camera className="size-5" aria-hidden /> Ler da foto da conta
      </button>
      {/* Sem `capture`: a pessoa escolhe entre tirar a foto agora ou usar uma da galeria. */}
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(evento) => {
          void lerFoto(evento.target.files?.[0]);
          evento.target.value = "";
        }}
      />
      <p id={idDaAjuda} className="mt-2 text-[0.92rem] text-tinta-suave">
        A foto não sai do seu celular. Na primeira vez, baixa cerca de 4 MB.
      </p>
      <div role="status" className="empty:hidden">
        {situacao.tipo === "trabalhando" && (
          <div className="mt-3">
            <p className="font-bold">{situacao.etapa === "baixando" ? "Preparando a leitura…" : "Lendo a foto…"}</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-fundo" aria-hidden>
              <div className="h-full rounded-full bg-energia transition-[width] duration-300" style={{ width: `${Math.round(situacao.fracao * 100)}%` }} />
            </div>
          </div>
        )}
        {situacao.tipo === "achou" && (
          <p className="mt-3 rounded-xl bg-faisca-claro px-3 py-2">
            <strong>Achamos {textoDoQueAchou(situacao.numeros)}.</strong> Confira com a conta: a leitura da foto pode errar.
          </p>
        )}
        {situacao.tipo === "nada" && (
          <p className="mt-3 rounded-xl bg-faisca-claro px-3 py-2">Não deu para achar os números nesta foto. Tente outra, com a conta reta e bem iluminada, ou digite.</p>
        )}
        {situacao.tipo === "falhou" && <p className="mt-3 rounded-xl bg-faisca-claro px-3 py-2">Não deu para ler a foto agora. Confira a internet e tente de novo, ou digite os números.</p>}
      </div>
    </div>
  );
}

function textoDoQueAchou(numeros: NumerosDaConta): string {
  const partes = [numeros.kwh !== undefined && formatarKwh(numeros.kwh), numeros.valor !== undefined && formatarReais(numeros.valor)].filter((p): p is string => Boolean(p));
  return partes.join(" e ");
}
