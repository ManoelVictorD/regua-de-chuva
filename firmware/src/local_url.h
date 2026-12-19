// Validação de endereço local por parsing real (auditoria quíntupla
// 16/12/2026, passada 4): a checagem anterior por prefixo aceitava
// "http://192.168.evil.example", "http://localhost@evil.example" e
// "http://172.2…" (público). Aqui a URL é decomposta em
// esquema/autoridade/host/porta e o host precisa ser localhost ou
// IPv4 privado/loopback (10/8, 172.16/12, 192.168/16, 127/8).
// Código puro (sem Arduino) para teste nativo Unity.
#pragma once

#include <cstdint>
#include <cstring>
#include <string>

namespace regua {

// IPv4 dotted-quad estrito: 4 octetos decimais 0–255, sem zero à
// esquerda (ambiguidade octal), sem sinal, sem espaço.
inline bool ParseIpv4(const std::string& host, uint8_t octets[4]) {
  size_t start = 0;
  for (int i = 0; i < 4; ++i) {
    const size_t dot = (i < 3) ? host.find('.', start) : std::string::npos;
    if (i < 3 && dot == std::string::npos) return false;
    const std::string part =
        host.substr(start, (i < 3 ? dot : host.size()) - start);
    if (part.empty() || part.size() > 3) return false;
    if (part.size() > 1 && part[0] == '0') return false;
    int value = 0;
    for (char c : part) {
      if (c < '0' || c > '9') return false;
      value = value * 10 + (c - '0');
    }
    if (value > 255) return false;
    octets[i] = static_cast<uint8_t>(value);
    start = dot + 1;
  }
  return true;
}

// Host local: "localhost", nome mDNS "*.local" (rede de casa) ou
// IPv4 privado/loopback. Qualquer outro nome é recusado - sem DNS,
// sem resolução, sem surpresa.
inline bool IsLocalHost(const std::string& host) {
  if (host.empty() || host.size() > 253) return false;
  for (char c : host) {
    const bool ok = (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') ||
                    c == '-' || c == '.';
    if (!ok) return false;  // maiúscula, '_', '@', ':', espaço etc.
  }
  if (host == "localhost") return true;
  const std::string suffix = ".local";
  if (host.size() > suffix.size() &&
      host.compare(host.size() - suffix.size(), suffix.size(), suffix) == 0 &&
      host.find("..") == std::string::npos && host[0] != '.' &&
      host[0] != '-') {
    return true;
  }
  uint8_t o[4];
  if (!ParseIpv4(host, o)) return false;
  if (o[0] == 10) return true;                        // 10.0.0.0/8
  if (o[0] == 127) return true;                       // loopback
  if (o[0] == 192 && o[1] == 168) return true;        // 192.168.0.0/16
  if (o[0] == 172 && o[1] >= 16 && o[1] <= 31) return true;  // 172.16.0.0/12
  return false;
}

// URL http local completa: esquema exato "http://", sem userinfo
// ('@' na autoridade), host local, porta opcional 1–65535, caminho
// opcional sem espaço/controle/barra invertida. https não é aceito
// aqui de propósito: o cliente do firmware é HTTP puro na LAN; quem
// precisa de TLS termina na automação local (ver docs/alerta-local.md).
inline bool IsLocalUrl(const char* url) {
  if (url == nullptr) return false;
  const std::string u(url);
  const std::string scheme = "http://";
  if (u.compare(0, scheme.size(), scheme) != 0) return false;
  const std::string rest = u.substr(scheme.size());
  if (rest.empty()) return false;
  for (char c : rest) {
    if (c <= ' ' || c == '\\' || c == '"' || c == '<' || c == '>') return false;
  }
  const size_t path_pos = rest.find_first_of("/?#");
  const std::string authority = rest.substr(0, path_pos);
  if (authority.empty() || authority.find('@') != std::string::npos) {
    return false;  // userinfo é o truque localhost@evil - recusado
  }
  std::string host = authority;
  const size_t colon = authority.find(':');
  if (colon != std::string::npos) {
    host = authority.substr(0, colon);
    const std::string port = authority.substr(colon + 1);
    if (port.empty() || port.size() > 5) return false;
    int value = 0;
    for (char c : port) {
      if (c < '0' || c > '9') return false;
      value = value * 10 + (c - '0');
    }
    if (value < 1 || value > 65535) return false;
  }
  return IsLocalHost(host);
}

}  // namespace regua
