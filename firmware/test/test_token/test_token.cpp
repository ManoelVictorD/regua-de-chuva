// Regressão do parecer ESP-05 18/12/2026: token comparado com
// `String !=` (oráculo de tempo) e status da casa sem autenticação
// na LAN. A comparação em tempo constante e o Basic com o mesmo
// token vivem no núcleo puro (token.h) e são provados aqui; o
// tempo em si não é assertável em host - o que se prova é a
// semântica exata (só o token idêntico confere) e o fail-closed.
#include <unity.h>

#include "token.h"

using regua::BasicConfere;
using regua::TokenConfere;

void setUp() {}
void tearDown() {}

static void test_token_exato_confere() {
  TEST_ASSERT_TRUE(TokenConfere("segredo-teste", "segredo-teste"));
  TEST_ASSERT_TRUE(TokenConfere("a", "a"));
  TEST_ASSERT_TRUE(TokenConfere("com espaco e :dois-pontos",
                                "com espaco e :dois-pontos"));
}

static void test_token_diferente_nao_confere() {
  TEST_ASSERT_FALSE(TokenConfere("segredo-teste", "segredo-testf"));
  TEST_ASSERT_FALSE(TokenConfere("segredo-teste", "xegredo-teste"));
  TEST_ASSERT_FALSE(TokenConfere("segredo-teste", "SEGREDO-TESTE"));
  TEST_ASSERT_FALSE(TokenConfere("segredo-teste", "segredo-teste "));
  TEST_ASSERT_FALSE(TokenConfere("segredo-teste", " segredo-teste"));
}

static void test_comprimento_diferente_nao_confere() {
  // Prefixo certo não basta, nem token certo com sobra: o
  // comprimento entra na acumulação, sem saída antecipada.
  TEST_ASSERT_FALSE(TokenConfere("segredo-teste", "segredo"));
  TEST_ASSERT_FALSE(TokenConfere("segredo-teste", "segredo-teste-extra"));
  TEST_ASSERT_FALSE(TokenConfere("segredo-teste", ""));
  TEST_ASSERT_FALSE(TokenConfere("a", "aa"));
  TEST_ASSERT_FALSE(TokenConfere("aa", "a"));
}

static void test_fail_closed_sem_token() {
  // Sem DEVICE_TOKEN definido, nada confere - nem vazio com vazio.
  TEST_ASSERT_FALSE(TokenConfere("", ""));
  TEST_ASSERT_FALSE(TokenConfere("", "qualquer"));
  TEST_ASSERT_FALSE(TokenConfere(nullptr, "qualquer"));
  TEST_ASSERT_FALSE(TokenConfere("segredo-teste", nullptr));
  TEST_ASSERT_FALSE(TokenConfere(nullptr, nullptr));
}

static void test_basic_com_token_como_senha() {
  // "dono:segredo-teste" - usuário ignorado, senha é o token.
  TEST_ASSERT_TRUE(
      BasicConfere("Basic ZG9ubzpzZWdyZWRvLXRlc3Rl", "segredo-teste"));
  TEST_ASSERT_TRUE(
      BasicConfere("basic eDpzZWdyZWRvLXRlc3Rl", "segredo-teste"));
  TEST_ASSERT_TRUE(
      BasicConfere("Basic OnNlZ3JlZG8tdGVzdGU=", "segredo-teste"));
  // Senha com dois-pontos: só o primeiro separa usuário de senha.
  TEST_ASSERT_TRUE(BasicConfere("Basic ZG9ubzpzZWdyZWRvLXRlc3RlOmV4dHJh",
                                "segredo-teste:extra"));
}

static void test_basic_recusa_errado_e_malformado() {
  TEST_ASSERT_FALSE(
      BasicConfere("Basic ZG9ubzplcnJhZG8=", "segredo-teste"));  // errado
  TEST_ASSERT_FALSE(
      BasicConfere("Basic ZG9ubzo=", "segredo-teste"));  // senha vazia
  TEST_ASSERT_FALSE(BasicConfere("Basic c2VtZG9pc3BvbnRvcw==",
                                 "segredo-teste"));  // sem dois-pontos
  TEST_ASSERT_FALSE(BasicConfere("Bearer ZG9ubzpzZWdyZWRvLXRlc3Rl",
                                 "segredo-teste"));  // esquema errado
  TEST_ASSERT_FALSE(BasicConfere("Basic ", "segredo-teste"));
  TEST_ASSERT_FALSE(BasicConfere("Basic !!!", "segredo-teste"));
  TEST_ASSERT_FALSE(BasicConfere("Basic ZG9ubzpzZWdyZWRvLXRlc3R",  // %4!=0
                                 "segredo-teste"));
  TEST_ASSERT_FALSE(BasicConfere("Basic ZG9ubzpzZWdyZWRvLXRlc3RlAGxpeG8=",
                                 "segredo-teste"));  // NUL no meio
  TEST_ASSERT_FALSE(BasicConfere(nullptr, "segredo-teste"));
  TEST_ASSERT_FALSE(
      BasicConfere("Basic ZG9ubzpzZWdyZWRvLXRlc3Rl", ""));  // fail-closed
  TEST_ASSERT_FALSE(
      BasicConfere("Basic ZG9ubzpzZWdyZWRvLXRlc3Rl", nullptr));
}

int main() {
  UNITY_BEGIN();
  RUN_TEST(test_token_exato_confere);
  RUN_TEST(test_token_diferente_nao_confere);
  RUN_TEST(test_comprimento_diferente_nao_confere);
  RUN_TEST(test_fail_closed_sem_token);
  RUN_TEST(test_basic_com_token_como_senha);
  RUN_TEST(test_basic_recusa_errado_e_malformado);
  return UNITY_END();
}
