# Alerta local assinado: Régua de Chuva

O aparelho não fala com a internet por padrão e não guarda credencial
de serviço de terceiros. Dois canais opcionais, definidos pelo dono
em `secrets.h`:

## Webhook local

- Destino só em endereço privado ou loopback, validado por parsing
  real da URL (host disfarçado é recusado).
- Corpo JSON com escape: evento, ponto, nivel_cm e chuva_mm.
- Cabeçalhos `X-Regua-Timestamp`, `X-Regua-Nonce` e
  `X-Regua-Signature: sha256=<HMAC de "timestamp.nonce.corpo">`.
- O receptor rejeita timestamp fora de 5 min e nonce repetido
  (anti-replay). O nonce persiste em NVS entre reinícios.

## MQTT opcional

- Sempre TLS na porta 8883, com a CA do broker colada pelo dono;
  não existe modo sem validação de certificado.
- Publica em `regua-de-chuva/nivel` o mesmo JSON do webhook, QoS 0,
  sem retain: telemetria é estado, não comando.
- Sem host ou sem CA definidos, nada é enviado.

## Interface LAN

`GET /status` responde o JSON atual para quem está na rede de casa.
`POST /silenciar` exige o token do dono (Basic, comparação em tempo
constante) e silencia o buzzer por 30 min. Sem token definido, a
rota fecha (fail-closed).
