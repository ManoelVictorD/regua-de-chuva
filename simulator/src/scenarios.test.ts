import { describe, expect, it } from "vitest";
import { CONFIG_PADRAO, resumir } from "./regua.js";
import { SCENARIOS, generateScenario } from "./scenarios.js";
describe("cenários de cheia", () => {
  it("cinco cenários determinísticos de 37 leituras", () => {
    expect(SCENARIOS).toHaveLength(5);
    for (const s of SCENARIOS) {
      const a = generateScenario(s.id, CONFIG_PADRAO);
      expect(a).toHaveLength(37);
      expect(a).toEqual(generateScenario(s.id, CONFIG_PADRAO));
      for (const l of a) if (l.nivelCm !== null) expect(l.nivelCm).toBeGreaterThanOrEqual(0);
    }
  });
  it("temporal cruza atenção, cheia rápida passa do perigo", () => {
    const temporal = resumir(generateScenario("temporal", CONFIG_PADRAO), CONFIG_PADRAO);
    expect(temporal.picoCm as number).toBeGreaterThan(60);
    expect(temporal.chuvaTotalMm).toBe(100);
    const cheia = generateScenario("cheia-rapida", CONFIG_PADRAO);
    expect(cheia.some((l) => l.estado === "perigo")).toBe(true);
    const fraca = generateScenario("chuva-fraca", CONFIG_PADRAO);
    expect(fraca.every((l) => l.estado === "seguro")).toBe(true);
  });
  it("sensor falhando marca sem-leitura e recuo desce", () => {
    const falha = generateScenario("sensor-falhando", CONFIG_PADRAO);
    expect(falha.filter((l) => l.estado === "sem-leitura").length).toBeGreaterThanOrEqual(7);
    const recuo = generateScenario("recuo", CONFIG_PADRAO);
    expect((recuo[0]?.nivelCm as number)).toBeGreaterThan(recuo[36]?.nivelCm as number);
  });
  it("configuração inválida reprova o cenário", () => {
    expect(() => generateScenario("temporal", { ...CONFIG_PADRAO, limiarPerigoCm: 10 }))
      .toThrow(RangeError);
  });
});
