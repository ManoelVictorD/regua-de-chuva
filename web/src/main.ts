// Régua de Chuva: painel e simulador sem hardware.
// Régua graduada como elemento central, mesmo núcleo do firmware
// (simulator/src). Zero requisições externas, zero innerHTML com
// dado do usuário (textContent e createElementNS).
if (window.top !== null && window.top !== window.self) {
  window.top.location.href = window.self.location.href;
}
import {
  ALERTA_INMET, CONFIG_PADRAO, SCENARIOS, alertaMensagem, calibrar,
  estadoLabel, formatarCm, formatarMm, generateScenario, parseNumero,
  relatorioCsv, relatorioJson, relatorioTexto, resumir,
  type Config, type Leitura, type Resumo, type ScenarioId,
} from "../../simulator/src/index.js";

const appEl = document.getElementById("app");
if (!appEl) throw new Error("elemento #app ausente");
const app: HTMLElement = appEl;

let cenario: ScenarioId = "temporal";
let limiarAtencao = CONFIG_PADRAO.limiarAtencaoCm;
let limiarPerigo = CONFIG_PADRAO.limiarPerigoCm;
let nomePonto = "Córrego da rua de baixo";
let feedback = "";
let feedbackErro = false;

function config(): Config {
  return { ...CONFIG_PADRAO, limiarAtencaoCm: limiarAtencao,
    limiarPerigoCm: Math.max(limiarPerigo, limiarAtencao + 5) };
}
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, classe?: string, texto?: string,
) {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto !== undefined) n.textContent = texto;
  return n;
}
function baixar(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = el("a"); a.href = url; a.download = nome;
  document.body.append(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}
const NS = "http://www.w3.org/2000/svg";
function svgEl(tag: string, attrs: Record<string, string>, pai: SVGElement) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  pai.append(n);
  return n;
}

/** Régua graduada: poste amarelo com centímetros, água subindo ao lado. */
function regua(resumo: Resumo, cfg: Config): SVGSVGElement {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 240 320");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", resumo.nivelAtualCm === null
    ? "Régua graduada: sem leitura do sensor."
    : `Régua graduada: água em ${formatarCm(resumo.nivelAtualCm)}, ` +
      `estado ${estadoLabel(resumo.estadoAtual)}.`);
  const topo = 20; const fundo = 300; const maxCm = 120;
  const yDe = (cm: number) => fundo - (Math.min(cm, maxCm) / maxCm) * (fundo - topo);
  svgEl("rect", { x: "20", y: String(topo), width: "200",
    height: String(fundo - topo), fill: "#e8f1f2", stroke: "#0f5e6b",
    "stroke-width": "2" }, svg);
  const nivel = resumo.nivelAtualCm ?? 0;
  if (resumo.nivelAtualCm !== null) {
    svgEl("rect", { x: "20", y: String(yDe(nivel)), width: "200",
      height: String(fundo - yDe(nivel)), fill: "#0f5e6b", opacity: "0.75" }, svg);
  }
  svgEl("rect", { x: "150", y: String(topo), width: "34",
    height: String(fundo - topo), fill: "#e8b10e", stroke: "#0a3f48",
    "stroke-width": "2" }, svg);
  for (let cm = 0; cm <= maxCm; cm += 10) {
    const y = yDe(cm);
    svgEl("line", { x1: "150", x2: cm % 30 === 0 ? "172" : "164",
      y1: String(y), y2: String(y), stroke: "#0a3f48", "stroke-width": "2" }, svg);
    if (cm % 30 === 0) {
      const t = svgEl("text", { x: "146", y: String(y + 4),
        "text-anchor": "end", "font-size": "12", fill: "#0a3f48" }, svg);
      t.textContent = String(cm);
    }
  }
  for (const [cm, cor, rotulo] of [
    [cfg.limiarAtencaoCm, "#6b4e00", "atenção"],
    [cfg.limiarPerigoCm, "#b3261e", "perigo"],
  ] as const) {
    svgEl("line", { x1: "20", x2: "220", y1: String(yDe(cm)),
      y2: String(yDe(cm)), stroke: cor, "stroke-width": "3",
      "stroke-dasharray": "7 4" }, svg);
    const t = svgEl("text", { x: "24", y: String(yDe(cm) - 5),
      "font-size": "12", "font-weight": "700", fill: cor,
      stroke: "#ffffff", "stroke-width": "3", "paint-order": "stroke" }, svg);
    t.textContent = rotulo;
  }
  const unidade = svgEl("text", { x: "167", y: String(topo - 6),
    "text-anchor": "middle", "font-size": "12", fill: "#0a3f48" }, svg);
  unidade.textContent = "cm";
  return svg;
}

