// Gate ESP-07 (baseline A125): manifest rico com atalhos e capturas
// reais servidas, sem share_target decorativo. Atalho aponta para
// âncora existente na página; captura existe no caminho servido e o
// tamanho declarado bate com o PNG versionado.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const web = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(
  readFileSync(join(web, "public/manifest.webmanifest"), "utf8"),
);
const fonte = readFileSync(join(web, "src/main.ts"), "utf8");
let falhas = 0;
const ok = (cond, msg) => {
  console.log(`${cond ? "ok" : "FALHA"}: ${msg}`);
  if (!cond) falhas += 1;
};

ok(Array.isArray(manifest.shortcuts), "shortcuts presente");
ok(
  manifest.shortcuts.length >= 1 && manifest.shortcuts.length <= 3,
  "entre 1 e 3 atalhos",
);
for (const atalho of manifest.shortcuts) {
  ok(atalho.name.length > 2, `atalho com nome: ${atalho.name}`);
  ok(atalho.short_name.length > 1, `atalho com nome curto: ${atalho.name}`);
  const ancora = atalho.url.replace("./#", "");
  ok(
    atalho.url.startsWith("./#") && fonte.includes(`.id = "${ancora}"`),
    `atalho aponta para âncora existente: ${atalho.url}`,
  );
  for (const icone of atalho.icons) {
    ok(existsSync(join(web, "public", icone.src)), `ícone servido: ${icone.src}`);
  }
}

ok(Array.isArray(manifest.screenshots), "screenshots presente");
const formatos = manifest.screenshots.map((s) => s.form_factor);
ok(formatos.includes("wide"), "captura wide presente");
ok(formatos.includes("narrow"), "captura narrow presente");
for (const captura of manifest.screenshots) {
  const caminho = join(web, "public", captura.src);
  ok(existsSync(caminho), `captura servida: ${captura.src}`);
  if (existsSync(caminho)) {
    const buf = readFileSync(caminho);
    const real = `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
    ok(real === captura.sizes, `tamanho real ${real} igual ao declarado`);
  }
  ok(captura.type === "image/png", `tipo png: ${captura.src}`);
  ok(captura.label.length > 5, `rótulo da captura: ${captura.src}`);
}

ok(manifest.share_target === undefined, "sem share_target decorativo");
const mobile = readFileSync(join(web, "../docs/MOBILE.md"), "utf8");
ok(
  mobile.includes("share_target: N/A justificado"),
  "share_target N/A justificado em docs/MOBILE.md",
);

if (falhas) process.exit(1);
console.log("manifest ok");
