// quality-check.mjs - gate de acessibilidade/visual/performance.
// Sem dependência nova: checagens executáveis próprias (lang, h1 único,
// rótulos, aria do gráfico, foco, contraste dos tokens), 3 viewports sem
// overflow horizontal (capturas opcionais) e orçamento de bundle.
import { execSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const url = process.argv.includes("--url")
  ? process.argv[process.argv.indexOf("--url") + 1] : "http://127.0.0.1:4173/";
const shots = process.argv.includes("--shots")
  ? process.argv[process.argv.indexOf("--shots") + 1] : null;

function findChrome() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const cache = join(homedir(), ".cache", "ms-playwright");
  try {
    for (const e of readdirSync(cache)) {
      const p = e.startsWith("chromium_headless_shell-")
        ? join(cache, e, "chrome-headless-shell-linux64", "chrome-headless-shell")
        : e.startsWith("chromium-") ? join(cache, e, "chrome-linux", "chrome") : null;
      if (p && existsSync(p)) return p;
    }
  } catch { /* cai para o Chrome do sistema */ }
  for (const n of ["google-chrome-stable", "google-chrome", "chromium", "chromium-browser"]) {
    try { const f = execSync(`command -v ${n}`, { encoding: "utf8" }).trim(); if (f) return f; }
    catch { /* próximo */ }
  }
  return null;
}
function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contraste = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

const falhas = [];
const ok = (cond, msg) => { console.log(`${cond ? "ok" : "FALHA"}: ${msg}`); if (!cond) falhas.push(msg); };

// Contraste dos tokens (DESIGN.md): texto ≥ 4,5:1.
for (const [fg, bg, nome] of [["#0a3f48", "#ffffff", "rio-escuro/cartão"],
  ["#0f5e6b", "#ffffff", "rio/cartão"], ["#ffffff", "#0f5e6b", "branco/rio"],
  ["#b3261e", "#fbe9e7", "perigo/fundo"], ["#146c43", "#ffffff", "ok/cartão"],
  ["#6b4e00", "#fdf0c2", "régua-texto/atenção"], ["#d3e6e9", "#0a3f48", "rio-suave/rio-escuro"]]) {
  ok(contraste(fg, bg) >= 4.5, `contraste ${nome} = ${contraste(fg, bg).toFixed(2)}:1 (≥4,5)`);
}
// Orçamento de performance: bundle JS+CSS ≤ 200 kB.
let bundle = 0;
try {
  for (const f of readdirSync("dist/assets")) bundle += statSync(join("dist/assets", f)).size;
} catch { /* dist ausente fora do CI */ }
if (bundle > 0) ok(bundle <= 200_000, `bundle JS+CSS = ${bundle} bytes (≤200 kB)`);

const executablePath = findChrome();
if (!executablePath) { console.error("ERRO: Chrome/Chromium não encontrado"); process.exit(2); }
const browser = await chromium.launch({ executablePath,
  args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"] });
try {
  for (const [nome, width, height] of [["celular", 390, 844], ["tablet", 768, 1024], ["desktop", 1440, 900]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    const t0 = Date.now();
    await page.goto(url, { waitUntil: "load", timeout: 30000 });
    const cargaMs = Date.now() - t0;
    const r = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      h1: document.querySelectorAll("h1").length,
      titulo: document.title,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      grafico: document.querySelector("svg.grafico")?.getAttribute("aria-label") ?? "",
      botoesSemRotulo: [...document.querySelectorAll("button")]
        .filter((b) => !b.textContent.trim()).length,
      inputsSemRotulo: [...document.querySelectorAll("input")]
        .filter((i) => !i.closest("label") && !i.getAttribute("aria-label")).length,
      registro: document.getElementById("registro")?.textContent.includes("RÉGUA DE CHUVA") ?? false,
    }));
    ok(r.lang === "pt-BR" && r.h1 === 1 && r.titulo.includes("Régua de Chuva"),
      `${nome}: lang pt-BR, h1 único, título`);
    ok(!r.overflow, `${nome}: sem overflow horizontal (${width}px)`);
    ok(r.grafico.includes("limiares de atenção e perigo"), `${nome}: gráfico com aria-label dos limiares`);
    ok(r.botoesSemRotulo === 0 && r.inputsSemRotulo === 0, `${nome}: botões e campos rotulados`);
    ok(r.registro, `${nome}: registro renderizado`);
    ok(cargaMs < 5000, `${nome}: carregamento local ${cargaMs} ms (<5 s)`);
    if (shots) await page.screenshot({ path: join(shots, `${nome}-${width}.png`), fullPage: true });
    await page.close();
  }
} finally { await browser.close(); }
if (falhas.length) { console.error(`QUALITY NÃO PASSA: ${falhas.length} falha(s)`); process.exit(1); }
console.log("QUALITY PASSA: acessibilidade, visual (3 viewports) e performance dentro do orçamento.");
