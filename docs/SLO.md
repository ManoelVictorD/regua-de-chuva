# SLO e recuperação: Régua de Chuva

- Painel estático: disponibilidade do GitHub Pages, vigiada por
  workflow de uptime horário.
- Aparelho: leitura a cada 30 s; sem leitura é estado visível, não
  falha silenciosa. Watchdog reinicia em congelamento.
- Recuperação: religar devolve o estado pela leitura atual; nonce do
  webhook persiste em NVS. Rollback em docs/ROLLBACK.md.

## Caixa-preta e caixa-branca em 31/12/2026

Referência: Google SRE Book, capítulo Monitoring Distributed
Systems. Sintoma caixa-preta deste produto: o simulador e a página local mostrarem seguro, atenção ou perigo. Sinal
caixa-branca correspondente: a mediana das amostras, a histerese, o debounce e o registro de falha do sensor. Chamado imediato só quando o
sintoma atinge quem usa ou quando a causa iminente está nomeada e
bem definida; detalhe interno sem sintoma vai para painel e
registro de investigação, sem chamado por cada variação interna.
Falha escondida por repetição automática conta como causa a
investigar no sinal interno, mesmo com a tela ainda respondendo.
