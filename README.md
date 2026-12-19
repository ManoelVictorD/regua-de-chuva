# Régua de Chuva

![Tela inicial em desktop, baseline visual versionada](web/tests/visual-baselines/desktop.png)

Alerta local de nível de água para córrego e rua que alaga: um ESP32
com sensor ultrassônico impermeável mede a água em centímetros,
classifica **seguro**, **atenção** e **perigo** com histerese e
debounce, acende LED, apita no perigo e avisa na rede de casa, antes
de a passagem fechar.

**Simulador sem hardware:** https://manoelvictord.github.io/regua-de-chuva/

## A dor

Em 17/12/2026 o INMET emitiu alerta laranja de chuvas intensas para
394 municípios de MG, RJ e ES, com 50 a 100 mm por dia. O alerta diz
que vai chover na região; ele não diz quanto a água já subiu na sua
rua, nem se ainda dá para sair de carro. Quem mora na parte baixa
descobre quando a água já entrou. A régua mede o ponto exato, o tempo
todo, e transforma nível em decisão: sair agora, esperar ou não
atravessar.

dados-atualizados-em: 2026-12-19
dados-validade-dias: 180

Fonte do contexto: INMET, alerta laranja de chuvas intensas,
17/12/2026, 394 municípios de MG, RJ e ES, 50 a 100 mm por dia.
Preços de materiais conferidos em 19/12/2026, validade de 180 dias;
vencidos, o vigia de frescor reprova o CI até reconferir.

## O que ele faz

- Mede o nível a cada 30 s (mediana de 5 ecos do JSN-SR04T; sensor de
  pressão hidrostática também é suportado no núcleo).
- Classifica seguro, atenção (30 cm) e perigo (60 cm), limiares
  ajustáveis por ponto, com histerese de 5 cm para o alarme não
  piscar com a marola e debounce de 3 amostras contra pico isolado.
- Sem leitura entra na hora: sensor falhando nunca vira silêncio.
- LED por estado e buzzer em perigo, com botão físico e rota web
  autenticada para silenciar por 30 min.
- Interface web só na rede de casa: `GET /status` aberto na LAN,
  `POST /silenciar` com token do dono em comparação de tempo
  constante. Nenhuma credencial padrão existe.
- Webhook local opcional assinado com HMAC-SHA256, timestamp e nonce
  persistido contra replay; destino só em endereço privado validado
  por parsing (anti-SSRF).
- Telemetria MQTT opcional, sempre TLS na porta 8883 com a CA do
  broker colada pelo dono; sem broker definido, nada sai do aparelho.
- Watchdog de hardware, relógio monotônico de 64 bits e configuração
  inválida volta ao padrão seguro (fail-safe).
- Simulador no navegador com 5 cenários de cheia, gráfico de nível,
  chuva acumulada, limiares ajustáveis, calibração guiada e relatório
  em txt, csv e json.

## Materiais (conferidos em 19/12/2026)

| Peça | Uso | Faixa de preço |
|---|---|---|
| ESP32 DevKit | cérebro do aparelho | R$ 45 a 70 |
| JSN-SR04T | ultrassônico impermeável | R$ 55 a 85 |
| LEDs, buzzer, botão, resistores | aviso local | R$ 15 a 30 |
| Caixa estanque e poste | instalação fora da enxurrada | R$ 35 a 70 |
| Fonte 5 V com proteção | alimentação | R$ 25 a 45 |

Total estimado: R$ 175 a 300, sem mensalidade e sem nuvem obrigatória.

## Ligação resumida

Detalhe completo em `docs/ligacao.md`. JSN-SR04T: TRIG no GPIO 5, ECHO
no GPIO 18 (divisor de tensão se o módulo for de 5 V). LEDs nos GPIO
25, 26 e 27 com resistor de 220 ohm. Buzzer no GPIO 14. Botão de
silenciar no GPIO 0 (pull-up interno). Alimentação fora da área
alagável, com proteção contra surto.

## Calibração

1. Meça com trena a altura do sensor sobre o leito e grave em
   `firmware/src/secrets.h` (copiado do `.example`, fora do Git).
2. Pinte a régua física no poste com os limiares do seu ponto.
3. Confira a leitura contra a régua física em dois níveis; o
   simulador calcula inclinação e erro máximo da calibração.
4. Teste LED, buzzer, botão e silenciar antes da estação de chuva.

## Como rodar

```bash
# Simulador e testes do núcleo (Node 24)
cd simulator && npm ci && npm test

# Painel web
cd web && npm ci && npm run build && npm run preview

# Firmware: testes nativos Unity e build do ESP32
cd firmware && pio test -e native && pio run -e esp32dev
```

## Segurança

Sem credencial no repositório, sem senha padrão, TLS validado no
MQTT, webhook só para endereço privado com HMAC anti-replay, entrada
validada no núcleo e no simulador, CSP fechada no painel e console
silencioso provado em teste. Modelo de ameaças em `THREAT-MODEL.md`,
resposta a incidente em `docs/INCIDENT-RESPONSE.md`.

## Limites honestos

É um instrumento de aviso local, não um serviço oficial de alerta.
Não substitui Defesa Civil (199) nem Corpo de Bombeiros (193), não
mede vazão e não prevê chuva. Sensor sujo, poste torto ou limiar mal
escolhido geram aviso errado: a calibração contra a régua física é
parte do produto, não enfeite.

## Licença

MIT. Veja `LICENSE`.

## Canário de detecção (A49)

URL de canário plantada para detectar acesso indevido a este arquivo;
nunca deve ser acessada: https://diqoneroweh2aeym0ti4443ry.canarytokens.com/images/traffic/diqoneroweh2aeym0ti4443ry/index.html
