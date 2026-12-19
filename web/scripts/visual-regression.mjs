// visual-regression.mjs - regressão visual com baseline versionada
// (pixelmatch) + axe-core real nos 3 viewports (desktop, tablet,
// mobile), zero overflow horizontal e estados carregando/vazio
// exercitados. Baseline só muda com revisão visual registrada:
//   node scripts/visual-regression.mjs --atualizar-baselines
// Uso: node scripts/visual-regression.mjs [--url http://127.0.0.1:4173/]
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { chromium } from "playwright-core";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASELINES = join(raiz, "tests", "visual-baselines");
const ATUALIZAR = process.argv.includes("--atualizar-baselines");
const url = process.argv.includes("--url")
  ? process.argv[process.argv.indexOf("--url") + 1] : "http://127.0.0.1:4173/";
// Baselines geradas no ambiente do CI (fonte do runner difere da
// local: diff medido localmente até 13,5% só por fonte). Teto de 2%
// no CI; local, teto de fonte medido + margem.
const MAX_DIFF_RATIO = process.env.CI ? 0.02 : 0.15;
// Instante fixo: o registro pode mostrar horários; sem congelar o relógio a
// baseline mudaria a cada hora sem nenhuma regressão de layout.
const AGORA_FIXO = Date.UTC(2026, 11, 18, 12, 0, 0);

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

const falhas = [];
const ok = (cond, msg) => { console.log(`${cond ? "ok" : "FALHA"}: ${msg}`); if (!cond) falhas.push(msg); };

// Estado carregando: skeleton no HTML inicial, removido no render.
const htmlInicial = readFileSync(join(raiz, "index.html"), "utf8");
ok(htmlInicial.includes('data-estado="carregando"') && htmlInicial.includes('aria-busy="true"'),
  "carregando: skeleton inicial com aria-busy no index.html");

const executablePath = findChrome();
if (!executablePath) { console.error("ERRO: Chrome/Chromium não encontrado"); process.exit(2); }
const axeFonte = readFileSync(join(raiz, "node_modules", "axe-core", "axe.min.js"), "utf8");
mkdirSync(BASELINES, { recursive: true });
const dirCapturas = mkdtempSync(join(tmpdir(), "regua-visual-"));
const browser = await chromium.launch({ executablePath,
  args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
    "--font-render-hinting=none", "--disable-lcd-text", "--force-device-scale-factor=1"] });
try {
  for (const [nome, width, height] of [["desktop", 1440, 900], ["tablet", 768, 1024], ["mobile", 390, 844]]) {
    // bypassCSP só neste contexto de teste: a CSP de produção bloqueia
    // a injeção do axe - e deve continuar bloqueando para o usuário.
    const contexto = await browser.newContext({ viewport: { width, height }, bypassCSP: true, reducedMotion: "reduce", timezoneId: "America/Sao_Paulo" });
    const page = await contexto.newPage();
    await page.addInitScript((agora) => { Date.now = () => agora; }, AGORA_FIXO);
    await page.goto(url, { waitUntil: "load", timeout: 30000 });
    await page.waitForSelector("svg.grafico");
    await page.waitForTimeout(300);
    const estado = await page.evaluate(() => ({
      busy: document.getElementById("app")?.getAttribute("aria-busy"),
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      registro: document.getElementById("registro")?.textContent ?? "",
    }));
    ok(estado.busy === "false", `${nome}: carregando terminou (aria-busy=false)`);
    ok(!estado.overflow, `${nome}: sem overflow horizontal (${width}px)`);
    ok(estado.registro.includes("RÉGUA DE CHUVA"), `${nome}: registro renderizado`);
    await page.addScriptTag({ content: axeFonte });
    const violacoes = await page.evaluate(async () => {
      const r = await window.axe.run(document, { resultTypes: ["violations"] });
      return r.violations.filter((v) => ["critical", "serious"].includes(v.impact))
        .map((v) => `${v.id} (${v.impact}) x${v.nodes.length}`);
    });
    ok(violacoes.length === 0, `${nome}: axe 0 critical/serious${violacoes.length ? " [" + violacoes.join("; ") + "]" : ""}`);
    await page.evaluate(() => {
      const estilo = document.createElement("style");
      estilo.textContent = "::-webkit-scrollbar{display:none!important}html{scrollbar-width:none!important}";
      document.head.append(estilo);
    });
    await page.waitForTimeout(150);
    const foto = await page.screenshot();
    // Capturas em diretório temporário privado criado com mkdtempSync
    // (nome imprevisível, modo 0700): caminho fixo em /tmp é previsível
    // e permite symlink/escrita por outro usuário local (CodeQL
    // js/insecure-temporary-file #8).
    writeFileSync(join(dirCapturas, `${nome}.png`), foto, { mode: 0o600 });
    if (process.env.REGUA_CAPTURAS) {
      mkdirSync(process.env.REGUA_CAPTURAS, { recursive: true });
      writeFileSync(join(process.env.REGUA_CAPTURAS, `${nome}.png`), foto, { mode: 0o600 });
    }
    const baselinePath = join(BASELINES, `${nome}.png`);
    if (ATUALIZAR || !existsSync(baselinePath)) {
      writeFileSync(baselinePath, foto);
      console.log(`baseline visual ${nome} ${ATUALIZAR ? "atualizada" : "criada"}`);
    } else {
      const atual = PNG.sync.read(foto);
      const base = PNG.sync.read(readFileSync(baselinePath));
      if (atual.width !== base.width || atual.height !== base.height) {
        ok(false, `${nome}: tamanho divergiu da baseline (${atual.width}x${atual.height} vs ${base.width}x${base.height})`);
      } else {
        const diff = new PNG({ width: atual.width, height: atual.height });
        const diferentes = pixelmatch(base.data, atual.data, diff.data, atual.width, atual.height, { threshold: 0.1 });
        const ratio = diferentes / (atual.width * atual.height);
        ok(ratio <= MAX_DIFF_RATIO,
          `${nome}: regressão visual ${(ratio * 100).toFixed(3)}% (teto ${MAX_DIFF_RATIO * 100}%)`);
      }
    }
    // Estado seguro/vazio: chuva fraca fica no seguro o cenário todo.
    await page.click("#cenario-chuva-fraca");
    await page.waitForTimeout(200);
    const vazio = await page.evaluate(() =>
      document.getElementById("registro")?.textContent ?? "");
    ok(/Estado: Seguro/.test(vazio), `${nome}: estado seguro nomeado no registro`);
    await contexto.close();
  }
} finally { await browser.close(); }
if (falhas.length) { console.error(`VISUAL/AXE NÃO PASSA: ${falhas.length} falha(s)`); process.exit(1); }
console.log("OK: axe 0 critical/serious, regressão visual 3 viewports dentro da baseline, estados carregando/vazio exercitados.");
