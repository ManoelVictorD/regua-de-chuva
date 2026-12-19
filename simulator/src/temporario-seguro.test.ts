// Regressão CodeQL js/insecure-temporary-file (#8): as capturas da
// regressão visual não podem ir para caminho fixo e previsível em
// /tmp (symlink/escrita por outro usuário local). O script deve criar
// diretório privado imprevisível com mkdtempSync (modo 0700) e gravar
// as capturas com mode 0o600.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const script = readFileSync(
  new URL("../../web/scripts/visual-regression.mjs", import.meta.url),
  "utf8",
);

describe("arquivo temporário seguro na regressão visual", () => {
  it("sem caminho fixo em /tmp", () => {
    expect(script).not.toMatch(/["'`]\/tmp\//);
  });
  it("diretório privado via mkdtempSync + captura 0o600", () => {
    expect(script).toContain("mkdtempSync(join(tmpdir()");
    expect(script).toContain("mode: 0o600");
  });
});
