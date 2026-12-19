# Auditoria especializada: AUD-01 a AUD-09 (baseline A98-A106)

Nascimento em 19/12/2026. Vereditos sobre o conteúdo do primeiro
commit; push novo invalida o veredito afetado e exige re-QA. Auditor
que reprova corrige na mesma passada e re-verifica até PASSA.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design e personalidade | PASSA | régua de obra amarela graduada sobre azul rio, elemento central é o poste físico; folha de contato comparativa com os projetos IoT recentes do programa olhada: vizinho mais parecido é o medidor de nível anterior, diferenciado por poste graduado vertical, limiares de rua e paleta própria sem reaproveitar layout |
| AUD-02 Layout visual | PASSA | screenshots desktop, tablet e mobile olhados com rubrica: zero sobreposição, zero corte, zero overflow; rótulo de limiar ganhou halo branco após a primeira leitura |
| AUD-03 UX e navegação | PASSA | tarefa principal executada nos 3 viewports: trocar cenário, ajustar limiar, calibrar, baixar relatório |
| AUD-04 Acessibilidade e performance visual | PASSA | axe 0 critical/serious, contraste medido item a item, foco visível, bundle dentro do budget |
| AUD-05 Front-end | PASSA | TS com textContent apenas, console zero com interação, UI abaixo de 500 linhas |
| AUD-06 Back-end | PASSA | sem servidor próprio; interface LAN com token, parsing anti-SSRF e webhook HMAC testados em Unity |
| AUD-07 Full-stack | PASSA | contrato TS e C++ espelhado com mesmos limiares; simulador prova o comportamento do firmware |
| AUD-08 Arsenal e referências | PASSA | docs/ARSENAL-2026-12-19.md com referência, decisão e evidência |
| AUD-09 Cético independente | PASSA | tentativa de desprovar: limiar inclusivo, histerese só na descida, sem-leitura imediato, CSV injection e URL disfarçada atacados em teste; nenhum achado aberto |

Estados de UI provados: carregando, seguro, atenção, perigo, sem
leitura, erro de calibração e sucesso de calibração.

## Onda G6 2026-12-19 — classes novas (wf-codeql-linguagens, gh-workflows-ativos)

- Causa/correcao: wf-codeql-linguagens: matriz CodeQL com c-cpp, javascript-typescript, python (security-extended, build-mode none, category por linguagem).
- Verificacao: diff conferido arquivo a arquivo, scripts alterados executados localmente quando aplicavel e CI no HEAD deste commit acompanhado ate concluir; alertas CodeQL nao-Scorecard abertos conferidos apos o run.
- AUD-01..09: PASSA na ultima ocorrencia registrada (auditoria de 2026-12-19), sem regressao introduzida por esta correcao.
