# Runbook de operação: Régua de Chuva

Procedimento derivado do README, dos workflows em `.github/workflows/`
e de `docs/SLO.md` e `docs/ROLLBACK.md` deste repositório. Nada aqui
foi inventado: sem endpoint, contato ou etapa que o repositório não
tenha. O canário de segurança do repositório nunca é acessado nem
citado por endereço neste roteiro.

## Escopo

Alerta local de nível de água para córrego e rua que alaga: ESP32
com sensor ultrassônico impermeável mede em centímetros, classifica
seguro, atenção e perigo com histerese e debounce, acende LED, apita
no perigo e avisa na rede de casa. O simulador sem hardware é a demo
publicada; a interface web do aparelho fica só na rede de casa.

## Subida local

```bash
cd simulator && npm ci && npm test
cd web && npm ci && npm run build && npm run preview
cd firmware && pio test -e native && pio run -e esp32dev
```

Limiares do README: atenção em 30 cm e perigo em 60 cm, leitura a
cada 30 s, sem leitura entra na hora como estado visível.

## Publicação

Push na branch principal dispara `ci.yml`, `canary-trava.yml`,
`elevacao-esp.yml`, `frescor-dados.yml`, `frescor-firmware.yml`,
`scorecard.yml`, `secret-scan.yml`, `socket.yml`, `uptime.yml` e
`zap.yml`. O workflow `pages.yml` publica o simulador em
https://manoelvictord.github.io/regua-de-chuva/ e `release.yml`
cuida das releases. Firmware só vai para aparelho com o teste native
verde.

## Saúde e verificação

O `docs/SLO.md` pede painel estático vigiado por uptime horário e
aparelho lendo a cada 30 s, com sem leitura como estado visível e
watchdog reiniciando em congelamento. Confira `uptime.yml`, o
simulador abrindo com console limpo e, no aparelho, o nível contra a
régua física.

## Incidente

- Água subindo sem alerta: separe as camadas, sensor, decisão
  local, LED e buzzer, rede de casa e webhook. Buzzer calado com
  água subindo é falha do aparelho, não da rede.
- Silenciar sem token ou webhook sem assinatura HMAC válida: trate
  como incidente de segurança e prove a recusa por teste.
- Registre o observado, o commit em produção e o horário antes de
  corrigir. Correção entra pelo fluxo normal, com CI verde, nunca por
  edição direta no artefato publicado.
- Vulnerabilidade ou segredo exposto nunca vai para issue pública:
  siga o canal privado de `SECURITY.md`.
- Roteiro geral em `docs/INCIDENT-RESPONSE.md`.

## Rollback

- Identifique a última release ou commit bom no GitHub.
- Painel: reverta o commit e o Pages republica pelo workflow.
- Firmware: grave por USB a imagem da release boa; a configuração
  em `secrets.h` não muda entre versões.
- Confira o nível contra a régua física depois de qualquer volta.
- Registre causa e correção no `CHANGELOG.md` antes de nova release.
- Exercite este roteiro a cada release maior, como pede
  `docs/ROLLBACK.md`.

## Contatos e papéis

- Mantenedor: conta `ManoelVictorD` no GitHub, dona do repositório.
- Dúvida de uso e bug: templates de issue do repositório, sem dado
  pessoal nem segredo, conforme `SUPPORT.md`.
- Segurança: somente o relato privado descrito em `SECURITY.md`.
- Não há plantão, telefone nem e-mail de suporte publicados neste
  repositório; não prometa prazo fora de `SUPPORT.md` e `docs/SLO.md`.
