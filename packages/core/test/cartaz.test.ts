import { describe, expect, it } from "vitest";
import { gerarDicas, precoKwh, resumirCasa, type Aparelho, type Dica } from "../src";
import { combinadosDoCartaz, custoDeUmUso, usosDoCartaz } from "../src/cartaz";

const PRECO = precoKwh({}, { tarifaKwh: 1 }, undefined);
const base: Aparelho = { id: "a", comodoId: "c", nome: "x", quantidade: 1, potenciaW: 0, minutosPorDia: 0, diasPorSemana: 7 };

describe("custoDeUmUso", () => {
  it("chuveiro: um banho do tamanho que a casa toma", () => {
    // 5,5 kW × 8 min = 0,733 kWh
    const r = custoDeUmUso({ ...base, catalogoId: "chuveiro", potenciaW: 5500, minutosPorDia: 32, banho: { banhosPorDia: 4, minutosPorBanho: 8 } }, PRECO);
    expect(r.uso).toBe("1 banho de 8 minutos");
    expect(r.reais).toBeCloseTo(0.7333, 3);
  });

  it("geladeira pela etiqueta: um dia, de uma unidade só", () => {
    const r = custoDeUmUso({ ...base, quantidade: 2, kwhMesInformado: 30 }, PRECO);
    expect(r).toEqual({ uso: "1 dia ligado", reais: 1 });
  });

  it("aparelho de horas: uma hora, com o ciclo do compressor", () => {
    const r = custoDeUmUso({ ...base, potenciaW: 1000, minutosPorDia: 480, fatorCiclo: 0.5 }, PRECO);
    expect(r).toEqual({ uso: "1 hora ligado", reais: 0.5 });
  });

  it("uso curto (micro-ondas): 10 minutos, que é o uso de verdade", () => {
    const r = custoDeUmUso({ ...base, potenciaW: 1200, minutosPorDia: 10 }, PRECO);
    expect(r.uso).toBe("10 minutos ligado");
    expect(r.reais).toBeCloseTo(0.2, 6);
  });
});

describe("usosDoCartaz", () => {
  it("os que mais pesam primeiro, no máximo 4, sem aparelho que não gasta", () => {
    const aparelhos = Array.from({ length: 7 }, (_, i): Aparelho => ({ ...base, id: `a${i}`, nome: `A${i}`, potenciaW: (i + 1) * 100, minutosPorDia: 120 }));
    const usos = usosDoCartaz(resumirCasa([...aparelhos, { ...base, id: "zero", nome: "Zero" }], { beneficio: "nenhum", ligacao: "monofasica" }, PRECO), PRECO);
    expect(usos.map((u) => u.nome)).toEqual(["A6", "A5", "A4", "A3"]);
  });

  it("dois aparelhos com o mesmo nome (ventilador do quarto 1 e do 2) viram uma linha só", () => {
    const ventilador = (id: string): Aparelho => ({ ...base, id, nome: "Ventilador", potenciaW: 100, minutosPorDia: 480 });
    const usos = usosDoCartaz(resumirCasa([ventilador("v1"), ventilador("v2"), { ...base, id: "tv", nome: "TV", potenciaW: 50, minutosPorDia: 120 }], { beneficio: "nenhum", ligacao: "monofasica" }, PRECO), PRECO);
    expect(usos.map((u) => u.nome)).toEqual(["Ventilador", "TV"]);
  });
});

describe("combinadosDoCartaz", () => {
  const habito = (id: string, titulo: string, economiaMes: number): Dica => ({ id, tipo: "habito", titulo, texto: "", icone: "timer", economiaMes, simulavel: true });
  const troca: Dica = { id: "g:nova", tipo: "troca", titulo: "Geladeira nova", texto: "", icone: "refrigerator", economiaMes: 50, simulavel: true };
  const dicas = [troca, habito("a", "Banho curto", 20), habito("b", "Apague a luz", 2), habito("c", "Apague a luz", 1), habito("d", "Máquina cheia", 1)];

  it("sem plano: as que mais economizam sem custo, sem repetir título e sem compra", () => {
    expect(combinadosDoCartaz(dicas, []).map((c) => c.dicaId)).toEqual(["a", "b", "d"]);
  });

  it("com plano: as do plano que não custam nada primeiro, e depois as outras", () => {
    expect(combinadosDoCartaz(dicas, ["g:nova", "d"]).map((c) => c.dicaId)).toEqual(["d", "a", "b"]);
  });

  it("com as dicas de verdade de uma casa com chuveiro, o banho curto entra", () => {
    const chuveiro: Aparelho = { ...base, id: "ch", catalogoId: "chuveiro", potenciaW: 5500, minutosPorDia: 32, banho: { banhosPorDia: 4, minutosPorBanho: 8 } };
    const reais = gerarDicas({ aparelhos: [chuveiro], residencia: { beneficio: "nenhum", ligacao: "monofasica" }, preco: PRECO });
    expect(combinadosDoCartaz(reais, []).map((c) => c.dicaId)).toContain("ch:banho-curto");
  });
});
