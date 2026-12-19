// Régua de Chuva: payload do webhook local de alerta (lógica pura).
// JSON com escape real, nível inválido vira null e buffer pequeno
// RECUSA em vez de enviar JSON cortado. A assinatura HMAC cobre
// "<timestamp>.<nonce>.<corpo>" e o receptor rejeita replay
// (janela de 5 min + nonce nunca repetido, docs/alerta-local.md).
#pragma once
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <cstring>
namespace regua {
inline bool EscaparJson(const char* entrada, char* saida, std::size_t cap) {
  if (entrada == nullptr || saida == nullptr || cap == 0) return false;
  std::size_t o = 0;
  for (const unsigned char* p =
           reinterpret_cast<const unsigned char*>(entrada);
       *p != 0; ++p) {
    char buf[8]; const char* trecho = buf; std::size_t n;
    switch (*p) {
      case '"': trecho = "\\\""; n = 2; break;
      case '\\': trecho = "\\\\"; n = 2; break;
      case '\b': trecho = "\\b"; n = 2; break;
      case '\f': trecho = "\\f"; n = 2; break;
      case '\n': trecho = "\\n"; n = 2; break;
      case '\r': trecho = "\\r"; n = 2; break;
      case '\t': trecho = "\\t"; n = 2; break;
      default:
        if (*p < 0x20) {
          n = static_cast<std::size_t>(
              std::snprintf(buf, sizeof(buf), "\\u%04x", *p));
        } else { buf[0] = static_cast<char>(*p); n = 1; }
    }
    if (o + n + 1 > cap) return false;
    std::memcpy(saida + o, trecho, n); o += n;
  }
  saida[o] = '\0';
  return true;
}
inline bool MontarPayloadAlerta(const char* evento, const char* ponto_nome,
                                float nivel_cm, float chuva_mm,
                                char* saida, std::size_t cap) {
  char evento_esc[64]; char nome_esc[160];
  if (!EscaparJson(evento, evento_esc, sizeof(evento_esc)) ||
      !EscaparJson(ponto_nome, nome_esc, sizeof(nome_esc))) return false;
  char nivel_txt[24]; char chuva_txt[24];
  if (std::isfinite(nivel_cm) && nivel_cm >= 0.0f)
    std::snprintf(nivel_txt, sizeof(nivel_txt), "%.1f",
                  static_cast<double>(nivel_cm));
  else std::snprintf(nivel_txt, sizeof(nivel_txt), "null");
  if (std::isfinite(chuva_mm) && chuva_mm >= 0.0f)
    std::snprintf(chuva_txt, sizeof(chuva_txt), "%.1f",
                  static_cast<double>(chuva_mm));
  else std::snprintf(chuva_txt, sizeof(chuva_txt), "null");
  const int escrito = std::snprintf(
      saida, cap,
      "{\"evento\":\"%s\",\"ponto\":\"%s\",\"nivel_cm\":%s,"
      "\"chuva_mm\":%s}",
      evento_esc, nome_esc, nivel_txt, chuva_txt);
  return escrito > 0 && static_cast<std::size_t>(escrito) < cap;
}
}  // namespace regua
