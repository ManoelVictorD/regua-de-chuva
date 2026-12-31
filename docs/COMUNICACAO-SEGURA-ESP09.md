# Comunicação segura do aparelho em regua-de-chuva

Registrado em 31/12/2026 sobre o HEAD base f0d0c42aa8eb5c82f9f0f9ed1ed4798d75f07dac.
Referência: ETSI EN 303 645 V2.1.0, cláusula 5.5, provisões
5.5-1 a 5.5-8.

## Inventário de canais

Telemetria MQTT opcional sempre por TLS na porta 8883 com WiFiClientSecure e setCACert da autoridade do dono, sem modo inseguro. Webhook local assinado com HMAC SHA-256, carimbo e nonce, sem enviar o segredo. Página local com autenticação básica por token do aparelho nas rotas que mudam estado. Algoritmo atualizável por firmware assinado e parâmetro crítico fora de texto claro nos canais de saída.

## Critério conferido

Função por interface de rede que muda estado só após autenticação
nessa interface. Mudança de configuração relevante para a
segurança só com credencial do dono. Parâmetro crítico de
segurança não viaja legível em canal de saída. Criptografia de boa
prática corrente, sem ataque viável conhecido nas técnicas atuais,
com caminho de atualização pelo firmware assinado já existente.
