import { describe, expect, it } from "vitest";
import {
  ALERTA_INMET, CONFIG_PADRAO, HISTERESE_CM, LIMIAR_ATENCAO_CM, LIMIAR_PERIGO_CM,
  alertaMensagem, alertaVencido, aplicarCalibracao, aplicarDebounce, calibrar,
  chuvaAcumuladaMm, classificar, distanciaParaNivelCm, estadoLabel, formatarCm,
  formatarMm, mediana, minutosAteLimiar, parseNumero, pressaoParaNivelCm,
  relatorioCsv, relatorioJson, relatorioTexto, resumir, subidaEstimadaCm,
  taxaSubidaCmPorHora, validarConfig, type Leitura,
} from "./regua.js";
const cfg = CONFIG_PADRAO;
describe("configuração e limiares", () => {
  it("limiares padrão 30/60 com histerese 5", () => {
    expect(LIMIAR_ATENCAO_CM).toBe(30); expect(LIMIAR_PERIGO_CM).toBe(60);
    expect(HISTERESE_CM).toBe(5); expect(validarConfig(cfg)).toBe(cfg);
  });
  it("configuração inválida é recusada", () => {
    expect(() => validarConfig({ ...cfg, alturaSensorCm: 10 })).toThrow(RangeError);
    expect(() => validarConfig({ ...cfg, alturaSensorCm: Number.NaN })).toThrow(RangeError);
    expect(() => validarConfig({ ...cfg, limiarPerigoCm: 30 })).toThrow(RangeError);
    expect(() => validarConfig({ ...cfg, limiarPerigoCm: 300 })).toThrow(RangeError);
    expect(() => validarConfig({ ...cfg, histereseCm: 30 })).toThrow(RangeError);
    expect(() => validarConfig({ ...cfg, debounceAmostras: 0 })).toThrow(RangeError);
    expect(() => validarConfig({ ...cfg, debounceAmostras: 2.5 })).toThrow(RangeError);
  });
});
describe("sensores", () => {
  it("distância vira nível e inválido vira null", () => {
    expect(distanciaParaNivelCm(270, 300)).toBe(30);
    expect(distanciaParaNivelCm(320, 300)).toBe(0);
    expect(distanciaParaNivelCm(1, 300)).toBeNull();
    expect(distanciaParaNivelCm(400, 300)).toBeNull();
    expect(distanciaParaNivelCm(Number.NaN, 300)).toBeNull();
    expect(distanciaParaNivelCm(100, Number.POSITIVE_INFINITY)).toBeNull();
  });
  it("pressão vira nível", () => {
    expect(pressaoParaNivelCm(0)).toBe(0);
    expect(pressaoParaNivelCm(5)).toBeCloseTo(51);
    expect(pressaoParaNivelCm(-1)).toBeNull();
    expect(pressaoParaNivelCm(200)).toBeNull();
  });
  it("mediana ignora buracos", () => {
    expect(mediana([10, null, 30, 20])).toBe(20);
    expect(mediana([10, 20])).toBe(15);
    expect(mediana([null, null])).toBeNull();
    expect(mediana([])).toBeNull();
  });
});
describe("classificação com histerese e debounce", () => {
  it("sobe nos limiares inclusivos", () => {
    expect(classificar(29.9, cfg, "seguro")).toBe("seguro");
    expect(classificar(30, cfg, "seguro")).toBe("atencao");
    expect(classificar(60, cfg, "atencao")).toBe("perigo");
    expect(classificar(null, cfg, "perigo")).toBe("sem-leitura");
    expect(classificar(Number.NaN, cfg, "seguro")).toBe("sem-leitura");
  });
  it("descer exige folga da histerese", () => {
    expect(classificar(56, cfg, "perigo")).toBe("perigo");
    expect(classificar(54, cfg, "perigo")).toBe("atencao");
    expect(classificar(26, cfg, "atencao")).toBe("atencao");
    expect(classificar(24, cfg, "atencao")).toBe("seguro");
    expect(classificar(56, cfg, "seguro")).toBe("atencao");
  });
  it("debounce segura pico isolado e sem-leitura entra na hora", () => {
    expect(aplicarDebounce(["seguro", "perigo", "seguro", "seguro"], 3))
      .toEqual(["seguro", "seguro", "seguro", "seguro"]);
    expect(aplicarDebounce(["atencao", "atencao", "atencao"], 3))
      .toEqual(["seguro", "seguro", "atencao"]);
    expect(aplicarDebounce(["perigo", "perigo", "sem-leitura", "seguro"], 3))
      .toEqual(["seguro", "seguro", "sem-leitura", "sem-leitura"]);
    expect(() => aplicarDebounce([], 0)).toThrow(RangeError);
  });
});
describe("taxa, projeção e chuva", () => {
  const serie: Leitura[] = [
    { minuto: 0, nivelCm: 10, chuvaMm: 0, estado: "seguro" },
    { minuto: 60, nivelCm: 40, chuvaMm: 25, estado: "atencao" },
  ];
  it("taxa e minutos até o limiar", () => {
    expect(taxaSubidaCmPorHora(serie)).toBe(30);
    expect(taxaSubidaCmPorHora([serie[0] as Leitura])).toBeNull();
    expect(taxaSubidaCmPorHora([
      { minuto: 60, nivelCm: 10, chuvaMm: 0, estado: "seguro" },
      { minuto: 60, nivelCm: 20, chuvaMm: 0, estado: "seguro" },
    ])).toBeNull();
    expect(minutosAteLimiar(40, 60, 30)).toBe(40);
    expect(minutosAteLimiar(60, 60, 30)).toBe(0);
    expect(minutosAteLimiar(40, 60, 0)).toBeNull();
    expect(minutosAteLimiar(Number.NaN, 60, 30)).toBeNull();
  });
  it("chuva acumulada e subida estimada validam entrada", () => {
    expect(chuvaAcumuladaMm([{ minuto: 0, mm: 10 }, { minuto: 30, mm: 15.5 }])).toBe(25.5);
    expect(() => chuvaAcumuladaMm([{ minuto: 0, mm: -1 }])).toThrow(RangeError);
    expect(subidaEstimadaCm(100, 6)).toBe(60);
    expect(() => subidaEstimadaCm(-1, 6)).toThrow(RangeError);
    expect(() => subidaEstimadaCm(10, 99)).toThrow(RangeError);
  });
});
describe("calibração e entrada", () => {
  it("reta de calibração com erro máximo", () => {
    const cal = calibrar([
      { medidoCm: 0, realCm: 2 }, { medidoCm: 50, realCm: 52 }, { medidoCm: 100, realCm: 102 },
    ]);
    expect(cal.inclinacao).toBeCloseTo(1); expect(cal.deslocamentoCm).toBeCloseTo(2);
    expect(cal.erroMaxCm).toBeCloseTo(0);
    expect(aplicarCalibracao(30, cal)).toBeCloseTo(32);
    expect(aplicarCalibracao(-10, cal)).toBe(0);
    expect(() => calibrar([{ medidoCm: 1, realCm: 1 }])).toThrow(RangeError);
    expect(() => calibrar([{ medidoCm: 1, realCm: 1 }, { medidoCm: 1, realCm: 2 }])).toThrow(RangeError);
    expect(() => calibrar([{ medidoCm: Number.NaN, realCm: 1 }, { medidoCm: 2, realCm: 2 }])).toThrow(RangeError);
    expect(() => aplicarCalibracao(Number.NaN, cal)).toThrow(RangeError);
  });
  it("parse estrito aceita vírgula e recusa injeção", () => {
    expect(parseNumero(" 42,5 ")).toBe(42.5);
    expect(parseNumero("-3")).toBe(-3);
    expect(parseNumero("1e9")).toBeNull();
    expect(parseNumero("=1+1")).toBeNull();
    expect(parseNumero("<script>")).toBeNull();
    expect(parseNumero("")).toBeNull();
  });
});
describe("mensagens, resumo e relatórios", () => {
  const serie: Leitura[] = [
    { minuto: 0, nivelCm: 10, chuvaMm: 0, estado: "seguro" },
    { minuto: 60, nivelCm: 45, chuvaMm: 40, estado: "atencao" },
    { minuto: 120, nivelCm: null, chuvaMm: 40, estado: "sem-leitura" },
  ];
  it("rótulos e alertas em pt-BR", () => {
    expect(estadoLabel("atencao")).toBe("Atenção");
    expect(alertaMensagem("perigo", 70)).toContain("Não atravesse");
    expect(alertaMensagem("atencao", 40)).toContain("Atenção");
    expect(alertaMensagem("seguro", 5)).toContain("Seguro");
    expect(alertaMensagem("sem-leitura", null)).toContain("Sensor sem leitura");
    expect(formatarCm(1234)).toContain("1.234");
    expect(formatarMm(12.34)).toContain("12,3");
  });
  it("resumo e relatórios sem injeção de fórmula", () => {
    const r = resumir(serie, cfg);
    expect(r.estadoAtual).toBe("sem-leitura"); expect(r.picoCm).toBe(45);
    expect(r.chuvaTotalMm).toBe(40); expect(r.leiturasValidas).toBe(2);
    expect(resumir([], cfg).estadoAtual).toBe("sem-leitura");
    expect(relatorioTexto("Ponte do bairro", r)).toContain("RÉGUA DE CHUVA: Ponte do bairro");
    expect(relatorioCsv(serie)).toContain("minuto;nivel_cm");
    expect(relatorioCsv(serie)).toContain("120;;40.0;Sem leitura");
    expect(JSON.parse(relatorioJson("=perigo", r)).ponto).toBe("=perigo");
  });
  it("frescor do alerta INMET", () => {
    expect(ALERTA_INMET.municipios).toBe(394);
    expect(alertaVencido("2026-12-19")).toBe(false);
    expect(alertaVencido("2027-03-01")).toBe(true);
    expect(() => alertaVencido("ontem")).toThrow(RangeError);
  });
});
