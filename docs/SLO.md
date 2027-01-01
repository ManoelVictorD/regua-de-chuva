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

## Quando chamar uma pessoa (ESP-20, 2027-01-01)

Água subindo não combina com alerta frouxo nem com silêncio. Chama-se
uma pessoa quando a régua deixa de classificar o nível ou classifica
perigo como seguro, quando há o que fazer de imediato (limpar o sensor,
reverter firmware, conferir a calibração no córrego) e quando o dano
é visível na rua, com morador sem aviso antes de alagar. Leitura
ruidosa dentro da histerese, captura visual e bateria programada vão
para registro e painel, sem acordar a rua inteira.
