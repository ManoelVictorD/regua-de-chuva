import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONFIG_PADRAO, classificar } from "./regua.js";

// MC/DC: perigo exige leitura valida E nivel no limiar, com
// histerese segurando a descida. Leitura nula, nivel baixo e nivel
// alto com anterior diferente decidem de forma independente.
describe("A200 MC/DC e comunicacao segura", () => {
  it("cada condicao do estado decide de forma independente", () => {
    expect(classificar(70, CONFIG_PADRAO, "seguro")).toBe("perigo");
    expect(classificar(10, CONFIG_PADRAO, "seguro")).toBe("seguro");
    expect(classificar(null, CONFIG_PADRAO, "perigo")).toBe("sem-leitura");
    expect(classificar(Number.NaN, CONFIG_PADRAO, "perigo")).toBe("sem-leitura");
    const limiar = CONFIG_PADRAO.limiarPerigoCm;
    expect(classificar(limiar - 2, CONFIG_PADRAO, "perigo")).toBe("perigo");
    expect(classificar(limiar - 2, CONFIG_PADRAO, "seguro")).toBe("atencao");
  });
  it("MQTT por TLS validado e padrao de codificacao presentes", () => {
    const main = readFileSync("../firmware/src/main.cpp", "utf8");
    expect(main).toContain("setCACert");
    expect(main).not.toContain("setInsecure");
    expect(readFileSync("../docs/CODIFICACAO-SEGURA.md", "utf8")).toContain("PW.5.1");
    expect(readFileSync("../docs/SLO.md", "utf8")).toContain("Caixa-preta");
  });
});
