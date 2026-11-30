"use client";

import { lazy, Suspense } from "react";
import type { NumerosDaConta } from "@ee/core/ler-conta";
import { Campo } from "@/ui/Campo";
import { Entrada } from "@/ui/Entrada";
import type { LerFoto } from "./LerDaFoto";
import type { CamposDaContaEstado } from "./useCamposDaConta";

// O "Ler da foto da conta" só baixa nas telas que o oferecem, quando a folha da conta abre.
const LerDaFoto = lazy(() => import("./LerDaFoto").then((m) => ({ default: m.LerDaFoto })));

/**
 * Os dois campos da conta de luz (consumo e valor), iguais no cadastro, nos Ajustes e no acompanhamento. Os rótulos e
 * as ajudas continuam os de cada tela; o estado vem do `useCamposDaConta`, na tela que tem o botão de salvar.
 *
 * Em cima, quando a tela passa `lerFoto`, o "Ler da foto da conta", que preenche os campos para a pessoa conferir
 * (27/11). O mês achado na foto vai para `aoAcharMes`, se a tela tiver mês.
 */
export function CamposDaConta({
  campos,
  textos,
  className,
  lerFoto,
  aoAcharMes,
}: {
  campos: CamposDaContaEstado;
  textos: { consumo: string; ajudaDoConsumo: string; valor: string; ajudaDoValor?: string };
  className?: string;
  lerFoto?: LerFoto;
  aoAcharMes?: (competencia: string) => void;
}) {
  const { ids, kwh, valor, iluminacao, alertaDoPreco } = campos;
  const preencher = (numeros: NumerosDaConta) => {
    if (numeros.kwh !== undefined) kwh.aoMudar(String(numeros.kwh));
    if (numeros.valor !== undefined) valor.aoMudar(numeros.valor.toFixed(2).replace(".", ","));
    if (numeros.competencia !== undefined) aoAcharMes?.(numeros.competencia);
  };
  // O "Confere os dois números?" fica embaixo do valor, mas fala dos dois: o consumo também aponta para ele (T6).
  const alertaDoValor = valor.alerta ?? alertaDoPreco;
  const descreveOPreco = alertaDoPreco && !valor.erro && !valor.alerta ? `${ids.valor}-alerta` : undefined;
  return (
    <div className={className}>
      {lerFoto && (
        <Suspense fallback={null}>
          <LerDaFoto ler={lerFoto} aoAchar={preencher} />
        </Suspense>
      )}
      <Campo rotulo={textos.consumo} id={ids.kwh} ajuda={textos.ajudaDoConsumo} erro={kwh.erro} alerta={kwh.alerta}>
        <Entrada
          id={ids.kwh}
          inputMode="decimal"
          sufixo="kWh"
          placeholder="Ex.: 150"
          value={kwh.texto}
          onChange={(e) => kwh.aoMudar(e.target.value)}
          onBlur={kwh.aoSair}
          aria-describedby={descreveOPreco}
        />
      </Campo>
      <Campo rotulo={textos.valor} id={ids.valor} ajuda={textos.ajudaDoValor} erro={valor.erro} alerta={alertaDoValor}>
        <Entrada id={ids.valor} inputMode="decimal" prefixo="R$" placeholder="Ex.: 135,90" value={valor.texto} onChange={(e) => valor.aoMudar(e.target.value)} onBlur={valor.aoSair} />
      </Campo>
      {/* Opcional (HIS-104): sem valor médio com fonte, vazio é o caminho "não sei". */}
      {ids.iluminacao && (
        <Campo rotulo="Taxa de iluminação pública (opcional)" id={ids.iluminacao} ajuda="Está na sua conta de luz, na linha da iluminação pública. Se não achar, deixe vazio." erro={iluminacao.erro} alerta={iluminacao.alerta}>
          <Entrada id={ids.iluminacao} inputMode="decimal" prefixo="R$" placeholder="Ex.: 12,50" value={iluminacao.texto} onChange={(e) => iluminacao.aoMudar(e.target.value)} onBlur={iluminacao.aoSair} />
        </Campo>
      )}
    </div>
  );
}
