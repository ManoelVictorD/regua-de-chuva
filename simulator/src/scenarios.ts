// Cenários determinísticos de cheia (sem aleatoriedade): a mesma
// entrada gera a mesma série no teste, no CI e no navegador.
import {
  aplicarDebounce, classificar, validarConfig,
  type Config, type Estado, type Leitura,
} from "./regua.js";
export type ScenarioId = "chuva-fraca" | "temporal" | "cheia-rapida" | "sensor-falhando" | "recuo";
export interface Scenario { id: ScenarioId; nome: string; descricao: string }
export const SCENARIOS: Scenario[] = [
  { id: "chuva-fraca", nome: "Chuva fraca", descricao: "Chuva leve a tarde toda: o nível sobe pouco e fica no seguro." },
  { id: "temporal", nome: "Temporal de 100 mm", descricao: "Temporal forte: cruza atenção e encosta no perigo." },
  { id: "cheia-rapida", nome: "Cheia rápida do córrego", descricao: "Cabeça de água descendo: sobe depressa e passa do perigo." },
  { id: "sensor-falhando", nome: "Sensor falhando", descricao: "Eco perdido no meio da chuva: sem leitura entra na hora." },
  { id: "recuo", nome: "Água recuando", descricao: "Depois do pico, a água baixa e a histerese segura o estado." },
];
const PASSO_MIN = 10; const PASSOS = 37;
function nivelBase(id: ScenarioId, i: number): number | null {
  const t = i / (PASSOS - 1);
  switch (id) {
    case "chuva-fraca": return 4 + 10 * t + Math.sin(i * 1.7) * 1.2;
    case "temporal": return 5 + 62 * t * t + Math.sin(i * 1.3) * 1.5;
    case "cheia-rapida": return 6 + 95 / (1 + Math.exp(-(t - 0.45) * 9));
    case "sensor-falhando":
      if (i >= 14 && i <= 20) return null;
      return 5 + 40 * t;
    case "recuo": return 78 - 66 * t + Math.sin(i * 1.1) * 1.4;
  }
}
function chuvaBase(id: ScenarioId, i: number): number {
  const t = i / (PASSOS - 1);
  const total = { "chuva-fraca": 18, temporal: 100, "cheia-rapida": 74,
    "sensor-falhando": 55, recuo: 88 }[id];
  return total * t;
}
export function generateScenario(id: ScenarioId, config: Config): Leitura[] {
  validarConfig(config);
  const brutos: Estado[] = []; const niveis: (number | null)[] = [];
  let anterior: Estado = "seguro";
  for (let i = 0; i < PASSOS; i += 1) {
    const n = nivelBase(id, i);
    niveis.push(n === null ? null : Math.max(0, n));
    const e = classificar(niveis[i] as number | null, config, anterior);
    brutos.push(e); if (e !== "sem-leitura") anterior = e;
  }
  const estados = aplicarDebounce(brutos, config.debounceAmostras);
  return niveis.map((nivelCm, i) => ({
    minuto: i * PASSO_MIN, nivelCm, chuvaMm: chuvaBase(id, i),
    estado: estados[i] as Estado,
  }));
}
