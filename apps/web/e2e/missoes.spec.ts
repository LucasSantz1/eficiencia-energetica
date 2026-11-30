/*
 * Missões da semana (pedido do dono, 27/11): até 3 dicas sem custo na tela de dicas, marcar como feita, a semana nova
 * começa zerada e lembra a sequência, e "Apagar todos os meus dados" leva as missões junto. As regras (qual dica entra,
 * a virada da semana, a sequência) têm teste de unidade em packages/core/test/missoes.test.ts.
 */
import type { Page } from "@playwright/test";
import { lerFixture, semearCasa, textoGuardado } from "./apoio/casa";
import { abrirAjuste } from "./apoio/telas";
import { expect, test } from "./apoio/teste";

const CHAVE = "eficiencia-energetica:missoes";
/** Uma segunda e a segunda seguinte, ao meio-dia (longe da virada do dia em qualquer fuso). */
const SEGUNDA = new Date("2026-11-30T12:00:00-03:00");
const PROXIMA_SEGUNDA = new Date("2026-12-07T12:00:00-03:00");

function missoes(pagina: Page) {
  return pagina.getByRole("region", { name: "Missões da semana" });
}

test("marca as missões da semana, completa a semana e a próxima começa zerada com a sequência", async ({ page, context }) => {
  await page.clock.setFixedTime(SEGUNDA);
  await semearCasa(context, lerFixture("casa-v2.json"));
  await page.goto("/casa/dicas");

  const regiao = missoes(page);
  await expect(regiao).toBeVisible();
  const caixas = regiao.getByRole("checkbox");
  const total = await caixas.count();
  expect(total).toBeGreaterThan(0);
  expect(total).toBeLessThanOrEqual(3);
  await expect(regiao.getByText(`0 de ${total}`)).toBeVisible();
  // Só missões sem custo: nada de trocar aparelho.
  await expect(regiao.getByText(/Trocar|nova com selo/)).toHaveCount(0);

  await caixas.first().click();
  await expect(caixas.first()).toBeChecked();
  await expect(regiao.getByText(`1 de ${total}`)).toBeVisible();

  // Fica lembrado no aparelho.
  await page.reload();
  await expect(missoes(page).getByRole("checkbox").first()).toBeChecked();

  for (let i = 1; i < total; i += 1) await missoes(page).getByRole("checkbox").nth(i).click();
  await expect(missoes(page).getByRole("status")).toContainText("Semana completa!");

  // Semana nova: tudo desmarcado; a semana passada conta na sequência e esta ainda não quebrou nada.
  await page.clock.setFixedTime(PROXIMA_SEGUNDA);
  await page.reload();
  await expect(missoes(page).getByText(`0 de ${total}`)).toBeVisible();
  await missoes(page).getByRole("checkbox").first().click();
  await expect(missoes(page).getByText("2 semanas seguidas com missão feita")).toBeVisible();
});

test("Apagar todos os meus dados leva as missões junto", async ({ page, context }) => {
  await semearCasa(context, lerFixture("casa-v2.json"));
  await page.goto("/casa/dicas");
  await missoes(page).getByRole("checkbox").first().click();
  await expect.poll(() => textoGuardado(page, CHAVE)).not.toBeNull();

  await page.goto("/casa/ajustes");
  await abrirAjuste(page, "Seus dados");
  await page.getByRole("button", { name: "Apagar todos os meus dados" }).click();
  await page.getByRole("button", { name: "Sim, apagar" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/");
  await expect.poll(() => textoGuardado(page, CHAVE)).toBeNull();
});

test("guardado estragado não derruba a tela: as missões começam do zero", async ({ page, context }) => {
  await semearCasa(context, lerFixture("casa-v2.json"));
  await context.addInitScript((chave) => localStorage.setItem(chave, "{não é json"), CHAVE);
  await page.goto("/casa/dicas");
  await expect(missoes(page).getByText(/^0 de \d$/)).toBeVisible();
});
