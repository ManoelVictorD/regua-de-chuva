// perf-budget.mjs - orçamento de performance com ferramenta real
// (A86): mede JS+CSS do build (dist/assets) e REPROVA acima do
// budget de perf-budget.json (ratchet medido: valor medido +15%,
// só desce com prova; meta registrada no JSON). Sem dist, reprova:
// budget sem build não trava nada.
// Uso: npm run build && node scripts/perf-budget.mjs
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(readFileSync(join(raiz, "scripts", "perf-budget.json"), "utf8"));
const assets = join(raiz, "dist", "assets");
if (!existsSync(assets)) {
  console.error("FALHA perf-budget: dist/assets ausente - rode npm run build antes.");
  process.exit(1);
}
let total = 0;
for (const f of readdirSync(assets)) {
  if (/\.(js|css)$/.test(f)) {
    const bytes = statSync(join(assets, f)).size;
    console.log(`${f}: ${bytes} bytes`);
    total += bytes;
  }
}
console.log(`JS+CSS total: ${total} bytes; budget ${config.budgetBytes} bytes ` +
  `(medido ${config.medidoBytes} em ${config.medidoEm}, ratchet +15%; meta: ${config.meta})`);
if (total > config.budgetBytes) {
  console.error("FALHA perf-budget: acima do orçamento - reduza o bundle ou justifique novo ratchet medido.");
  process.exit(1);
}
console.log("OK perf-budget: dentro do orçamento.");
