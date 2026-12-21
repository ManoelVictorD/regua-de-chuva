// Régua de Chuva: firmware ESP32.
// Sensor ultrassônico impermeável (JSN-SR04T) sobre o córrego ou a
// rua que alaga: mediana de 5 ecos, nível em cm, estados seguro,
// atenção e perigo com histerese e debounce, LED por estado, buzzer
// em perigo (botão silencia por 30 min), interface web só na rede de
// casa, webhook local assinado e telemetria MQTT opcional por TLS.
// Sem credencial padrão: rede só com secrets.h do dono.
#include <Arduino.h>
#include "esp09_guard.h"
#include <ESPmDNS.h>
#include <HTTPClient.h>
#include <Preferences.h>
#include <WebServer.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <esp_task_wdt.h>
#include <mbedtls/md.h>

#include "local_url.h"
#include "monotonic.h"
#include "mqtt.h"
#include "regua.h"
#include "token.h"
#include "webhook.h"

#if __has_include("secrets.h")
#include "secrets.h"
#else
#define REGUA_PONTO_NOME "Ponto de monitoramento"
#define REGUA_ALTURA_SENSOR_CM 300.0f
#define REGUA_LIMIAR_ATENCAO_CM 30.0f
#define REGUA_LIMIAR_PERIGO_CM 60.0f
#define REGUA_WIFI_SSID ""
#define REGUA_WIFI_SENHA ""
#define REGUA_DEVICE_TOKEN ""
#define REGUA_WEBHOOK_URL ""
#define REGUA_WEBHOOK_SEGREDO ""
#define REGUA_MQTT_HOST ""
#define REGUA_MQTT_USUARIO ""
#define REGUA_MQTT_SENHA ""
#define REGUA_MQTT_CA_PEM ""
#endif

