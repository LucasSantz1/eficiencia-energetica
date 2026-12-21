/*
 * Cartaz para a geladeira (pedido do dono, 27/11): a entrada no painel, o que a folha mostra e a impressão em uma
 * página A4 só com o cartaz. Os números têm teste de unidade em packages/core/test/cartaz.test.ts.
 */
import { lerFixture, semearCasa } from "./apoio/casa";
import { expect, test } from "./apoio/teste";

test("do painel: abre o cartaz com a conta, quanto custa cada uso e os combinados", async ({ page, context }) => {
  await semearCasa(context, lerFixture("casa-v2.json"));
  await page.goto("/casa");
  await page.getByRole("link", { name: "Cartaz para a geladeira" }).click();
  await expect(page).toHaveURL(/\/casa\/cartaz$/);
  await expect(page.getByRole("heading", { name: "Cartaz para a geladeira", level: 1 })).toBeVisible();

  const cartaz = page.getByRole("article", { name: "Prévia do cartaz" });
  await expect(cartaz.getByRole("heading", { name: "A conta de luz da nossa casa" })).toBeVisible();
  await expect(cartaz.getByText(/^Cerca de R\$\s[\d.,]+ por mês$/)).toBeVisible();
  // O chuveiro é o que mais pesa na casa de exemplo: entra com o custo de um banho.
  const custa = cartaz.getByRole("region", { name: "Quanto custa" });
  await expect(custa.getByRole("listitem").first()).toContainText(/Chuveiro.*1 banho de \d+ minutos.*R\$/);
  await expect(custa.getByRole("listitem")).toHaveCount(4);
  // Combinados: só o que não custa nada.
  const combinados = cartaz.getByRole("region", { name: "Nossos combinados" });
  await expect(combinados.getByRole("listitem").first()).toBeVisible();
  await expect(combinados.getByText(/Trocar|nova com selo/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Imprimir cartaz" })).toBeVisible();
});

test("imprime em uma folha A4, sem o cabeçalho do site nem os botões, mesmo com meta e a lista cheia", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "page.pdf só existe no Chromium");
  const casa = lerFixture("casa-v2.json");
  // Com meta: a folha mais cheia que o cartaz monta (4 aparelhos, 3 combinados, a meta e a nota da Tarifa Social).
  await semearCasa(context, { ...casa, state: { ...casa.state, metaMensal: 90 } });
  await page.goto("/casa/cartaz");
  const cartaz = page.getByRole("article", { name: "Prévia do cartaz" });
  await expect(cartaz.getByText("Nossa meta: pagar até R$ 90,00")).toBeVisible();
  await expect(cartaz.getByRole("region", { name: "Nossos combinados" }).getByRole("listitem")).toHaveCount(3);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Imprimir cartaz" })).toBeHidden();
  await expect(page.getByRole("banner").first()).toBeHidden();
  const pdf = await page.pdf({ preferCSSPageSize: true });
  // Cada página do PDF tem um "/Type /Page" (o "/Pages" é a lista).
  const paginas = pdf.toString("latin1").match(/\/Type\s*\/Page(?!s)/g)?.length ?? 0;
  expect(paginas).toBe(1);
});
