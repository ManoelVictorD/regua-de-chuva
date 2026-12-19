// Régua de Chuva: núcleo puro (espelhado no firmware C++).
// Nível da água em cm a partir da distância do sensor ao leito da rua
// ou do córrego. Sem rede, sem relógio, sem aleatoriedade: tudo entra
// por parâmetro e pode ser testado sem hardware.
export type Estado = "seguro" | "atencao" | "perigo" | "sem-leitura";
export const LIMIAR_ATENCAO_CM = 30;
export const LIMIAR_PERIGO_CM = 60;
export const HISTERESE_CM = 5;
export const DEBOUNCE_AMOSTRAS = 3;
export interface Config {
  alturaSensorCm: number; limiarAtencaoCm: number; limiarPerigoCm: number;
  histereseCm: number; debounceAmostras: number;
}
export const CONFIG_PADRAO: Config = {
  alturaSensorCm: 300, limiarAtencaoCm: LIMIAR_ATENCAO_CM,
  limiarPerigoCm: LIMIAR_PERIGO_CM, histereseCm: HISTERESE_CM,
  debounceAmostras: DEBOUNCE_AMOSTRAS,
};
function finito(v: number, nome: string): number {
  if (!Number.isFinite(v)) throw new RangeError(`${nome} precisa ser um número finito.`);
  return v;
}
export function validarConfig(c: Config): Config {
  finito(c.alturaSensorCm, "Altura do sensor");
  if (c.alturaSensorCm < 50 || c.alturaSensorCm > 800)
    throw new RangeError("Altura do sensor entre 50 e 800 cm.");
  if (!(c.limiarAtencaoCm > 0) || !(c.limiarPerigoCm > c.limiarAtencaoCm))
    throw new RangeError("Limiar de perigo precisa ser maior que o de atenção, ambos positivos.");
  if (c.limiarPerigoCm >= c.alturaSensorCm)
    throw new RangeError("Limiar de perigo precisa ficar abaixo do sensor.");
  if (!(c.histereseCm >= 0) || c.histereseCm >= c.limiarAtencaoCm)
    throw new RangeError("Histerese entre 0 e o limiar de atenção (exclusive).");
  if (!Number.isInteger(c.debounceAmostras) || c.debounceAmostras < 1 || c.debounceAmostras > 10)
    throw new RangeError("Debounce entre 1 e 10 amostras inteiras.");
  return c;
}
/** Distância sensor->água vira nível sobre o leito. Inválido vira null. */
export function distanciaParaNivelCm(distanciaCm: number, alturaSensorCm: number): number | null {
  if (!Number.isFinite(distanciaCm) || !Number.isFinite(alturaSensorCm)) return null;
  if (distanciaCm < 2 || distanciaCm > alturaSensorCm + 20) return null;
  const nivel = alturaSensorCm - distanciaCm;
  return Math.max(0, Math.min(alturaSensorCm, nivel));
}
/** Pressão hidrostática (kPa) vira nível: 1 kPa aproxima 10,2 cm de água. */
export function pressaoParaNivelCm(kpa: number): number | null {
  if (!Number.isFinite(kpa) || kpa < 0 || kpa > 100) return null;
  return kpa * 10.2;
}
export function mediana(valores: readonly (number | null)[]): number | null {
  const v = valores.filter((x): x is number => x !== null && Number.isFinite(x))
    .sort((a, b) => a - b);
  if (v.length === 0) return null;
  const meio = Math.floor(v.length / 2);
  return v.length % 2 === 1 ? (v[meio] as number)
    : ((v[meio - 1] as number) + (v[meio] as number)) / 2;
}
/** Classificação com histerese: descer de estado exige folga, para o
 *  alarme não piscar com a marola encostando no limiar. */
export function classificar(nivelCm: number | null, c: Config, anterior: Estado): Estado {
  if (nivelCm === null || !Number.isFinite(nivelCm)) return "sem-leitura";
  const folga = anterior === "perigo" || anterior === "atencao" ? c.histereseCm : 0;
  if (nivelCm >= c.limiarPerigoCm - (anterior === "perigo" ? folga : 0)) return "perigo";
  if (nivelCm >= c.limiarAtencaoCm - folga) return "atencao";
  return "seguro";
}
/** Debounce: estado novo só vale depois de N amostras seguidas iguais.
 *  sem-leitura entra na hora (falha de sensor nunca espera). */