namespace {
constexpr int kPinTrig = 5;
constexpr int kPinEcho = 18;
constexpr int kPinLedSeguro = 25;
constexpr int kPinLedAtencao = 26;
constexpr int kPinLedPerigo = 27;
constexpr int kPinBuzzer = 14;
constexpr int kPinBotao = 0;
constexpr uint32_t kIntervaloLeituraMs = 30000;
constexpr uint32_t kSilencioMs = 30UL * 60UL * 1000UL;

regua::Config g_config;
regua::Debounce g_debounce;
regua::Estado g_estado = regua::Estado::SemLeitura;
regua::Estado g_anterior = regua::Estado::Seguro;
float g_nivel_cm = -1.0f;
float g_taxa_cm_h = 0.0f;
uint64_t g_silenciado_ate_ms = 0;
uint64_t g_ultima_leitura_ms = 0;
uint32_t g_nonce = 0;
regua::MonotonicClock g_relogio;
WebServer g_server(80);
Preferences g_prefs;
bool g_rede = false;

float LerDistanciaCm() {
  digitalWrite(kPinTrig, LOW);
  delayMicroseconds(2);
  digitalWrite(kPinTrig, HIGH);
  delayMicroseconds(10);
  digitalWrite(kPinTrig, LOW);
  const unsigned long eco = pulseIn(kPinEcho, HIGH, 30000UL);
  if (eco == 0) return -1.0f;
  return static_cast<float>(eco) / 58.0f;
}

void AplicarSaidas(uint64_t agora_ms) {
  digitalWrite(kPinLedSeguro, g_estado == regua::Estado::Seguro ? HIGH : LOW);
  digitalWrite(kPinLedAtencao, g_estado == regua::Estado::Atencao ? HIGH : LOW);
  const bool perigo = g_estado == regua::Estado::Perigo;
  digitalWrite(kPinLedPerigo, perigo ? HIGH : LOW);
  const bool apita = perigo && agora_ms >= g_silenciado_ate_ms;
  digitalWrite(kPinBuzzer, apita && (agora_ms / 500) % 2 == 0 ? HIGH : LOW);
}

String JsonStatus() {
  // Status online retido (ESP-09): o LWT troca para offline se a
  // conexão cair sem DISCONNECT.
  const std::size_t n_online = regua::MontarPublish(
      "regua-de-chuva/status", "online", pacote, sizeof(pacote), true);
  if (n_online > 0) cliente.write(pacote, n_online);
  char corpo[256];
  regua::MontarPayloadAlerta(regua::EstadoNome(g_estado), REGUA_PONTO_NOME,
                             g_nivel_cm, -1.0f, corpo, sizeof(corpo));
  return String(corpo);
}

bool Autenticado() {
  const String auth = g_server.header("Authorization");
  return regua::BasicConfere(auth.c_str(), REGUA_DEVICE_TOKEN);
}

void EnviarWebhook() {
  if (String(REGUA_WEBHOOK_URL).isEmpty() ||
      String(REGUA_WEBHOOK_SEGREDO).isEmpty() || !g_rede) return;
  if (!regua::IsLocalUrl(REGUA_WEBHOOK_URL)) return;  // anti-SSRF
  // Status online retido (ESP-09): o LWT troca para offline se a
  // conexão cair sem DISCONNECT.
  const std::size_t n_online = regua::MontarPublish(
      "regua-de-chuva/status", "online", pacote, sizeof(pacote), true);
  if (n_online > 0) cliente.write(pacote, n_online);
  char corpo[256];
  if (!regua::MontarPayloadAlerta(regua::EstadoNome(g_estado),
                                  REGUA_PONTO_NOME, g_nivel_cm, -1.0f,
                                  corpo, sizeof(corpo))) return;
  ++g_nonce;
  g_prefs.putUInt("nonce", g_nonce);
  const String carimbo = String(static_cast<unsigned long>(time(nullptr)));
  const String base = carimbo + "." + String(g_nonce) + "." + corpo;
  uint8_t mac[32];
  {
    // HMAC-SHA256 manual sobre mbedtls_md (a variante hmac_* nem
    // sempre vem compilada no core): ipad/opad com chave hasheada
    // quando maior que o bloco de 64 bytes.
    uint8_t chave[64] = {0};
    const std::size_t klen = strlen(REGUA_WEBHOOK_SEGREDO);
    if (klen > 64) {
      mbedtls_md(mbedtls_md_info_from_type(MBEDTLS_MD_SHA256),
                 reinterpret_cast<const uint8_t*>(REGUA_WEBHOOK_SEGREDO),
                 klen, chave);
    } else {
      memcpy(chave, REGUA_WEBHOOK_SEGREDO, klen);
    }
    uint8_t bloco[64];
    uint8_t interno[32];
    mbedtls_md_context_t ctx;
    mbedtls_md_init(&ctx);
    mbedtls_md_setup(&ctx, mbedtls_md_info_from_type(MBEDTLS_MD_SHA256), 0);
    for (int i = 0; i < 64; ++i) bloco[i] = chave[i] ^ 0x36;
    mbedtls_md_starts(&ctx);
    mbedtls_md_update(&ctx, bloco, 64);
    mbedtls_md_update(&ctx, reinterpret_cast<const uint8_t*>(base.c_str()),
                      base.length());
    mbedtls_md_finish(&ctx, interno);
    for (int i = 0; i < 64; ++i) bloco[i] = chave[i] ^ 0x5c;
    mbedtls_md_starts(&ctx);
    mbedtls_md_update(&ctx, bloco, 64);
    mbedtls_md_update(&ctx, interno, 32);
    mbedtls_md_finish(&ctx, mac);
    mbedtls_md_free(&ctx);
  }
  char hex[65];
  for (int i = 0; i < 32; ++i) snprintf(hex + i * 2, 3, "%02x", mac[i]);
  HTTPClient http;
  http.setTimeout(5000);
  if (!http.begin(REGUA_WEBHOOK_URL)) return;
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Regua-Timestamp", carimbo);
  http.addHeader("X-Regua-Nonce", String(g_nonce));
  http.addHeader("X-Regua-Signature", String("sha256=") + hex);
  http.POST(reinterpret_cast<uint8_t*>(corpo), strlen(corpo));
  http.end();
}

void EnviarMqtt() {
  if (String(REGUA_MQTT_HOST).isEmpty() ||
      String(REGUA_MQTT_CA_PEM).isEmpty() || !g_rede) return;
  WiFiClientSecure cliente;
  cliente.setCACert(REGUA_MQTT_CA_PEM);  // TLS validado, sem insecure
  cliente.setTimeout(5);
  if (!cliente.connect(REGUA_MQTT_HOST, 8883)) return;
  uint8_t pacote[640];
  const std::size_t n_connect = regua::MontarConnect(
      "regua-de-chuva", REGUA_MQTT_USUARIO, REGUA_MQTT_SENHA,
      "regua-de-chuva/status", "offline", pacote, sizeof(pacote));
  if (n_connect == 0 || cliente.write(pacote, n_connect) != n_connect) {
    cliente.stop(); return;
  }
  uint8_t resposta[4] = {0};
  const int lidos = cliente.read(resposta, sizeof(resposta));
  if (lidos < 4 || resposta[0] != 0x20 || resposta[3] != 0) {
    cliente.stop(); return;  // CONNACK recusado: não publica
  }
  // Status online retido (ESP-09): o LWT troca para offline se a
  // conexão cair sem DISCONNECT.
  const std::size_t n_online = regua::MontarPublish(
      "regua-de-chuva/status", "online", pacote, sizeof(pacote), true);
  if (n_online > 0) cliente.write(pacote, n_online);
  char corpo[256];
  regua::MontarPayloadAlerta(regua::EstadoNome(g_estado), REGUA_PONTO_NOME,
                             g_nivel_cm, -1.0f, corpo, sizeof(corpo));
  const std::size_t n_publish = regua::MontarPublish(
      "regua-de-chuva/nivel", corpo, pacote, sizeof(pacote));
  if (n_publish > 0) cliente.write(pacote, n_publish);
  const uint8_t desconectar[2] = {0xE0, 0x00};  // DISCONNECT gracioso
  cliente.write(desconectar, sizeof(desconectar));
  cliente.stop();
}

void NovaLeitura(uint64_t agora_ms) {
  float niveis[5];
  for (int i = 0; i < 5; ++i) {
    niveis[i] = regua::DistanciaParaNivelCm(LerDistanciaCm(),
                                            g_config.altura_sensor_cm);
    delay(60);
    esp_task_wdt_reset();
  }
  static float historico[13];
  static float minutos[13];
  static int pos = 0;
  g_nivel_cm = regua::Mediana(niveis, 5);
  historico[pos % 13] = g_nivel_cm;
  minutos[pos % 13] = static_cast<float>(agora_ms / 60000ULL);
  ++pos;
  g_taxa_cm_h = regua::TaxaSubidaCmHora(historico, minutos, 13);
  const regua::Estado bruto =
      regua::Classificar(g_nivel_cm, g_config, g_anterior);
  if (bruto != regua::Estado::SemLeitura) g_anterior = bruto;
  const regua::Estado novo =
      g_debounce.Aplicar(bruto, g_config.debounce_amostras);
  if (novo != g_estado) {
    g_estado = novo;
    EnviarWebhook();
    EnviarMqtt();
  }
}
}  // namespace

