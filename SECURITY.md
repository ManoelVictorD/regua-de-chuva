# Segurança - Régua de Chuva

## Reportar vulnerabilidade

Use o **Private Vulnerability Reporting** deste repositório no GitHub
(aba Security → Report a vulnerability). Não abra issue pública com
detalhe explorável. Resposta em até 7 dias; correção publicada com
crédito a quem reportou, se quiser.

## Superfície e compromissos

- Firmware ESP32: nenhuma credencial padrão; Wi-Fi/web/OTA/webhook só
  existem com segredo definido pelo dono em `secrets.h` (fora do git).
- Webhook só para endereço local, assinado HMAC-SHA256 com nonce
  persistido anti-replay; sem segredo, nada sai.
- Interface web do aparelho só na rede de casa, escrita com token.
- Site do simulador: estático, CSP restritiva, zero requisição
  externa, nenhum dado do visitante coletado.
- Dependências auditadas no CI (npm audit, Trivy, Socket, Gitleaks,
  TruffleHog, Semgrep, ZAP, Scorecard); Actions fixadas por SHA.
