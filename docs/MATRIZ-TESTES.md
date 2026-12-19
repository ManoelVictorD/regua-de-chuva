# Matriz de testes: Régua de Chuva (baseline A65)

Camadas com evidência executável ou N/A por **superfície inexistente**
com motivo. Menção não conta: cada linha nomeia a ferramenta e o
comando. Nascimento em 19/12/2026.

| Camada | Ferramenta e comando | Estado |
|---|---|---|
| Unidade TS | Vitest: `npm --prefix simulator test` | PASSA |
| Cobertura com threshold | Vitest v8, thresholds 99/99/100/95 no CI | PASSA |
| Unidade C++ | Unity nativo: `pio test -e native` | PASSA |
| Build embarcado | `pio run -e esp32dev` no CI e local | PASSA |
| Mutação dirigida | `node scripts/mutation-check.mjs`, break 100 | PASSA |
| Fuzz | 10 mil séries hostis determinísticas no Vitest | PASSA |
| Property-based | invariantes do fuzz (faixa, debounce, classificação) | PASSA |
| Contrato TS x C++ | mesmos limiares e regras nos dois núcleos, testes espelhados | PASSA |
| Integração web | build Vite + preview + console-check com interação | PASSA |
| E2E navegador | Playwright nos checks de console, qualidade e visual | PASSA |
| Axe acessibilidade | axe-core nos 3 viewports, 0 critical/serious | PASSA |
| Regressão visual | baselines versionadas 1440x900, 768x1024, 390x844 | PASSA |
| Console zero (A39) | console-check escuta console e pageerror | PASSA |
| Performance | perf-budget com ratchet medido + lighthouserc | PASSA |
| Frescor de dados | scripts/frescor-dados.py e frescor-firmware.py | PASSA |
| Lint e tipos | ESLint com innerHTML proibido, tsc --noEmit | PASSA |
| SAST | Semgrep e CodeQL security-extended no CI | PASSA |
| SCA e SBOM | npm audit, Trivy, Socket, SBOM CycloneDX | PASSA |
| Segredos | Gitleaks com trava A51 e secret scanning | PASSA |
| DAST | ZAP baseline contra o Pages | PASSA |
| Workflows | zizmor, actions por SHA e actions.lock | PASSA |
| Teclado | scripts/teclado-check.py e foco visível | PASSA |
| Adversarial de entrada | parse estrito, CSV injection, JSON hostil, URL disfarçada | PASSA |
| HIL e bancada | N/A sem hardware no ambiente; bancada manual descrita em docs/ligacao.md, lógica provada em Unity | N/A superfície |
| Carga e estresse | N/A sem servidor; aparelho lê a cada 30 s | N/A superfície |
| Banco e migração | N/A sem banco de dados | N/A superfície |
| IA e prompt injection | N/A sem IA própria | N/A superfície |
| Mobile e desktop empacotado | N/A sem app; responsivo web provado | N/A superfície |
| Snapshot local | sincronizado com o HEAD remoto no fechamento | PASSA |

Ratchet: cobertura linhas 100, funções 100, branches 95,91 medidos
no nascimento; threshold travado em 99/100/95. Bundle JS+CSS medido
21.144 bytes, budget 24.383. Meta seguinte: branches acima de 97 sem
baixar nenhum threshold já alcançado.