// ESP-09 (2026-12-21): sequencia monotonica de versao persistida em
// NVS (anti-rollback). Downgrade detectado na partida fica registrado
// e sinalizado; a recusa na instalacao exige OTA assinado A/B e
// secure boot em hardware, aberto nomeado em docs/ESPECIALISTAS.md.
// O alerta local nunca e desligado por isto: aparelho de seguranca
// mudo e pior que aparelho em versao antiga sinalizada.
static constexpr uint32_t kFirmwareSeqEsp09 = 1;
static bool g_downgrade_detectado_esp09 = false;
static void VerificarAntiRollbackEsp09() {
  Preferences prefs_esp09;
  prefs_esp09.begin("esp09", false);
  const uint32_t persistida = prefs_esp09.getUInt("fw_seq", 0);
  if (regua::DecidirVersao(kFirmwareSeqEsp09, persistida) ==
      regua::DecisaoVersao::kDowngradeRecusado) {
    g_downgrade_detectado_esp09 = true;
    Serial.println("ESP-09: downgrade recusado, sequencia persistida maior");
  } else if (kFirmwareSeqEsp09 > persistida) {
    prefs_esp09.putUInt("fw_seq", regua::SequenciaPersistidaApos(
                                     kFirmwareSeqEsp09, persistida));
  }
  prefs_esp09.end();
  Serial.printf("ESP-09: sequencia %u, downgrade detectado: %s\n",
                static_cast<unsigned>(kFirmwareSeqEsp09),
                g_downgrade_detectado_esp09 ? "sim" : "nao");
}

