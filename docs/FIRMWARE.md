# Firmware: Régua de Chuva

- PlatformIO, framework Arduino, sem biblioteca externa.
- Watchdog de hardware de 30 s com panic; loop alimenta o watchdog.
- Relógio monotônico de 64 bits sobre millis de 32 bits.
- Configuração inválida volta ao padrão seguro; limiares e altura do
  sensor vêm de `secrets.h` do dono, fora do Git.
- OTA: desligado por padrão. Só deve ser ligado com imagem assinada
  e chave pública do dono provisionada, verificação de assinatura
  antes de gravar e rollback para a partição anterior em falha de
  boot. Sem isso, atualização é por cabo USB. N/A justificado para
  OTA automático neste nascimento: superfície de atualização remota
  inexistente de propósito, não por improbabilidade.
- Debug serial sem segredo: nível, estado e taxa apenas.
- Build provado: `pio run -e esp32dev`; testes: `pio test -e native`.
