import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { VERSAO_DO_MOTOR } from "../src/infraestrutura/ocr/navegador";

describe("motor da leitura da foto", () => {
  it("a pasta /ocr/<versão> do navegador é a do tesseract.js do package.json (o build copia para ela)", () => {
    const pacote: unknown = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
    const dependencias = typeof pacote === "object" && pacote !== null ? Reflect.get(pacote, "dependencies") : undefined;
    expect(Reflect.get(dependencias ?? {}, "tesseract.js")).toBe(VERSAO_DO_MOTOR);
  });
});
