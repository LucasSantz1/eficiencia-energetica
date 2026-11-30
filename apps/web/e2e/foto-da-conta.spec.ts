/*
 * Foto da conta (pedido do dono, 27/11): "Ler da foto da conta" lê no próprio navegador (tesseract.js, servido de
 * /ocr/) e preenche os campos para a pessoa conferir. A foto aqui é uma conta de exemplo desenhada no teste (sem marca
 * de distribuidora). As regras de achar os números têm teste de unidade em packages/core/test/ler-conta.test.ts.
 */
import type { Browser } from "@playwright/test";
import { lerFixture, semearCasa } from "./apoio/casa";
import { expect, test } from "./apoio/teste";

/** Desenha uma conta de exemplo, com letra grande e bem nítida, e devolve o PNG (o que a câmera do celular daria). */
async function fotoDeConta(browser: Browser): Promise<Buffer> {
  const pagina = await browser.newPage({ viewport: { width: 900, height: 620 } });
  await pagina.setContent(`<body style="margin:0;background:#fff;font:32px/1.6 Arial,sans-serif;color:#111;padding:40px">
    <div>CONTA DE ENERGIA ELETRICA</div>
    <div>Referencia: OUT/2026</div>
    <div>Leitura anterior 12.345 Leitura atual 12.513</div>
    <div>Consumo (kWh) 168</div>
    <div>TOTAL A PAGAR R$ 140,25</div></body>`);
  const png = await pagina.screenshot();
  await pagina.close();
  return png;
}

test("acompanhamento: lê a foto, preenche o consumo, o valor e o mês, e pede para conferir", async ({ page, context, browser }) => {
  test.setTimeout(120_000);
  await semearCasa(context, lerFixture("casa-v2.json"));
  await page.goto("/casa");
  await page.getByRole("button", { name: /Anotar (outra )?conta/ }).first().click();
  const folha = page.getByRole("dialog", { name: "Anotar conta de luz" });
  await expect(folha.getByRole("button", { name: "Ler da foto da conta" })).toBeVisible();

  await folha.locator('input[type="file"]').setInputFiles({ name: "conta.png", mimeType: "image/png", buffer: await fotoDeConta(browser) });
  await expect(folha.getByRole("status").filter({ hasText: "Achamos" })).toContainText("Confira com a conta", { timeout: 90_000 });
  await expect(folha.getByRole("textbox", { name: "Consumo" })).toHaveValue("168");
  await expect(folha.getByRole("textbox", { name: "Valor total" })).toHaveValue("140,25");
  await expect(folha.getByLabel("Mês da conta")).toHaveValue("2026-10");
});

test("foto sem números de conta: avisa e não muda os campos", async ({ page, context, browser }) => {
  test.setTimeout(120_000);
  await semearCasa(context, lerFixture("casa-v2.json"));
  await page.goto("/casa");
  await page.getByRole("button", { name: /Anotar (outra )?conta/ }).first().click();
  const folha = page.getByRole("dialog", { name: "Anotar conta de luz" });
  const pagina = await browser.newPage({ viewport: { width: 600, height: 300 } });
  await pagina.setContent('<body style="font:40px Arial;padding:40px">Bom dia, tudo bem?</body>');
  const foto = await pagina.screenshot();
  await pagina.close();
  await folha.locator('input[type="file"]').setInputFiles({ name: "outra.png", mimeType: "image/png", buffer: foto });
  await expect(folha.getByRole("status").filter({ hasText: "Não deu para achar os números" })).toBeVisible({ timeout: 90_000 });
  await expect(folha.getByRole("textbox", { name: "Consumo" })).toHaveValue("");
});

test("arquivo que não é foto: pede outra foto (não fala de internet)", async ({ page, context }) => {
  await semearCasa(context, lerFixture("casa-v2.json"));
  await page.goto("/casa");
  await page.getByRole("button", { name: /Anotar (outra )?conta/ }).first().click();
  const folha = page.getByRole("dialog", { name: "Anotar conta de luz" });
  await folha.locator('input[type="file"]').setInputFiles({ name: "conta.txt", mimeType: "text/plain", buffer: Buffer.from("Consumo 168 kWh") });
  await expect(folha.getByRole("status").filter({ hasText: "Não deu para abrir esta foto" })).toBeVisible();
});

test("o motor da leitura tem CSP própria com WebAssembly, e as páginas continuam sem", async ({ request }) => {
  const doMotor = (await request.get("/ocr/7.0.0/worker.min.js")).headers()["content-security-policy"] ?? "";
  expect(doMotor).toContain("'wasm-unsafe-eval'");
  expect(doMotor).not.toContain("'unsafe-eval'");
  expect(doMotor).not.toContain("'unsafe-inline'");
  const daPagina = (await request.get("/casa")).headers()["content-security-policy"] ?? "";
  expect(daPagina).not.toContain("wasm-unsafe-eval");
});
