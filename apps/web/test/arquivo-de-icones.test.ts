import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { nomesNoArquivo } from "../src/ui/nomesDosIcones";

const arquivo = readFileSync(new URL("../public/icones-v2.svg", import.meta.url), "utf8");
const simbolos = [...arquivo.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]);

describe("arquivo de ícones (public/icones-v2.svg)", () => {
  it("é um XML que o navegador aceita: comentário sem '--' e todo <symbol> fechado", () => {
    // Um "--" dentro de <!-- --> invalida o arquivo inteiro, e todos os ícones somem da tela.
    for (const [, comentario] of arquivo.matchAll(/<!--([\s\S]*?)-->/g)) expect(comentario).not.toContain("--");
    expect(simbolos.length).toBe(arquivo.match(/<\/symbol>/g)?.length);
  });

  it("tem um desenho para cada nome que o componente busca nele, e nenhum sobrando", () => {
    expect([...simbolos].sort()).toEqual([...nomesNoArquivo()].sort());
  });

  it("é de uma cor só: sem cor fixa além do branco de reserva", () => {
    const cores = new Set(arquivo.match(/#[0-9a-fA-F]{3,6}\b/g) ?? []);
    expect([...cores]).toEqual(["#fff"]);
  });
});
