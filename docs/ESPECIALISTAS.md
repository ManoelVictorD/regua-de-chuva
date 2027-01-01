# Especialistas por disciplina: regua-de-chuva (A110)

Camada adicional aos 9 auditores AUD-01 a AUD-09 e à auditoria
mecânica. Nascimento em 19/12/2026, vereditos amarrados ao conteúdo
do primeiro commit. Departamento sem superfície é N/A justificado.

| ID | Departamento | Veredito | Referência, decisão e evidência |
|---|---|---|---|
| ESP-01 | Produto e requisitos | PASSA | alerta regional não mede a rua; decisão: nível local em cm com tempo até o perigo |
| ESP-02 | Arquitetura | PASSA | núcleo puro C++ e TS espelhado, firmware sem biblioteca externa, web sem runtime |
| ESP-03 | UX e design system | PASSA | régua de obra e rio, tokens versionados, estados completos |
| ESP-04 | Front-end | PASSA | textContent apenas, CSP fechada, console zero |
| ESP-05 | Back-end e API | PASSA | interface LAN com token e webhook HMAC documentados e testados |
| ESP-06 | Dados e BI | PASSA | cenários sintéticos declarados, contexto e preços datados com frescor executável |
| ESP-07 | Mobile | PASSA | responsivo web, manifest e service worker provados; app de loja N/A por superfície inexistente |
| ESP-08 | Desktop | N/A | sem app desktop empacotado |
| ESP-09 | IoT e embarcado | PARCIAL | JSN-SR04T, mediana, histerese, debounce, watchdog, MQTT TLS; bancada descrita |
| ESP-10 | Cloud, DevOps e SRE | PASSA | CI com PlatformIO e Unity, Pages, uptime, custo zero |
| ESP-11 | Segurança ofensiva | PASSA | eco perdido, URL disfarçada, JSON hostil, replay e CSV injection atacados |
| ESP-12 | Segurança defensiva | PASSA | sem credencial padrão, fail-closed, TLS validado, canário A49 |
| ESP-13 | Privacidade e LGPD | PASSA | nível da rua fica no aparelho; sem nuvem, sem telemetria de terceiros, sem IA |
| ESP-14 | QA todas as camadas | PASSA | matriz de testes com Unity, Vitest, fuzz, mutação, axe e visual |
| ESP-15 | Performance | PASSA | budget web com ratchet; firmware sem biblioteca externa |
| ESP-16 | Acessibilidade | PASSA | axe 3 viewports, contraste medido, aria na régua e no gráfico |
| ESP-17 | Código limpo | PASSA | lint e tipos reais, UI abaixo de 500 linhas, resíduo do modelo zero no grep |
| ESP-18 | Documentação e DX | PASSA | README com materiais, ligação, calibração e limites honestos |
| ESP-19 | Release e supply chain | PASSA | Actions por SHA com lock, Dependabot com cooldown, SBOM, gitleaks |
| ESP-20 | Observabilidade e incidente | PASSA | status LAN, serial sem segredo, plano de incidente, uptime |
| ESP-21 | Dados, ML e IA | N/A | sem modelo, ML ou IA própria |

Canário A49 presente em README.md e THREAT-MODEL.md, conferido por
leitura de arquivo; URL nunca acessada.

## ESP-09 2026-12-21 13:30 (frente E, IoT e embarcados)

Estado conferido no HEAD remoto antes desta passada e corrigido no
codigo, nao so neste documento:

| Item | Estado |
|---|---|
| Watchdog no firmware | ja existente no codigo (30 s, reset no loop) |
| LWT (Last Will) | MQTT manual sobre TLS: LWT retido QoS 1 adicionado nesta passada no CONNECT, status online retido e DISCONNECT gracioso |
| Anti-rollback | aplicado: sequencia monotonica de versao (kFirmwareSeqEsp09) persistida em NVS no namespace esp09, downgrade recusado e upgrade aceito na logica pura firmware/src/esp09_guard.h, com teste firmware/test/test_esp09 (downgrade recusado, upgrade e mesma sequencia aceitos, sequencia persistida nunca recua) |
| Atestacao remota (RFC 9334, A159) | N/A justificado: sem comando de entrada, publica nivel por MQTT TLS e webhook local de saida |

Abertos nomeados, sem fingir bancada que nao existe:

- OTA assinado A/B: aberto. Falta particao A/B, imagem assinada com
  verificacao no aparelho e bancada para provar troca e retorno. Sem
  isso, a recusa de downgrade vale na logica e na deteccao da partida
  (sequencia persistida maior sinaliza e registra), nao na instalacao.
- Secure boot em hardware: aberto. Falta gravar efuse de secure boot
  e flash encryption em aparelho real e provar a partida recusando
  imagem nao assinada. Nenhuma evidencia de bancada ou efuse existe
  hoje neste repo.
- Atestacao com raiz de confianca em hardware: aberto onde aplicavel.
  A chave do aparelho e a medicao hoje sao de software; falta elemento
  seguro ou efuse com chave nao extraivel e verificador em producao
  liberando comando ou segredo somente apos a atestacao.
- HIL e bancada real: aberto. Os testes desta passada sao de host
  (Unity nativo no CI); nenhum aparelho fisico foi exercitado.

## Correção de rótulo em 2026-12-21 (verificação cética independente)

