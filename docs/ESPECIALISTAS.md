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
| ESP-09 | IoT e embarcado | PASSA | JSN-SR04T, mediana, histerese, debounce, watchdog, MQTT TLS; bancada descrita |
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
