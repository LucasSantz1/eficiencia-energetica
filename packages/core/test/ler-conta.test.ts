import { describe, expect, it } from "vitest";
import { numerosDaConta } from "../src/ler-conta";

// Textos no jeito que a leitura de foto devolve: acentos trocados, espaços a mais e linhas quebradas no meio. São
// modelos genéricos (não copiam a conta de nenhuma distribuidora), com os rótulos que as contas usam.
const CONTA_A = `
CONTA DE ENERGIA ELÉTRICA
Referência: OUT/2026     Vencimento: 15/11/2026
Leitura anterior 12.345   Leitura atual 12.513
Consumo (kWh) 168
Energia Ativa Fornecida TE kWh 168,00 0,31245 52,49
TOTAL A PAGAR R$ 140,25
`;

const CONTA_B = `
Mes/Ano 09/2026
CONSUMO FATURADO 30 dias 182 kWh
Valor total
R$ 151,37
`;

const CONTA_C = `
Referencia SETEMBRO DE 2026
Consumo kWh: 1.250
Total a pagar (R$) 1.024,90
`;

describe("numerosDaConta", () => {
  it("acha o consumo, o valor e o mês com os rótulos de sempre", () => {
    expect(numerosDaConta(CONTA_A)).toEqual({ kwh: 168, valor: 140.25, competencia: "2026-10" });
  });

  it("valor na linha de baixo, mês com número e consumo com os dias na mesma linha", () => {
    expect(numerosDaConta(CONTA_B)).toEqual({ kwh: 182, valor: 151.37, competencia: "2026-09" });
  });

  it("milhar com ponto e mês por extenso", () => {
    expect(numerosDaConta(CONTA_C)).toEqual({ kwh: 1250, valor: 1024.9, competencia: "2026-09" });
  });

  it("a leitura do relógio não vira consumo", () => {
    expect(numerosDaConta("Leitura atual 12513 kWh\nLeitura anterior 12345 kWh").kwh).toBeUndefined();
  });

  it("na dúvida, não preenche: número fora do razoável ou sem rótulo fica de fora", () => {
    expect(numerosDaConta("Consumo 54321 kWh\nTotal a pagar R$ 98.765,00")).toEqual({});
    expect(numerosDaConta("168 kWh\nR$ 140,25")).toEqual({});
    expect(numerosDaConta("")).toEqual({});
  });

  it("texto gigante não trava", () => {
    const grande = "x".repeat(1_000_000) + "\nConsumo 100 kWh";
    expect(numerosDaConta(grande)).toEqual({});
  });
});
