"use client";

import { Printer } from "lucide-react";
import Link from "next/link";
import { formatarReais } from "@ee/core";
import { useCartaz } from "@/aplicacao/cartaz";
import { contarUso } from "@/aplicacao/uso";
import { Botao } from "@/ui/Botao";
import { classesDeBotao } from "@/ui/estilosDeBotao";

/**
 * Cartaz para a geladeira (pedido do dono, 27/11): uma folha A4, em preto e branco (imprime em qualquer impressora),
 * com quanto custa usar os aparelhos que mais pesam e os combinados da casa, para a família toda ver todo dia.
 * Na tela, a folha aparece como prévia; na impressão, só ela sai (o @page "cartaz" e a regra de impressão em globals.css).
 */
export function TelaCartaz() {
  const cartaz = useCartaz();
  const hoje = new Date().toLocaleDateString("pt-BR");

  return (
    <div className="mx-auto max-w-3xl">
      <div data-sem-impressao>
        <h1 className="text-[clamp(1.9rem,7vw,2.6rem)] leading-tight font-extrabold tracking-tight">Cartaz para a geladeira</h1>
        <p className="mt-2 max-w-[56ch] text-lg text-tinta-suave">Imprima e cole na geladeira: a família toda vê quanto custa cada uso e o que vocês combinaram.</p>
        {!cartaz.carregando && !cartaz.semPreco && (
          <div className="mt-6 flex flex-wrap gap-3">
            <Botao
              onClick={() => {
                contarUso("imprimiu");
                window.print();
              }}
            >
              <Printer className="size-5" aria-hidden /> Imprimir cartaz
            </Botao>
            <Link href="/casa/dicas" className={classesDeBotao("secundario")}>
              Mudar os combinados
            </Link>
          </div>
        )}
      </div>

      {/* Sem casa cadastrada, a Casca já mostra o "Vamos cadastrar a sua casa". */}
      {cartaz.carregando ? (
        <p className="mt-8 text-tinta-suave">Buscando o preço da luz na sua cidade…</p>
      ) : cartaz.semPreco ? (
        <p className="mt-8 rounded-[var(--radius-cartao)] bg-papel p-5">Sem o preço da luz da sua cidade agora, não dá para montar o cartaz. Tente de novo mais tarde.</p>
      ) : (
        <article aria-label="Prévia do cartaz" data-cartaz className="cartaz mt-8 rounded-[var(--radius-cartao)] border-2 border-tinta bg-papel p-6 text-tinta sm:p-10">
          <header className="border-b-4 border-tinta pb-4 print:pb-3">
            <h2 className="text-[clamp(1.7rem,6vw,2.6rem)] leading-tight font-extrabold tracking-tight">A conta de luz da nossa casa</h2>
            <p className="mt-2 text-xl">
              Cerca de <strong className="numeros text-[1.6em] font-extrabold">{formatarReais(cartaz.contaMes)}</strong> por mês
            </p>
            {cartaz.metaMensal !== undefined && (
              <p className="mt-1 text-xl">
                Nossa meta: pagar até <strong className="numeros font-extrabold">{formatarReais(cartaz.metaMensal)}</strong>
              </p>
            )}
          </header>

          {cartaz.usos.length > 0 && (
            <section aria-labelledby="cartaz-custa" className="mt-6 print:mt-4">
              <h3 id="cartaz-custa" className="text-2xl font-extrabold">
                Quanto custa
              </h3>
              <ul className="mt-3 divide-y-2 divide-tinta/15">
                {cartaz.usos.map((u) => (
                  <li key={u.aparelhoId} className="flex items-baseline justify-between gap-4 py-2.5 print:py-1.5">
                    <span className="min-w-0">
                      <span className="block text-xl leading-snug font-bold">{u.nome}</span>
                      <span className="block text-lg text-tinta-suave">{u.uso}</span>
                    </span>
                    <strong className="numeros shrink-0 text-[1.75rem] font-extrabold">{formatarReais(u.reais)}</strong>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {cartaz.combinados.length > 0 && (
            <section aria-labelledby="cartaz-combinados" className="mt-6 print:mt-4">
              <h3 id="cartaz-combinados" className="text-2xl font-extrabold">
                Nossos combinados
              </h3>
              <ul className="mt-3 space-y-3 print:mt-2 print:space-y-2">
                {cartaz.combinados.map((c) => (
                  <li key={c.dicaId} className="flex items-start gap-3">
                    <span className="mt-1 size-6 shrink-0 rounded-md border-[3px] border-tinta" aria-hidden />
                    <span>
                      <span className="block text-xl leading-snug font-bold">{c.titulo}</span>
                      {c.economiaMes !== undefined && c.economiaMes >= 0.5 && <span className="block text-lg text-tinta-suave">Economiza cerca de {formatarReais(c.economiaMes)} por mês</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <footer className="mt-8 print:mt-5 break-inside-avoid border-t-2 border-tinta/30 pt-3 text-[0.95rem] text-tinta-suave">
            <p>
              Estimativa de {hoje}, com o preço do kWh de {formatarReais(cartaz.preco.valor)}
              {cartaz.preco.incluiImpostos ? ", com impostos" : ", sem impostos"}. A conta real muda com impostos e iluminação pública.
              {cartaz.tarifaSocial && " Com a Tarifa Social, os primeiros 80 kWh do mês são de graça: o custo é do que passa disso."}
            </p>
            <p className="mt-1 font-bold">Feito no Eficiência Energética, de graça.</p>
          </footer>
        </article>
      )}
    </div>
  );
}
