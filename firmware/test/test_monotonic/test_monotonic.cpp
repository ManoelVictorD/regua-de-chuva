// Regressão da auditoria quíntupla 16/12/2026 (passada 4):
// millis() de 32 bits vira aos ~49,7 dias.
#include <unity.h>

#include "monotonic.h"

using regua::MonotonicClock;

void setUp() {}
void tearDown() {}

static void test_sem_wrap() {
  MonotonicClock clock;
  TEST_ASSERT_EQUAL_UINT64(0, clock.Update(1000));
  TEST_ASSERT_EQUAL_UINT64(1500, clock.Update(2500));
  TEST_ASSERT_EQUAL_UINT64(1500, clock.Update(2500));
}

static void test_atravessa_wrap() {
  MonotonicClock clock;
  const uint32_t quase = 0xFFFFFFFFu - 999;  // 1 s antes do wrap
  TEST_ASSERT_EQUAL_UINT64(0, clock.Update(quase));
  // 2 s depois: raw já virou para 1000; total tem que ser 2000.
  TEST_ASSERT_EQUAL_UINT64(2000, clock.Update(1000));
  TEST_ASSERT_EQUAL_UINT64(86402000ULL, clock.Update(1000 + 86400000u));
}

int main() {
  UNITY_BEGIN();
  RUN_TEST(test_sem_wrap);
  RUN_TEST(test_atravessa_wrap);
  return UNITY_END();
}
