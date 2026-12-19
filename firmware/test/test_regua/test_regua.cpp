#include <unity.h>
#include <cmath>
#include "regua.h"
using namespace regua;
void setUp() {}
void tearDown() {}
void test_config() {
  Config c; TEST_ASSERT_TRUE(ConfigValida(c));
  c.limiar_perigo_cm = 30.0f; TEST_ASSERT_FALSE(ConfigValida(c));
  c = Config{}; c.altura_sensor_cm = NAN;
  TEST_ASSERT_FALSE(ConfigValida(c));
  c = Config{}; c.debounce_amostras = 0;
  TEST_ASSERT_FALSE(ConfigValida(c));
}
void test_sensores() {
  TEST_ASSERT_FLOAT_WITHIN(0.01, 30.0, DistanciaParaNivelCm(270, 300));
  TEST_ASSERT_EQUAL_FLOAT(-1.0f, DistanciaParaNivelCm(1, 300));
  TEST_ASSERT_EQUAL_FLOAT(-1.0f, DistanciaParaNivelCm(NAN, 300));
  TEST_ASSERT_FLOAT_WITHIN(0.01, 51.0, PressaoParaNivelCm(5.0f));
  TEST_ASSERT_EQUAL_FLOAT(-1.0f, PressaoParaNivelCm(-1.0f));
  const float v[] = {10, -1, 30, 20};
  TEST_ASSERT_FLOAT_WITHIN(0.01, 20.0, Mediana(v, 4));
  const float vazio[] = {-1, -1};
  TEST_ASSERT_EQUAL_FLOAT(-1.0f, Mediana(vazio, 2));
}
void test_classificacao_histerese() {
  Config c;
  TEST_ASSERT_EQUAL_INT((int)Estado::Seguro, (int)Classificar(29, c, Estado::Seguro));
  TEST_ASSERT_EQUAL_INT((int)Estado::Atencao, (int)Classificar(30, c, Estado::Seguro));
  TEST_ASSERT_EQUAL_INT((int)Estado::Perigo, (int)Classificar(60, c, Estado::Atencao));
  TEST_ASSERT_EQUAL_INT((int)Estado::Perigo, (int)Classificar(56, c, Estado::Perigo));
  TEST_ASSERT_EQUAL_INT((int)Estado::Atencao, (int)Classificar(54, c, Estado::Perigo));
  TEST_ASSERT_EQUAL_INT((int)Estado::SemLeitura, (int)Classificar(-1, c, Estado::Perigo));
}
void test_debounce_e_taxa() {
  Debounce d;
  TEST_ASSERT_EQUAL_INT((int)Estado::Seguro, (int)d.Aplicar(Estado::Perigo, 3));
  TEST_ASSERT_EQUAL_INT((int)Estado::Seguro, (int)d.Aplicar(Estado::Perigo, 3));
  TEST_ASSERT_EQUAL_INT((int)Estado::Perigo, (int)d.Aplicar(Estado::Perigo, 3));
  TEST_ASSERT_EQUAL_INT((int)Estado::SemLeitura, (int)d.Aplicar(Estado::SemLeitura, 3));
  const float niveis[] = {10, -1, 40};
  const float minutos[] = {0, 30, 60};
  TEST_ASSERT_FLOAT_WITHIN(0.01, 30.0, TaxaSubidaCmHora(niveis, minutos, 3));
  TEST_ASSERT_EQUAL_STRING("perigo", EstadoNome(Estado::Perigo));
  TEST_ASSERT_EQUAL_STRING("sem-leitura", EstadoNome(Estado::SemLeitura));
}
int main() {
  UNITY_BEGIN();
  RUN_TEST(test_config);
  RUN_TEST(test_sensores);
  RUN_TEST(test_classificacao_histerese);
  RUN_TEST(test_debounce_e_taxa);
  return UNITY_END();
}
