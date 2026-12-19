// Autenticação da interface local (parecer ESP-05 18/12/2026): a
// comparação do DEVICE_TOKEN era `String !=`, que sai no primeiro
// byte diferente e vira oráculo de tempo na LAN. Aqui a comparação
// é em tempo constante sobre o maior comprimento (o menor é lido
// como zeros), sem saída antecipada; o único vazamento residual é
// o comprimento máximo entre esperado e recebido, inevitável sem
// hash criptográfico - e o comprimento do token não é o segredo.
// Código puro (sem Arduino) para teste nativo Unity.
#pragma once

#include <cstddef>
#include <cstring>

namespace regua {

// true só se `recebido` for exatamente `esperado`. Esperado vazio
// ou nulo nunca confere (fail-closed: sem token definido, nenhuma
// rota autenticada abre, nem com recebido vazio).
inline bool TokenConfere(const char* esperado, const char* recebido) {
  if (esperado == nullptr || recebido == nullptr) return false;
  const size_t len_esperado = std::strlen(esperado);
  const size_t len_recebido = std::strlen(recebido);
  if (len_esperado == 0) return false;
  const size_t maior =
      len_esperado > len_recebido ? len_esperado : len_recebido;
  // volatile: o compilador não pode encurtar o laço nem transformar
  // a acumulação em saída antecipada.
  volatile unsigned int diff =
      static_cast<unsigned int>(len_esperado ^ len_recebido);
  for (size_t i = 0; i < maior; ++i) {
    const unsigned char a =
        i < len_esperado ? static_cast<unsigned char>(esperado[i]) : 0;
    const unsigned char b =
        i < len_recebido ? static_cast<unsigned char>(recebido[i]) : 0;
    diff |= static_cast<unsigned int>(a ^ b);
  }
  return diff == 0;
}

namespace detalhe {

// Valor base64 de um caractere, ou -1 se fora do alfabeto.
inline int ValorBase64(char c) {
  if (c >= 'A' && c <= 'Z') return c - 'A';
  if (c >= 'a' && c <= 'z') return c - 'a' + 26;
  if (c >= '0' && c <= '9') return c - '0' + 52;
  if (c == '+') return 62;
  if (c == '/') return 63;
  return -1;
}

}  // namespace detalhe

// Autenticação HTTP Basic com o mesmo DEVICE_TOKEN como senha (o
// usuário é ignorado: quem prova é a senha). É a rota que o
// navegador sabe usar - sem ela a página inicial autenticada seria
// inalcançável para o dono. Decodificação base64 estrita: alfabeto
// fechado, padding só no fim, sem espaço/controle/NUL no resultado,
// teto de tamanho. A senha extraída confere em tempo constante.
inline bool BasicConfere(const char* authorization, const char* esperado) {
  if (authorization == nullptr || esperado == nullptr ||
      esperado[0] == '\0') {
    return false;
  }
  const char* esquema = "basic ";
  for (int i = 0; esquema[i] != '\0'; ++i) {
    char c = authorization[i];
    if (c >= 'A' && c <= 'Z') c = static_cast<char>(c - 'A' + 'a');
    if (c != esquema[i]) return false;
  }
  const char* b64 = authorization + 6;
  const size_t len = std::strlen(b64);
  if (len == 0 || len % 4 != 0) return false;
  // usuario:senha decodificado; teto generoso p/ token longo.
  char decodificado[256];
  size_t saida = 0;
  for (size_t i = 0; i < len; i += 4) {
    const bool ultimo = (i + 4 == len);
    int valores[4];
    int padding = 0;
    for (int j = 0; j < 4; ++j) {
      const char c = b64[i + j];
      if (c == '=') {
        if (!ultimo || j < 2) return false;
        ++padding;
        valores[j] = 0;
      } else {
        if (padding > 0) return false;  // dado depois do padding
        valores[j] = detalhe::ValorBase64(c);
        if (valores[j] < 0) return false;
      }
    }
    if (padding > 2) return false;
    const unsigned int trio = (static_cast<unsigned int>(valores[0]) << 18) |
                              (static_cast<unsigned int>(valores[1]) << 12) |
                              (static_cast<unsigned int>(valores[2]) << 6) |
                              static_cast<unsigned int>(valores[3]);
    const int bytes = 3 - padding;
    for (int j = 0; j < bytes; ++j) {
      if (saida + 1 >= sizeof(decodificado)) return false;
      const char c = static_cast<char>((trio >> (16 - 8 * j)) & 0xFF);
      if (c == '\0' || c == '\r' || c == '\n') return false;
      decodificado[saida++] = c;
    }
  }
  decodificado[saida] = '\0';
  const char* dois_pontos = std::strchr(decodificado, ':');
  if (dois_pontos == nullptr) return false;
  return TokenConfere(esperado, dois_pontos + 1);
}

}  // namespace regua
