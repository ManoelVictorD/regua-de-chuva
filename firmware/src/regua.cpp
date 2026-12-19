#include "regua.h"
#include <cmath>
namespace regua {
bool ConfigValida(const Config& c) {
  if (!std::isfinite(c.altura_sensor_cm) || c.altura_sensor_cm < 50.0f ||
      c.altura_sensor_cm > 800.0f) return false;
  if (!(c.limiar_atencao_cm > 0.0f) ||
      !(c.limiar_perigo_cm > c.limiar_atencao_cm)) return false;
  if (c.limiar_perigo_cm >= c.altura_sensor_cm) return false;
  if (!(c.histerese_cm >= 0.0f) || c.histerese_cm >= c.limiar_atencao_cm)
    return false;
  return c.debounce_amostras >= 1 && c.debounce_amostras <= 10;
}
float DistanciaParaNivelCm(float distancia_cm, float altura_sensor_cm) {
  if (!std::isfinite(distancia_cm) || !std::isfinite(altura_sensor_cm))
    return -1.0f;
  if (distancia_cm < 2.0f || distancia_cm > altura_sensor_cm + 20.0f)
    return -1.0f;
  const float nivel = altura_sensor_cm - distancia_cm;
  if (nivel < 0.0f) return 0.0f;
  return nivel > altura_sensor_cm ? altura_sensor_cm : nivel;
}
float PressaoParaNivelCm(float kpa) {
  if (!std::isfinite(kpa) || kpa < 0.0f || kpa > 100.0f) return -1.0f;
  return kpa * 10.2f;
}
float Mediana(const float* valores, std::size_t n) {
  float buf[16]; std::size_t m = 0;
  for (std::size_t i = 0; i < n && m < 16; ++i)
    if (std::isfinite(valores[i]) && valores[i] >= 0.0f) buf[m++] = valores[i];
  if (m == 0) return -1.0f;
  for (std::size_t i = 1; i < m; ++i) {
    const float v = buf[i]; std::size_t j = i;
    while (j > 0 && buf[j - 1] > v) { buf[j] = buf[j - 1]; --j; }
    buf[j] = v;
  }
  return m % 2 == 1 ? buf[m / 2] : (buf[m / 2 - 1] + buf[m / 2]) / 2.0f;
}
Estado Classificar(float nivel_cm, const Config& c, Estado anterior) {
  if (!std::isfinite(nivel_cm) || nivel_cm < 0.0f) return Estado::SemLeitura;
  const float folga = (anterior == Estado::Perigo ||
                       anterior == Estado::Atencao) ? c.histerese_cm : 0.0f;
  const float limiar_perigo = c.limiar_perigo_cm -
      (anterior == Estado::Perigo ? folga : 0.0f);
  if (nivel_cm >= limiar_perigo) return Estado::Perigo;
  if (nivel_cm >= c.limiar_atencao_cm - folga) return Estado::Atencao;
  return Estado::Seguro;
}
Estado Debounce::Aplicar(Estado bruto, int amostras) {
  if (amostras < 1) amostras = 1;
  if (bruto == Estado::SemLeitura) {
    vigente = bruto; candidato = bruto; seguidas = 0; return vigente;
  }
  if (bruto == candidato) ++seguidas;
  else { candidato = bruto; seguidas = 1; }
  if (seguidas >= amostras) vigente = candidato;
  return vigente;
}
float TaxaSubidaCmHora(const float* niveis, const float* minutos,
                       std::size_t n) {
  float primeiro = -1.0f, ultimo = -1.0f, t0 = 0.0f, t1 = 0.0f;
  int validas = 0;
  for (std::size_t i = 0; i < n; ++i) {
    if (!std::isfinite(niveis[i]) || niveis[i] < 0.0f) continue;
    if (validas == 0) { primeiro = niveis[i]; t0 = minutos[i]; }
    ultimo = niveis[i]; t1 = minutos[i]; ++validas;
  }
  if (validas < 2 || !(t1 > t0)) return 0.0f;
  return (ultimo - primeiro) / ((t1 - t0) / 60.0f);
}
const char* EstadoNome(Estado e) {
  switch (e) {
    case Estado::Seguro: return "seguro";
    case Estado::Atencao: return "atencao";
    case Estado::Perigo: return "perigo";
    case Estado::SemLeitura: return "sem-leitura";
  }
  return "sem-leitura";
}
}  // namespace regua
