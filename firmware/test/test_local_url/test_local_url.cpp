// Regressão da auditoria quíntupla 16/12/2026 (passada 4): a
// checagem por prefixo aceitava host público disfarçado de local.
#include <unity.h>

#include "local_url.h"

using regua::IsLocalHost;
using regua::IsLocalUrl;

void setUp() {}
void tearDown() {}

static void test_aceita_local_de_verdade() {
  TEST_ASSERT_TRUE(IsLocalUrl("http://192.168.0.100/alerta"));
  TEST_ASSERT_TRUE(IsLocalUrl("http://192.168.1.50:8123/api/webhook/x"));
  TEST_ASSERT_TRUE(IsLocalUrl("http://10.0.0.5/hook"));
  TEST_ASSERT_TRUE(IsLocalUrl("http://172.16.0.1/hook"));
  TEST_ASSERT_TRUE(IsLocalUrl("http://172.31.255.254/hook"));
  TEST_ASSERT_TRUE(IsLocalUrl("http://127.0.0.1:9000/hook"));
  TEST_ASSERT_TRUE(IsLocalUrl("http://localhost/hook"));
  TEST_ASSERT_TRUE(IsLocalUrl("http://localhost:1883/hook"));
  TEST_ASSERT_TRUE(IsLocalUrl("http://homeassistant.local:8123/hook"));
}

static void test_recusa_prefixo_furavel() {
  TEST_ASSERT_FALSE(IsLocalUrl("http://192.168.evil.example/hook"));
  TEST_ASSERT_FALSE(IsLocalUrl("http://10.evil.example/hook"));
  TEST_ASSERT_FALSE(IsLocalUrl("http://localhost.evil.example/hook"));
  TEST_ASSERT_FALSE(IsLocalUrl("http://localhost@evil.example/hook"));
  TEST_ASSERT_FALSE(IsLocalUrl("http://192.168.0.1@evil.example/hook"));
  TEST_ASSERT_FALSE(IsLocalUrl("http://172.2.0.1/hook"));    // público
  TEST_ASSERT_FALSE(IsLocalUrl("http://172.15.0.1/hook"));   // público
  TEST_ASSERT_FALSE(IsLocalUrl("http://172.32.0.1/hook"));   // público
  TEST_ASSERT_FALSE(IsLocalUrl("http://172.200.0.1/hook"));  // público
  TEST_ASSERT_FALSE(IsLocalUrl("http://8.8.8.8/hook"));
  TEST_ASSERT_FALSE(IsLocalUrl("http://evil.example/hook"));
}

static void test_recusa_formato_hostil() {
  TEST_ASSERT_FALSE(IsLocalUrl("https://192.168.0.1/hook"));  // só http LAN
  TEST_ASSERT_FALSE(IsLocalUrl("http://192.168.0.256/hook"));
  TEST_ASSERT_FALSE(IsLocalUrl("http://192.168.00.1/hook"));  // zero à esquerda
  TEST_ASSERT_FALSE(IsLocalUrl("http://192.168.1/hook"));     // 3 octetos
  TEST_ASSERT_FALSE(IsLocalUrl("http://192.168.0.1:0/hook"));
  TEST_ASSERT_FALSE(IsLocalUrl("http://192.168.0.1:65536/hook"));
  TEST_ASSERT_FALSE(IsLocalUrl("http://192.168.0.1:abc/hook"));
  TEST_ASSERT_FALSE(IsLocalUrl("http://LOCALHOST/hook"));  // forma canônica
  TEST_ASSERT_FALSE(IsLocalUrl("http://192.168.0.1 /hook"));
  TEST_ASSERT_FALSE(IsLocalUrl("http://"));
  TEST_ASSERT_FALSE(IsLocalUrl(""));
  TEST_ASSERT_FALSE(IsLocalUrl(nullptr));
}

static void test_host_mqtt() {
  TEST_ASSERT_TRUE(IsLocalHost("192.168.0.100"));
  TEST_ASSERT_TRUE(IsLocalHost("broker.local"));
  TEST_ASSERT_FALSE(IsLocalHost("broker.example.com"));
  TEST_ASSERT_FALSE(IsLocalHost("172.2.0.1"));
  TEST_ASSERT_FALSE(IsLocalHost(""));
}

int main() {
  UNITY_BEGIN();
  RUN_TEST(test_aceita_local_de_verdade);
  RUN_TEST(test_recusa_prefixo_furavel);
  RUN_TEST(test_recusa_formato_hostil);
  RUN_TEST(test_host_mqtt);
  return UNITY_END();
}