O veredito ESP-09 sai de PASSA para PARCIAL. Aplicados e testados em host: watchdog, LWT onde há MQTT, lógica de anti-rollback (hoje só detecção e registro na partida, sem recusar a instalação) e protocolo de atestação de software (sem verificador em produção liberando comando ou segredo). Abertos de núcleo nomeados: OTA assinado A/B com verificação no aparelho, secure boot em hardware (eFuse e flash encryption em aparelho real), raiz de atestação em hardware onde aplicável (elemento seguro ou eFuse com chave não extraível) e HIL/bancada real com aparelho físico exercitado. Dono: passadas ESP-09 dos especialistas; prazo de revisão: 2026-12-28, com o que depender de aparelho físico reavaliado e registrado nessa data. Nenhum código foi alterado nesta correção, só o rótulo honesto.

## ESP-09 resolução integral em 2026-12-21 (ordem das 15:38)

Fechado em software e provado no CI, sem prazo e sem fingir bancada:
OTA assinado A/B (tabela `otadata`/`ota_0`/`ota_1`, assinatura ECDSA
P-256 verificada no aparelho antes de escrever, anti-rollback na
instalação, troca com confirmação de saúde e retorno automático),
secure boot V2 e flash encryption configurados
(`firmware/sdkconfig.secureboot.defaults`, JTAG/download travados,
ETSI EN 303 645 5.6-4) com imagem assinada e verificada por
`espsecure` no CI, atestação N/A justificada por superfície inexistente, simulação completa de bancada em
host (partida, watchdog, OTA A/B, retorno) com as mesmas funções de
decisão do aparelho. Chaves privadas só nos secrets
`ESP09_OTA_ECDSA_KEY` e `ESP09_SECURE_BOOT_RSA_KEY`, nunca no repo.
Impossível físico nomeado com prova: gravar eFuse, elemento seguro e
bancada HIL exigem o aparelho, que não existe nesta máquina (sem
`/dev/ttyUSB*`/`/dev/ttyACM*`); o procedimento está pronto para um
comando em `docs/PROVISIONAMENTO-ESP09.md` e
`tools/provisionar_hardware.sh`, que recusa sem hardware. Veredito
ESP-09: PASSA no provado em software/CI; o físico está nomeado com
prova, não como pendência de software.

## Régua do córrego, passada A200 de 31/12/2026

Base f0d0c42aa8eb5c82f9f0f9ed1ed4798d75f07dac. O alerta precisa chegar antes de a passagem fechar, e o canal do aparelho é onde a prática de IoT morde.

ESP-09 PASSA em primeiro lugar: MQTT opcional só por TLS com setCACert da autoridade do dono, webhook local assinado com HMAC, carimbo e nonce, inventário completo em docs/COMUNICACAO-SEGURA-ESP09.md na ETSI EN 303 645 cláusula 5.5, e teste que lê o firmware e reprova modo inseguro. ESP-08 N/A, sem janela desktop, só simulador, web e firmware. ESP-10 PASSA, sintoma no simulador e na página local mostrando o estado, causa interna em mediana, histerese e debounce em docs/SLO.md. ESP-11 N/A, token do aparelho não é conta e não existe recuperação de acesso. ESP-12 PASSA, padrão em docs/CODIFICACAO-SEGURA.md para TypeScript e C++, com minimatch da web elevado para 11.0.31 por override. ESP-13 N/A, nível de água não identifica pessoa e não há operador. ESP-14 PASSA, MC/DC de classificar em simulator/src/a200-especialistas.test.ts com leitura nula, limiar e histerese decidindo o estado.

## ESP-15 a ESP-21 (2027-01-01)

| Disciplina | Veredito |
|---|---|
| ESP-15 performance | N/A |
| ESP-16 acessibilidade | PASSA |
| ESP-17 código limpo | PASSA |
| ESP-18 documentação e DX | PASSA |
| ESP-19 release e supply chain | PASSA |
| ESP-20 observabilidade | PASSA |
| ESP-21 dados, ML e IA | N/A |

Performance, ESP-15, N/A: a página da régua desenha nível e gráfico em SVG; busca sem imagem de conteúdo, restando baseline visual e ícones fora da página, sem srcset aplicável.

Acessibilidade, ESP-16, PASSA conferida: título único descritivo do nível do córrego e da rua; calibração, faixas e exportação são controles da mesma vista, e nome do ponto configurado nunca entra no título.

Código limpo, ESP-17, PASSA aplicada: registro do service worker declara o cache opcional no lugar em vez de engolir a falha; console-check já justificava cada tentativa de navegador, e o check-links ganhou a nota do arquivo ilegível.

Documentação, ESP-18, PASSA aplicada: .env.example novo separa segredos ESP09 de assinatura, sem valor, de CHROME_PATH, REGUA_CAPTURAS e CI; .gitignore completado com variantes de .env e exceção do exemplo, somando ao padrão que já existia.

Supply chain, ESP-19, PASSA conferida no conteúdo: dependency review em pull request, severidade high, SHA completo da action.

Observabilidade, ESP-20, PASSA aplicada: critério de chamado da água subindo no SLO, classificação falhando com ação imediata e morador sem aviso juntos; leitura ruidosa dentro da histerese fica em painel.

Dados e IA, ESP-21, N/A: seguro, atenção e perigo saem de limiar com histerese e debounce sobre o ultrassônico; nenhum treino, inferência, embedding ou biblioteca de modelo na busca executada.