function grafico(leituras: Leitura[], cfg: Config): SVGSVGElement {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 720 260");
  svg.setAttribute("class", "grafico");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label",
    "Gráfico do nível da água em centímetros ao longo do cenário, " +
    "com limiares de atenção e perigo marcados e chuva acumulada.");
  const x0 = 46; const x1 = 700; const yTopo = 16; const yFundo = 228;
  const maxCm = Math.max(120, cfg.limiarPerigoCm + 20);
  const maxMin = Math.max(...leituras.map((l) => l.minuto), 1);
  const xDe = (min: number) => x0 + (min / maxMin) * (x1 - x0);
  const yDe = (cm: number) => yFundo - (Math.min(cm, maxCm) / maxCm) * (yFundo - yTopo);
  for (const [cm, cor, rotulo] of [
    [cfg.limiarAtencaoCm, "#6b4e00", "atenção"],
    [cfg.limiarPerigoCm, "#b3261e", "perigo"],
  ] as const) {
    svgEl("line", { x1: String(x0), x2: String(x1), y1: String(yDe(cm)),
      y2: String(yDe(cm)), stroke: cor, "stroke-dasharray": "6 4",
      "stroke-width": "2" }, svg);
    const t = svgEl("text", { x: String(x0 + 4), y: String(yDe(cm) - 5),
      "font-size": "12", fill: cor, "font-weight": "700" }, svg);
    t.textContent = `${rotulo} ${formatarCm(cm)}`;
  }
  let caminho = ""; let aberto = false;
  for (const l of leituras) {
    if (l.nivelCm === null) { aberto = false; continue; }
    caminho += `${aberto ? "L" : "M"}${xDe(l.minuto).toFixed(1)},${yDe(l.nivelCm).toFixed(1)} `;
    aberto = true;
  }
  svgEl("path", { d: caminho, fill: "none", stroke: "#0f5e6b",
    "stroke-width": "3", "stroke-linejoin": "round" }, svg);
  const eixo = svgEl("text", { x: String(x0), y: "252",
    "font-size": "12", fill: "#0f5e6b" }, svg);
  eixo.textContent = "tempo do cenário (6 horas, leitura a cada 10 min)";
  return svg;
}

function numero(rotulo: string, valor: string) {
  const d = el("div", "numero");
  d.append(el("strong", undefined, valor), el("span", undefined, rotulo));
  return d;
}

