# SLO e recuperação: Régua de Chuva

- Painel estático: disponibilidade do GitHub Pages, vigiada por
  workflow de uptime horário.
- Aparelho: leitura a cada 30 s; sem leitura é estado visível, não
  falha silenciosa. Watchdog reinicia em congelamento.
- Recuperação: religar devolve o estado pela leitura atual; nonce do
  webhook persiste em NVS. Rollback em docs/ROLLBACK.md.
