// Fuzz determinístico: 10 mil entradas hostis, invariantes sempre.
import { describe, expect, it } from "vitest";
import {
  CONFIG_PADRAO, aplicarDebounce, classificar, distanciaParaNivelCm,
  parseNumero, resumir, type Estado, type Leitura,
} from "./regua.js";
describe("fuzz", () => {
  it("10 mil séries hostis mantêm invariantes", () => {
    let s = 987654321 >>> 0;
    const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const estados: Estado[] = ["seguro", "atencao", "perigo", "sem-leitura"];
    for (let serie = 0; serie < 10000; serie += 1) {
      const n = 1 + Math.floor(rand() * 30);
      const leituras: Leitura[] = [];
      for (let i = 0; i < n; i += 1) {
        const nivel = rand() < 0.25 ? null : (rand() - 0.1) * 200;
        leituras.push({ minuto: i * 10, nivelCm: nivel, chuvaMm: rand() * 120,
          estado: estados[Math.floor(rand() * 4)] as Estado });
      }
      const r = resumir(leituras, CONFIG_PADRAO);
      expect(r.leiturasValidas).toBeLessThanOrEqual(n);
      if (r.picoCm !== null) expect(Number.isFinite(r.picoCm)).toBe(true);
      const deb = aplicarDebounce(leituras.map((l) => l.estado), 3);
      expect(deb).toHaveLength(n);
      const d = distanciaParaNivelCm((rand() - 0.2) * 900, 300);
      if (d !== null) { expect(d).toBeGreaterThanOrEqual(0); expect(d).toBeLessThanOrEqual(300); }
      expect(estados).toContain(classificar((rand() - 0.1) * 150, CONFIG_PADRAO, "seguro"));
    }
  });
  it("texto hostil nunca vira número", () => {
    for (const t of ["", " ", "NaN", "Infinity", "0x10", "1;2", "--1", "1..2", "９"])
      expect(parseNumero(t)).toBeNull();
  });
});