function render() {
  const cfg = config();
  const leituras = generateScenario(cenario, cfg);
  const resumo = resumir(leituras, cfg);
  const cenarioAtual = SCENARIOS.find((s) => s.id === cenario) ?? SCENARIOS[0];
  app.replaceChildren();
  app.setAttribute("aria-busy", "false");

  const topo = el("header", "topo");
  const topoInterno = el("div", "topo-interno");
  const marca = el("div", "marca-regua");
  marca.setAttribute("aria-hidden", "true");
  const tituloBloco = el("div");
  tituloBloco.append(el("h1", undefined, "Régua de Chuva"));
  tituloBloco.append(el("p", undefined,
    "O alerta do INMET diz que vai chover na região. A régua diz quanto " +
    "a água já subiu na sua rua, antes de fechar a passagem."));
  topoInterno.append(marca, tituloBloco);
  topo.append(topoInterno);

  const main = el("main"); main.id = "conteudo";
  const grade = el("div", "grade");

  const cartaoMedidor = el("section", "cartao medidor");
  cartaoMedidor.id = "medidor";
  cartaoMedidor.append(el("h2", undefined, nomePonto));
  cartaoMedidor.append(regua(resumo, cfg));
  cartaoMedidor.append(el("p", "nivel-grande",
    resumo.nivelAtualCm === null ? "sem leitura" : formatarCm(resumo.nivelAtualCm)));
  cartaoMedidor.append(el("p", "nivel-rotulo", "nível atual da água"));
  const selo = el("span", `selo ${resumo.estadoAtual}`,
    estadoLabel(resumo.estadoAtual));
  cartaoMedidor.append(selo);
  cartaoMedidor.append(el("p", "descricao",
    alertaMensagem(resumo.estadoAtual, resumo.nivelAtualCm)));
  const numeros = el("div", "numeros");
  numeros.append(
    numero("pico do cenário",
      resumo.picoCm === null ? "sem leitura" : formatarCm(resumo.picoCm)),
    numero("chuva acumulada", formatarMm(resumo.chuvaTotalMm)),
    numero("até o perigo", resumo.minutosAtePerigo === null
      ? "sem projeção" : `${Math.round(resumo.minutosAtePerigo)} min`),
  );
  cartaoMedidor.append(numeros);

  const cartaoCenario = el("section", "cartao");
  cartaoCenario.id = "simulador";
  cartaoCenario.append(el("h2", undefined, "Simulador de cheia (sem hardware)"));
  const botoes = el("div", "cenarios");
  for (const s of SCENARIOS) {
    const b = el("button", undefined, s.nome);
    b.id = `cenario-${s.id}`;
    b.type = "button";
    b.setAttribute("aria-pressed", String(s.id === cenario));
    b.addEventListener("click", () => {
      cenario = s.id; feedback = ""; render();
    });
    botoes.append(b);
  }
  cartaoCenario.append(botoes);
  cartaoCenario.append(el("p", "descricao", cenarioAtual?.descricao ?? ""));
  cartaoCenario.append(grafico(leituras, cfg));

  const controles = el("div", "controles");
  const rotuloAtencao = el("label", undefined,
    `Limiar de atenção: ${formatarCm(limiarAtencao)}`);
  const faixaAtencao = el("input");
  faixaAtencao.type = "range"; faixaAtencao.min = "10";
  faixaAtencao.max = "80"; faixaAtencao.step = "5";
  faixaAtencao.value = String(limiarAtencao);
  faixaAtencao.addEventListener("input", () => {
    limiarAtencao = Number(faixaAtencao.value);
    if (limiarPerigo <= limiarAtencao) limiarPerigo = limiarAtencao + 10;
    render();
  });
  rotuloAtencao.append(faixaAtencao);
  const rotuloPerigo = el("label", undefined,
    `Limiar de perigo: ${formatarCm(limiarPerigo)}`);
  const faixaPerigo = el("input");
  faixaPerigo.type = "range"; faixaPerigo.min = "20";
  faixaPerigo.max = "110"; faixaPerigo.step = "5";
  faixaPerigo.value = String(limiarPerigo);
  faixaPerigo.addEventListener("input", () => {
    limiarPerigo = Number(faixaPerigo.value);
    if (limiarPerigo <= limiarAtencao) limiarAtencao = limiarPerigo - 10;
    render();
  });
  rotuloPerigo.append(faixaPerigo);
  const rotuloNome = el("label", undefined, "Nome do ponto monitorado");
  const campoNome = el("input");
  campoNome.type = "text"; campoNome.maxLength = 60; campoNome.value = nomePonto;
  campoNome.addEventListener("change", () => {
    nomePonto = campoNome.value.trim() || nomePonto; render();
  });
  rotuloNome.append(campoNome);
  const rotuloCal = el("label", undefined,
    "Calibração rápida: nível real medido na régua física (cm)");
  const campoCal = el("input");
  campoCal.type = "text"; campoCal.inputMode = "decimal";
  campoCal.placeholder = "ex.: 42,5";
  rotuloCal.append(campoCal);
  controles.append(rotuloAtencao, rotuloPerigo, rotuloNome, rotuloCal);
  cartaoCenario.append(controles);

  const acoes = el("div", "acoes");
  const botaoCal = el("button", undefined, "Conferir calibração");
  botaoCal.type = "button";
  botaoCal.addEventListener("click", () => {
    const real = parseNumero(campoCal.value);
    if (real === null || resumo.nivelAtualCm === null) {
      feedback = "Digite o nível real em cm (ex.: 42,5) com leitura válida no cenário.";
      feedbackErro = true; render(); return;
    }
    try {
      const cal = calibrar([
        { medidoCm: 0, realCm: 0 },
        { medidoCm: resumo.nivelAtualCm, realCm: real },
      ]);
      feedback = `Calibração: inclinação ${cal.inclinacao.toFixed(3)}, ` +
        `erro máximo ${formatarCm(cal.erroMaxCm)}. ` +
        "Anote na instalação e confira com a régua física.";
      feedbackErro = false;
    } catch (erro) {
      feedback = erro instanceof Error ? erro.message : "Calibração recusada.";
      feedbackErro = true;
    }
    render();
  });
  const botaoTxt = el("button", undefined, "Baixar relatório (txt)");
  botaoTxt.type = "button";
  botaoTxt.addEventListener("click", () =>
    baixar("regua-de-chuva.txt", relatorioTexto(nomePonto, resumo), "text/plain"));
  const botaoCsv = el("button", undefined, "Baixar leituras (csv)");
  botaoCsv.type = "button";
  botaoCsv.addEventListener("click", () =>
    baixar("regua-de-chuva.csv", relatorioCsv(leituras), "text/csv"));
  const botaoJson = el("button", undefined, "Baixar resumo (json)");
  botaoJson.type = "button";
  botaoJson.addEventListener("click", () =>
    baixar("regua-de-chuva.json", relatorioJson(nomePonto, resumo), "application/json"));
  acoes.append(botaoCal, botaoTxt, botaoCsv, botaoJson);
  cartaoCenario.append(acoes);
  const retorno = el("p", feedbackErro ? "feedback erro" : "feedback", feedback);
  retorno.setAttribute("role", "status");
  cartaoCenario.append(retorno);

  grade.append(cartaoMedidor, cartaoCenario);
  main.append(grade);

  const secoes = el("div", "secoes");
  const cartaoRegistro = el("section", "cartao");
  cartaoRegistro.append(el("h2", undefined, "Registro do cenário"));
  const registro = el("pre", undefined, relatorioTexto(nomePonto, resumo));
  registro.id = "registro";
  cartaoRegistro.append(registro);
  cartaoRegistro.append(el("p", "descricao",
    `Contexto: ${ALERTA_INMET.fonte}, ${ALERTA_INMET.municipios} municípios ` +
    `de ${ALERTA_INMET.ufs}, ${ALERTA_INMET.faixaMmDia}, em 17/12/2026.`));

  const cartaoMontagem = el("section", "cartao");
  cartaoMontagem.id = "montagem";
  cartaoMontagem.append(el("h2", undefined, "Montagem e calibração"));
  const passos = el("ol", "passos");
  for (const passo of [
    "Fixe o sensor impermeável sobre o leito, apontando para baixo, fora do alcance da enxurrada.",
    "Meça com trena a altura do sensor sobre o leito e grave em secrets.h (nunca no repositório).",
    "Pinte a régua física no poste com os limiares de atenção e perigo do seu ponto.",
    "Confira a leitura contra a régua física em dois níveis e ajuste a calibração.",
    "Teste LED, buzzer e botão de silenciar antes da estação de chuva.",
  ]) passos.append(el("li", undefined, passo));
  cartaoMontagem.append(passos);
  const tabela = el("table");
  const cab = el("tr");
  cab.append(el("th", undefined, "Peça"), el("th", undefined, "Função"));
  tabela.append(cab);
  for (const [peca, funcao] of [
    ["ESP32", "lê o sensor, classifica e avisa"],
    ["JSN-SR04T", "ultrassônico impermeável de nível"],
    ["LEDs e buzzer", "estado visível e sonoro no local"],
    ["Fonte 5 V com proteção", "alimentação fora da área alagável"],
  ]) {
    const linha = el("tr");
    linha.append(el("td", undefined, peca), el("td", undefined, funcao));
    tabela.append(linha);
  }
  cartaoMontagem.append(tabela);
  secoes.append(cartaoRegistro, cartaoMontagem);
  main.append(secoes);

  const aviso = el("div", "aviso");
  aviso.append(el("strong", undefined, "Segurança primeiro: "));
  aviso.append(document.createTextNode(
    "água em movimento derruba adulto e arrasta carro. Em perigo, " +
    "não atravesse, não entre para salvar bem material e ligue 193 " +
    "(Corpo de Bombeiros) ou 199 (Defesa Civil)."));
  main.append(aviso);

  const rodape = el("footer");
  rodape.append(el("p", undefined,
    "Régua de Chuva: código aberto (MIT), sem conta, sem nuvem " +
    "obrigatória e sem credencial padrão. O simulador roda inteiro " +
    "no seu navegador."));
  app.append(topo, main, rodape);
}
render();
// Atalho do app instalado (ESP-07/A125): a âncora do hash (#medidor,
// #simulador, #montagem) rola até a seção depois da primeira pintura,
// porque as seções nascem no JavaScript.
if (window.location.hash.length > 1) {
  document.getElementById(window.location.hash.slice(1))
    ?.scrollIntoView({ block: "start" });
}

// Service worker do shell (ESP-07): o arquivo já era servido em
// public/sw.js, mas nunca era registrado, então o painel não abria
// offline nem instalava de verdade.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => { /* Registro offline opcional: a regua segue sem cache. */ });
}