void setup() {
  VerificarAntiRollbackEsp09();
  Serial.begin(115200);
  pinMode(kPinTrig, OUTPUT);
  pinMode(kPinEcho, INPUT);
  pinMode(kPinLedSeguro, OUTPUT);
  pinMode(kPinLedAtencao, OUTPUT);
  pinMode(kPinLedPerigo, OUTPUT);
  pinMode(kPinBuzzer, OUTPUT);
  pinMode(kPinBotao, INPUT_PULLUP);
  g_config.altura_sensor_cm = REGUA_ALTURA_SENSOR_CM;
  g_config.limiar_atencao_cm = REGUA_LIMIAR_ATENCAO_CM;
  g_config.limiar_perigo_cm = REGUA_LIMIAR_PERIGO_CM;
  if (!regua::ConfigValida(g_config)) {
    g_config = regua::Config{};  // fail-safe: volta ao padrão seguro
  }
  g_prefs.begin("regua", false);
  g_nonce = g_prefs.getUInt("nonce", 0);
  esp_task_wdt_config_t wdt = {};
  wdt.timeout_ms = 30000;
  wdt.idle_core_mask = (1 << portNUM_PROCESSORS) - 1;
  wdt.trigger_panic = true;
  esp_task_wdt_init(&wdt);
  esp_task_wdt_add(nullptr);
  if (!String(REGUA_WIFI_SSID).isEmpty()) {
    WiFi.mode(WIFI_STA);
    WiFi.begin(REGUA_WIFI_SSID, REGUA_WIFI_SENHA);
    for (int i = 0; i < 40 && WiFi.status() != WL_CONNECTED; ++i) {
      delay(250);
      esp_task_wdt_reset();
    }
    g_rede = WiFi.status() == WL_CONNECTED;
    if (g_rede) {
      configTime(0, 0, "pool.ntp.org");
      MDNS.begin("regua-de-chuva");
      g_server.on("/status", HTTP_GET, []() {
        g_server.send(200, "application/json", JsonStatus());
      });
      g_server.on("/silenciar", HTTP_POST, []() {
        if (!Autenticado()) {
          g_server.sendHeader("WWW-Authenticate", "Basic realm=\"regua\"");
          g_server.send(401, "text/plain", "autenticacao necessaria");
          return;
        }
        g_silenciado_ate_ms =
            g_relogio.Update(millis()) + kSilencioMs;
        g_server.send(200, "text/plain", "silenciado por 30 min");
      });
      g_server.onNotFound([]() {
        g_server.send(404, "text/plain", "nao encontrado");
      });
      g_server.begin();
    }
  }
}

void loop() {
  esp_task_wdt_reset();
  const uint64_t agora = g_relogio.Update(millis());
  if (digitalRead(kPinBotao) == LOW) {
    g_silenciado_ate_ms = agora + kSilencioMs;
  }
  if (agora - g_ultima_leitura_ms >= kIntervaloLeituraMs ||
      g_ultima_leitura_ms == 0) {
    g_ultima_leitura_ms = agora;
    NovaLeitura(agora);
    Serial.printf("nivel_cm=%.1f estado=%s taxa_cm_h=%.1f\n",
                  static_cast<double>(g_nivel_cm),
                  regua::EstadoNome(g_estado),
                  static_cast<double>(g_taxa_cm_h));
  }
  AplicarSaidas(agora);
  if (g_rede) g_server.handleClient();
  delay(50);
}
