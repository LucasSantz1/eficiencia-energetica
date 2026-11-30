"use client";

import { Check, Flame, PartyPopper } from "lucide-react";
import { formatarReais } from "@ee/core";
import { useMissoesDaSemana } from "@/aplicacao/missoes";
import { IconeComFundo } from "@/ui/Icone";

/**
 * Missões da semana (pedido do dono, 27/11): até 3 dicas que não custam nada, para experimentar até domingo. A pessoa
 * marca o que fez; o valor é o que a conta cairia se aquilo virar costume (estimativa). Fica só no aparelho.
 */
export function MissoesDaSemana() {
  const { missoes, feitas, seguidas, economiaJunta, alternar } = useMissoesDaSemana();
  if (missoes.length === 0) return null;

  const total = missoes.length;
  const quantas = feitas.length;
  const completa = quantas === total;

  return (
    <section id="missoes" aria-labelledby="titulo-missoes" className="mt-8 scroll-mt-24 rounded-[var(--radius-cartao)] bg-papel p-5 sm:p-6 lg:mt-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="titulo-missoes" className="text-[1.375rem] leading-tight font-bold tracking-tight">
            Missões da semana
          </h2>
          <p className="mt-1 text-tinta-suave">Experimente até domingo. Na segunda, chegam missões novas.</p>
        </div>
        <p className="numeros shrink-0 rounded-full bg-energia-claro px-3 py-1 font-bold text-energia-forte" aria-live="polite">
          {quantas} de {total}
        </p>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-fundo" aria-hidden>
        <div className="h-full rounded-full bg-energia transition-[width] duration-500 ease-out" style={{ width: `${(quantas / total) * 100}%` }} />
      </div>

      <ul className="mt-4 space-y-2">
        {missoes.map((m) => {
          const feita = feitas.includes(m.dicaId);
          return (
            <li key={m.dicaId}>
              <button
                type="button"
                role="checkbox"
                aria-checked={feita}
                onClick={() => alternar(m.dicaId)}
                className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left transition-[border-color,background-color] duration-200 active:scale-[0.99] ${feita ? "border-energia bg-energia-claro" : "border-separador hover:border-energia/50"}`}
              >
                <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 ${feita ? "border-energia bg-energia text-white" : "border-tinta-suave/50"}`} aria-hidden>
                  {feita && <Check className="pulo size-4" strokeWidth={3.5} />}
                </span>
                {/* No celular, só a bolinha: o ícone tomaria a largura do texto. */}
                <span className="hidden sm:block">
                  <IconeComFundo nome={m.icone} tamanho="pequeno" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block leading-snug font-bold ${feita ? "text-tinta-suave line-through decoration-2" : ""}`}>{m.titulo}</span>
                  <span className="block text-[0.92rem] text-tinta-suave">
                    {m.economiaMes !== undefined ? `Se virar costume: ${formatarReais(m.economiaMes)} a menos por mês` : "Não custa nada e ajuda a conta"}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {completa ? (
        <p className="surgir mt-4 flex items-center gap-2 rounded-2xl bg-energia-claro px-4 py-3 font-bold text-energia-forte" role="status">
          <PartyPopper className="pulo size-6 shrink-0" aria-hidden /> Semana completa! Continue assim e a conta sente a diferença.
        </p>
      ) : (
        economiaJunta >= 0.5 && (
          <p className="mt-4 text-tinta-suave">
            Se tudo isso virar costume, a conta cai cerca de <strong className="numeros text-energia-forte">{formatarReais(economiaJunta)}</strong> por mês. É uma estimativa.
          </p>
        )
      )}

      {seguidas >= 2 && (
        <p className="mt-3 flex items-center gap-2 font-bold">
          <Flame className="size-5 shrink-0 text-alerta" aria-hidden /> {seguidas} semanas seguidas com missão feita
        </p>
      )}
    </section>
  );
}
