#include <unity.h>
#include <cstring>
#include "mqtt.h"
#include "webhook.h"
using namespace regua;
void setUp() {}
void tearDown() {}
void test_connect() {
  uint8_t buf[640];
  const std::size_t n = MontarConnect("regua-1", "dono", "segredo-do-dono", "regua-de-chuva/status", "offline", buf, sizeof(buf));
  TEST_ASSERT_TRUE(n > 10);
  TEST_ASSERT_EQUAL_UINT8(0x10, buf[0]);
  TEST_ASSERT_EQUAL_size_t(0, MontarConnect("", "dono", "x", "regua-de-chuva/status", "offline", buf, sizeof(buf)));
  TEST_ASSERT_EQUAL_size_t(0, MontarConnect("regua-1", "", "x", "regua-de-chuva/status", "offline", buf, sizeof(buf)));
  TEST_ASSERT_EQUAL_size_t(0, MontarConnect("regua-1", "dono", "x", "regua-de-chuva/status", "offline", buf, 4));
  // LWT (ESP-09): flags de will QoS1 retain e topico/mensagem no corpo;
  // sem will o CONNECT e recusado.
  TEST_ASSERT_TRUE((buf[9] & 0x2C) == 0x2C);
  bool achou_offline = false;
  for (std::size_t i = 0; i + 7 <= n; ++i)
    if (std::memcmp(buf + i, "offline", 7) == 0) achou_offline = true;
  TEST_ASSERT_TRUE(achou_offline);
  TEST_ASSERT_EQUAL_size_t(0, MontarConnect("regua-1", "dono", "x", "", "offline", buf, sizeof(buf)));
  TEST_ASSERT_EQUAL_size_t(0, MontarConnect("regua-1", "dono", "x", "regua-de-chuva/status", nullptr, buf, sizeof(buf)));
}
void test_publish() {
  uint8_t buf[640];
  const std::size_t n = MontarPublish("regua-de-chuva/nivel", "{\"nivel_cm\":42}", buf, sizeof(buf));
  TEST_ASSERT_TRUE(n > 10);
  TEST_ASSERT_EQUAL_UINT8(0x30, buf[0]);
  TEST_ASSERT_EQUAL_size_t(0, MontarPublish("regua/#", "x", buf, sizeof(buf)));
  TEST_ASSERT_EQUAL_size_t(0, MontarPublish("", "x", buf, sizeof(buf)));
}
void test_webhook_payload() {
  char saida[256];
  TEST_ASSERT_TRUE(MontarPayloadAlerta("perigo", "Ponte \"velha\"", 72.5f, 88.0f, saida, sizeof(saida)));
  TEST_ASSERT_NOT_NULL(std::strstr(saida, "\\\"velha\\\""));
  TEST_ASSERT_NOT_NULL(std::strstr(saida, "\"nivel_cm\":72.5"));
  TEST_ASSERT_TRUE(MontarPayloadAlerta("sem-leitura", "Ponto", -1.0f, -1.0f, saida, sizeof(saida)));
  TEST_ASSERT_NOT_NULL(std::strstr(saida, "\"nivel_cm\":null"));
  char pequeno[16];
  TEST_ASSERT_FALSE(MontarPayloadAlerta("perigo", "Ponto", 1.0f, 1.0f, pequeno, sizeof(pequeno)));
}
int main() {
  UNITY_BEGIN();
  RUN_TEST(test_connect);
  RUN_TEST(test_publish);
  RUN_TEST(test_webhook_payload);
  return UNITY_END();
}
