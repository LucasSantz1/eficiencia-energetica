import { describe, expect, it } from "vitest";
import { gerarDicas, precoKwh, type Aparelho, type Dica } from "../src";
import { alternarMissao, economiaDasMissoes, escolherMissoes, inicioDaSemana, lerMissoesGuardadas, naSemanaDeHoje, semanasSeguidas, type MissoesGuardadas } from "../src/missoes";

function habito(id: string, economiaMes: number): Dica {
  return { id, tipo: "habito", titulo: id, texto: "", icone: "timer", economiaMes, economiaKwh: economiaMes, simulavel: true };
}
const troca: Dica = { id: "geladeira:nova", tipo: "troca", titulo: "Trocar a geladeira", texto: "", icone: "refrigerator", economiaMes: 30, simulavel: true };
const tomada: Dica = { id: "tomada", tipo: "geral", titulo: "Tire da tomada", texto: "", icone: "plug-zap", simulavel: false };
const procel: Dica = { id: "selo-procel", tipo: "geral", titulo: "Letra A", texto: "", icone: "badge-check", simulavel: false };

describe("inicioDaSemana", () => {
  it("volta para a segunda-feira, e domingo ainda é da semana que começou na segunda anterior", () => {
    expect(inicioDaSemana(new Date(2026, 10, 30))).toBe("2026-11-30"); // segunda
    expect(inicioDaSemana(new Date(2026, 11, 3, 23, 59))).toBe("2026-11-30"); // quinta à noite
    expect(inicioDaSemana(new Date(2026, 11, 6))).toBe("2026-11-30"); // domingo
    expect(inicioDaSemana(new Date(2027, 0, 1))).toBe("2026-12-28"); // virada do ano
  });
});

describe("escolherMissoes", () => {
  const dicas = [troca, habito("a", 20), habito("b", 10), habito("c", 5), habito("d", 2), tomada, procel];

  it("só dicas que não custam nada: nunca a troca de aparelho nem a orientação de compra", () => {
    const ids = escolherMissoes(dicas, "2026-11-30").map((m) => m.dicaId);
    expect(ids).not.toContain("geladeira:nova");
    expect(ids).not.toContain("selo-procel");
    expect(ids).toHaveLength(3);
  });

  it("a que mais economiza vem sempre; as outras mudam de uma semana para a outra", () => {
    const estaSemana = escolherMissoes(dicas, "2026-11-30").map((m) => m.dicaId);
    const proxima = escolherMissoes(dicas, "2026-12-07").map((m) => m.dicaId);
    expect(estaSemana[0]).toBe("a");
    expect(proxima[0]).toBe("a");
    expect(proxima.slice(1)).not.toEqual(estaSemana.slice(1));
    expect(escolherMissoes(dicas, "2026-11-30")).toEqual(escolherMissoes(dicas, "2026-11-30"));
  });

  it("a mesma mudança em dois aparelhos (duas lâmpadas) vira uma missão só", () => {
    const luz = (id: string, economia: number): Dica => ({ ...habito(id, economia), titulo: "Apague a luz" });
    const semanas = ["2026-11-30", "2026-12-07", "2026-12-14"].map((s) => escolherMissoes([habito("a", 9), luz("sala", 1), luz("cozinha", 0.5), tomada], s));
    for (const missoes of semanas) expect(missoes.filter((m) => m.titulo === "Apague a luz").length).toBeLessThanOrEqual(1);
    expect(semanas.flat().some((m) => m.dicaId === "cozinha")).toBe(false);
  });

  it("orientação geral entra sem valor (não dá para calcular); casa sem dicas, sem missões", () => {
    const soTomada = escolherMissoes([tomada], "2026-11-30");
    expect(soTomada).toEqual([{ dicaId: "tomada", titulo: "Tire da tomada", texto: "", icone: "plug-zap", economiaMes: undefined }]);
    expect(escolherMissoes([troca, procel], "2026-11-30")).toEqual([]);
  });
});

describe("semana e sequência", () => {
  const base: MissoesGuardadas = { semana: "2026-11-23", feitas: ["a"], semanasComMissao: ["2026-11-16", "2026-11-23"] };

  it("semana nova começa sem nada feito, mas lembra as semanas anteriores", () => {
    const hoje = naSemanaDeHoje(base, "2026-11-30");
    expect(hoje).toEqual({ semana: "2026-11-30", feitas: [], semanasComMissao: ["2026-11-16", "2026-11-23"] });
    expect(semanasSeguidas(hoje)).toBe(2);
  });

  it("marcar a primeira missão da semana soma uma semana; desmarcar a última tira", () => {
    const hoje = naSemanaDeHoje(base, "2026-11-30");
    const marcada = alternarMissao(hoje, "b");
    expect(semanasSeguidas(marcada)).toBe(3);
    expect(semanasSeguidas(alternarMissao(marcada, "b"))).toBe(2);
  });

  it("uma semana sem nada quebra a sequência", () => {
    expect(semanasSeguidas(naSemanaDeHoje(base, "2026-12-07"))).toBe(0);
  });

  it("esquece semanas de mais de 12 semanas atrás e datas no futuro", () => {
    const velho: MissoesGuardadas = { semana: "2026-01-05", feitas: [], semanasComMissao: ["2026-01-05", "2026-11-23", "2027-05-03"] };
    expect(naSemanaDeHoje(velho, "2026-11-30").semanasComMissao).toEqual(["2026-11-23"]);
  });
});

describe("lerMissoesGuardadas", () => {
  it("aceita o formato certo e recusa o resto sem lançar", () => {
    expect(lerMissoesGuardadas({ semana: "2026-11-30", feitas: ["a", "a", 3], semanasComMissao: ["2026-11-30", "ontem"] })).toEqual({ semana: "2026-11-30", feitas: ["a"], semanasComMissao: ["2026-11-30"] });
    expect(lerMissoesGuardadas(null)).toBeUndefined();
    expect(lerMissoesGuardadas({ semana: "30/11/2026" })).toBeUndefined();
    expect(lerMissoesGuardadas({ semana: "2026-11-30", feitas: "a" })).toEqual({ semana: "2026-11-30", feitas: [], semanasComMissao: [] });
  });
});

describe("economiaDasMissoes", () => {
  it("recalcula a casa com as missões juntas: duas no mesmo chuveiro não somam em dobro", () => {
    const chuveiro: Aparelho = { id: "ch", comodoId: "banheiro", catalogoId: "chuveiro", nome: "Chuveiro", quantidade: 1, potenciaW: 5500, minutosPorDia: 32, diasPorSemana: 7, banho: { banhosPorDia: 4, minutosPorBanho: 8 } };
    const residencia = { beneficio: "nenhum", ligacao: "monofasica" } as const;
    const preco = precoKwh({}, { tarifaKwh: 1 }, undefined);
    const missoes = escolherMissoes(gerarDicas({ aparelhos: [chuveiro], residencia, preco }), "2026-11-30");
    const comValor = missoes.filter((m) => m.economiaMes !== undefined);
    expect(comValor.length).toBeGreaterThan(1);
    const soma = comValor.reduce((t, m) => t + (m.economiaMes ?? 0), 0);
    const junta = economiaDasMissoes([chuveiro], missoes, residencia, preco);
    expect(junta).toBeGreaterThan(0);
    expect(junta).toBeLessThan(soma);
  });
});