export function aplicarDebounce(brutos: readonly Estado[], amostras: number): Estado[] {
  if (!Number.isInteger(amostras) || amostras < 1)
    throw new RangeError("Debounce precisa de ao menos 1 amostra.");
  const saida: Estado[] = [];
  let vigente: Estado = "seguro"; let candidato: Estado = "seguro"; let seguidas = 0;
  for (const b of brutos) {
    if (b === "sem-leitura") { vigente = b; candidato = b; seguidas = 0; saida.push(vigente); continue; }
    if (b === candidato) seguidas += 1; else { candidato = b; seguidas = 1; }
    if (seguidas >= amostras) vigente = candidato;
    saida.push(vigente);
  }
  return saida;
}
export interface Leitura { minuto: number; nivelCm: number | null; chuvaMm: number; estado: Estado }
export function taxaSubidaCmPorHora(leituras: readonly Leitura[]): number | null {
  const validas = leituras.filter((l) => l.nivelCm !== null);
  if (validas.length < 2) return null;
  const a = validas[0] as Leitura; const b = validas[validas.length - 1] as Leitura;
  const horas = (b.minuto - a.minuto) / 60;
  if (!(horas > 0)) return null;
  return ((b.nivelCm as number) - (a.nivelCm as number)) / horas;
}
export function minutosAteLimiar(nivelCm: number, limiarCm: number, taxaCmHora: number): number | null {
  if (![nivelCm, limiarCm, taxaCmHora].every(Number.isFinite)) return null;
  if (nivelCm >= limiarCm) return 0;
  if (!(taxaCmHora > 0)) return null;
  return ((limiarCm - nivelCm) / taxaCmHora) * 60;
}
export function chuvaAcumuladaMm(eventos: readonly { minuto: number; mm: number }[]): number {
  let total = 0;
  for (const e of eventos) {
    if (!Number.isFinite(e.mm) || e.mm < 0 || e.mm > 500)
      throw new RangeError("Chuva por evento entre 0 e 500 mm.");
    total += e.mm;
  }
  return total;
}
/** Estimativa grosseira de subida por chuva e escoamento da bacia. */
export function subidaEstimadaCm(chuvaMm: number, coeficienteEscoamento: number): number {
  if (!Number.isFinite(chuvaMm) || chuvaMm < 0) throw new RangeError("Chuva não pode ser negativa.");
  if (!(coeficienteEscoamento >= 0 && coeficienteEscoamento <= 20))
    throw new RangeError("Coeficiente de escoamento entre 0 e 20.");
  return (chuvaMm / 10) * coeficienteEscoamento;
}
export interface PontoCalibracao { medidoCm: number; realCm: number }
export interface Calibracao { inclinacao: number; deslocamentoCm: number; erroMaxCm: number }
export function calibrar(pontos: readonly PontoCalibracao[]): Calibracao {
  if (pontos.length < 2) throw new RangeError("Calibração pede ao menos 2 pontos.");
  for (const p of pontos)
    if (!Number.isFinite(p.medidoCm) || !Number.isFinite(p.realCm))
      throw new RangeError("Ponto de calibração precisa ser número finito.");
  const n = pontos.length;
  const mx = pontos.reduce((s, p) => s + p.medidoCm, 0) / n;
  const my = pontos.reduce((s, p) => s + p.realCm, 0) / n;
  const den = pontos.reduce((s, p) => s + (p.medidoCm - mx) ** 2, 0);
  if (den === 0) throw new RangeError("Pontos medidos todos iguais: varie o nível e meça de novo.");
  const inclinacao = pontos.reduce((s, p) => s + (p.medidoCm - mx) * (p.realCm - my), 0) / den;
  const deslocamentoCm = my - inclinacao * mx;
  const erroMaxCm = Math.max(...pontos.map((p) =>
    Math.abs(inclinacao * p.medidoCm + deslocamentoCm - p.realCm)));
  return { inclinacao, deslocamentoCm, erroMaxCm };
}
export function aplicarCalibracao(nivelCm: number, cal: Calibracao): number {
  if (!Number.isFinite(nivelCm)) throw new RangeError("Nível precisa ser número finito.");
  return Math.max(0, cal.inclinacao * nivelCm + cal.deslocamentoCm);
}
/** Entrada de texto estrita: vírgula decimal aceita, resto recusado. */
export function parseNumero(texto: string): number | null {
  const t = texto.trim().replace(",", ".");
  if (!/^-?\d{1,6}(\.\d{1,4})?$/.test(t)) return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
}
export function estadoLabel(e: Estado): string {
  return { seguro: "Seguro", atencao: "Atenção", perigo: "Perigo", "sem-leitura": "Sem leitura" }[e];
}
export function alertaMensagem(e: Estado, nivelCm: number | null): string {
  if (e === "sem-leitura") return "Sensor sem leitura: confira alimentação, cabo e sujeira na face do sensor.";
  const n = formatarCm(nivelCm as number);
  if (e === "perigo") return `Perigo: água em ${n}. Não atravesse a rua alagada e avise quem mora na parte baixa.`;
  if (e === "atencao") return `Atenção: água em ${n} e subindo pode fechar a passagem. Prepare a saída pela parte alta.`;
  return `Seguro: água em ${n}, abaixo do limiar de atenção.`;
}
export function formatarCm(v: number): string {
  return `${v.toLocaleString("pt-BR", { maximumFractionDigits: 0 })} cm`;
}
export function formatarMm(v: number): string {
  return `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mm`;
}
function csvSeguro(s: string): string {
  const limpo = s.replace(/["\r\n]/g, " ");
  return /^[=+\-@]/.test(limpo) ? `'${limpo}` : limpo;
}
export interface Resumo {
  estadoAtual: Estado; nivelAtualCm: number | null; picoCm: number | null;
  chuvaTotalMm: number; taxaCmHora: number | null; minutosAtePerigo: number | null;
  leiturasValidas: number; totalLeituras: number;
}
export function resumir(leituras: readonly Leitura[], c: Config): Resumo {
  const validas = leituras.filter((l) => l.nivelCm !== null);
  const ultima = leituras[leituras.length - 1];
  const taxa = taxaSubidaCmPorHora(leituras.slice(-13));
  return {
    estadoAtual: ultima ? ultima.estado : "sem-leitura",
    nivelAtualCm: ultima ? ultima.nivelCm : null,
    picoCm: validas.length ? Math.max(...validas.map((l) => l.nivelCm as number)) : null,
    chuvaTotalMm: leituras.length ? (leituras[leituras.length - 1] as Leitura).chuvaMm : 0,
    taxaCmHora: taxa,
    minutosAtePerigo: ultima && ultima.nivelCm !== null && taxa !== null
      ? minutosAteLimiar(ultima.nivelCm, c.limiarPerigoCm, taxa) : null,
    leiturasValidas: validas.length, totalLeituras: leituras.length,
  };
}
export function relatorioTexto(nome: string, r: Resumo): string {
  return [
    `RÉGUA DE CHUVA: ${nome}`,
    `Estado: ${estadoLabel(r.estadoAtual)}`,
    `Nível atual: ${r.nivelAtualCm === null ? "sem leitura" : formatarCm(r.nivelAtualCm)}`,
    `Pico no período: ${r.picoCm === null ? "sem leitura" : formatarCm(r.picoCm)}`,
    `Chuva acumulada: ${formatarMm(r.chuvaTotalMm)}`,
    `Taxa de subida: ${r.taxaCmHora === null ? "sem dados" : `${formatarCm(r.taxaCmHora)} por hora`}`,
    `Tempo até o limiar de perigo: ${r.minutosAtePerigo === null ? "sem projeção" : `${Math.round(r.minutosAtePerigo)} min`}`,
    `Leituras válidas: ${r.leiturasValidas} de ${r.totalLeituras}`,
  ].join("\n");
}
export function relatorioCsv(leituras: readonly Leitura[]): string {
  const linhas = ["minuto;nivel_cm;chuva_acumulada_mm;estado"];
  for (const l of leituras)
    linhas.push(`${l.minuto};${l.nivelCm === null ? "" : l.nivelCm.toFixed(1)};${l.chuvaMm.toFixed(1)};${csvSeguro(estadoLabel(l.estado))}`);
  return linhas.join("\n");
}
export function relatorioJson(nome: string, r: Resumo): string {
  return JSON.stringify({ ponto: nome, ...r }, null, 2);
}
/** Contexto datado do alerta que motivou o projeto (frescor A87). */
export const ALERTA_INMET = {
  fonte: "INMET, alerta laranja de chuvas intensas",
  data: "2026-12-17", municipios: 394, ufs: "MG, RJ e ES",
  faixaMmDia: "50 a 100 mm por dia", validadeDias: 30,
} as const;
export function alertaVencido(hojeIso: string): boolean {
  const hoje = Date.parse(`${hojeIso}T00:00:00Z`);
  const base = Date.parse(`${ALERTA_INMET.data}T00:00:00Z`);
  if (!Number.isFinite(hoje)) throw new RangeError("Data de hoje inválida.");
  return (hoje - base) / 86400000 > ALERTA_INMET.validadeDias;
}
