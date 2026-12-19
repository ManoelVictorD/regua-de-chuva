// Régua de Chuva: núcleo puro do firmware (espelho de simulator/src).
// Sem Arduino aqui: o mesmo código roda no teste nativo Unity.
#pragma once
#include <cstddef>
namespace regua {
enum class Estado { Seguro, Atencao, Perigo, SemLeitura };
struct Config {
  float altura_sensor_cm = 300.0f;
  float limiar_atencao_cm = 30.0f;
  float limiar_perigo_cm = 60.0f;
  float histerese_cm = 5.0f;
  int debounce_amostras = 3;
};
bool ConfigValida(const Config& c);
// Distância sensor->água em nível sobre o leito; -1 = sem leitura.
float DistanciaParaNivelCm(float distancia_cm, float altura_sensor_cm);
float PressaoParaNivelCm(float kpa);
// Mediana dos valores >= 0; -1 se nenhum válido.
float Mediana(const float* valores, std::size_t n);
Estado Classificar(float nivel_cm, const Config& c, Estado anterior);
struct Debounce {
  Estado vigente = Estado::Seguro;
  Estado candidato = Estado::Seguro;
  int seguidas = 0;
  Estado Aplicar(Estado bruto, int amostras);
};
// Taxa de subida em cm/h entre primeira e última leitura válida.
float TaxaSubidaCmHora(const float* niveis, const float* minutos, std::size_t n);
const char* EstadoNome(Estado e);
}  // namespace regua
