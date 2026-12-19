// Relógio monotônico de 64 bits sobre millis() de 32 bits
// (auditoria quíntupla 16/12/2026, passada 4): millis() do ESP32
// vira aos ~49,7 dias; acumular o delta em uint32 (subtração sem
// sinal, correta no wrap) mantém o aparelho ligado o ano todo.
// Código puro para teste nativo Unity.
#pragma once

#include <cstdint>

namespace regua {

struct MonotonicClock {
  uint32_t last_raw_ms = 0;
  uint64_t total_ms = 0;
  bool started = false;

  // Alimenta com a leitura crua de millis() e devolve o total
  // monotônico de 64 bits. Chamar pelo menos uma vez a cada
  // ~49 dias (o loop chama a cada volta).
  uint64_t Update(uint32_t raw_ms) {
    if (!started) {
      started = true;
      last_raw_ms = raw_ms;
      return total_ms;
    }
    total_ms += static_cast<uint32_t>(raw_ms - last_raw_ms);
    last_raw_ms = raw_ms;
    return total_ms;
  }
};

}  // namespace regua
