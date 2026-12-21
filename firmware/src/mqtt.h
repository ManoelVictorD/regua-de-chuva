// Telemetria MQTT opcional: montagem pura dos pacotes CONNECT e
// PUBLISH (MQTT 3.1.1), testável sem rede. O transporte no aparelho
// é TLS (porta 8883, WiFiClientSecure com CA do dono); sem broker,
// usuário e senha definidos pelo dono em secrets.h, nada é enviado.
// Nenhuma credencial vive neste repositório.
#pragma once
#include <cstddef>
#include <cstdint>
#include <cstring>
namespace regua {
inline std::size_t CodificarComprimento(std::size_t valor, uint8_t* saida) {
  std::size_t n = 0;
  do {
    uint8_t b = static_cast<uint8_t>(valor % 128);
    valor /= 128;
    if (valor > 0) b |= 0x80;
    saida[n++] = b;
  } while (valor > 0 && n < 4);
  return n;
}
inline bool EscreverTexto(const char* texto, uint8_t* saida, std::size_t cap,
                          std::size_t& pos) {
  const std::size_t len = std::strlen(texto);
  if (len > 255 || pos + 2 + len > cap) return false;
  saida[pos++] = static_cast<uint8_t>(len >> 8);
  saida[pos++] = static_cast<uint8_t>(len & 0xFF);
  std::memcpy(saida + pos, texto, len);
  pos += len;
  return true;
}
// CONNECT com usuário/senha opcionais (ambos ou nenhum), clean
// session e Last Will retido (ESP-09, 2026-12-21): se a conexão cair
// sem DISCONNECT, o broker publica "offline" retido no tópico de
// status. Will QoS 1 e retain, como nos demais aparelhos da frota.
inline std::size_t MontarConnect(const char* client_id, const char* usuario,
                                 const char* senha, const char* will_topico,
                                 const char* will_mensagem, uint8_t* saida,
                                 std::size_t cap) {
  if (client_id == nullptr || client_id[0] == '\0' || saida == nullptr)
    return 0;
  const bool tem_usuario = usuario != nullptr && usuario[0] != '\0';
  const bool tem_senha = senha != nullptr && senha[0] != '\0';
  if (tem_senha && !tem_usuario) return 0;
  const bool tem_will = will_topico != nullptr && will_topico[0] != '\0' &&
                        will_mensagem != nullptr;
  if (!tem_will) return 0;  // LWT é obrigatório neste aparelho
  uint8_t corpo[320]; std::size_t pos = 0;
  if (!EscreverTexto("MQTT", corpo, sizeof(corpo), pos)) return 0;
  corpo[pos++] = 4;  // MQTT 3.1.1
  uint8_t flags = 0x02 | 0x04 | 0x08 | 0x20;  // clean + will QoS1 retain
  if (tem_usuario) flags |= 0x80;
  if (tem_senha) flags |= 0x40;
  corpo[pos++] = flags;
  corpo[pos++] = 0; corpo[pos++] = 60;  // keepalive 60 s
  if (!EscreverTexto(client_id, corpo, sizeof(corpo), pos)) return 0;
  if (!EscreverTexto(will_topico, corpo, sizeof(corpo), pos)) return 0;
  if (!EscreverTexto(will_mensagem, corpo, sizeof(corpo), pos)) return 0;
  if (tem_usuario && !EscreverTexto(usuario, corpo, sizeof(corpo), pos))
    return 0;
  if (tem_senha && !EscreverTexto(senha, corpo, sizeof(corpo), pos))
    return 0;
  uint8_t comp[4];
  const std::size_t ncomp = CodificarComprimento(pos, comp);
  if (1 + ncomp + pos > cap) return 0;
  saida[0] = 0x10;
  std::memcpy(saida + 1, comp, ncomp);
  std::memcpy(saida + 1 + ncomp, corpo, pos);
  return 1 + ncomp + pos;
}
// PUBLISH QoS 0; retain só para o status online/offline (ESP-09).
inline std::size_t MontarPublish(const char* topico, const char* payload,
                                 uint8_t* saida, std::size_t cap,
                                 bool retain = false) {
  if (topico == nullptr || topico[0] == '\0' || payload == nullptr ||
      saida == nullptr) return 0;
  if (std::strchr(topico, '#') != nullptr ||
      std::strchr(topico, '+') != nullptr) return 0;
  uint8_t corpo[512]; std::size_t pos = 0;
  if (!EscreverTexto(topico, corpo, sizeof(corpo), pos)) return 0;
  const std::size_t plen = std::strlen(payload);
  if (pos + plen > sizeof(corpo)) return 0;
  std::memcpy(corpo + pos, payload, plen);
  pos += plen;
  uint8_t comp[4];
  const std::size_t ncomp = CodificarComprimento(pos, comp);
  if (1 + ncomp + pos > cap) return 0;
  saida[0] = retain ? 0x31 : 0x30;
  std::memcpy(saida + 1, comp, ncomp);
  std::memcpy(saida + 1 + ncomp, corpo, pos);
  return 1 + ncomp + pos;
}
}  // namespace regua
