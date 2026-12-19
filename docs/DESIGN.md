# Design: Régua de Chuva

Identidade de **régua de obra e rio**: poste amarelo graduado em
centímetros sobre água azul rio, fundo claro de água rasa. Nada de
paleta de outro projeto do programa e nada de modelo genérico: o
elemento central é a régua física que a pessoa pinta no poste.

## Tokens (web/src/styles.css)

| Token | Valor | Uso |
|---|---|---|
| --fundo | #e8f1f2 | fundo da página |
| --rio | #0f5e6b | primária, água, links de estado |
| --rio-escuro | #0a3f48 | texto e topo |
| --regua | #e8b10e | poste graduado e faixa do topo |
| --perigo | #b3261e | limiar e estado de perigo |
| --ok | #146c43 | confirmações |

Contraste medido no quality-check: texto principal 11,55:1, rio sobre
cartão 7,41:1, perigo sobre fundo 5,58:1, atenção 6,78:1. Cor nunca
é o único sinal: estado tem rótulo em texto e selo nomeado.

## Componentes e estados

- Régua graduada em SVG com centímetros, água, limiares tracejados e
  aria-label com nível e estado.
- Gráfico do cenário com limiares de atenção e perigo marcados.
- Estados: carregando (skeleton com aria-busy), seguro, atenção,
  perigo, sem leitura, erro de calibração com mensagem e recuperação,
  foco visível, hover, pressed nos cenários e reduced-motion.
- Responsivo provado em 1440x900, 768x1024 e 390x844 sem overflow,
  com screenshot olhado e baseline versionada.

## Decisões

- Um foco por tela: o nível atual em número grande ao lado da régua.
- Tipografia do sistema, números tabulares em fonte mono.
- Sem imagem externa e sem fonte externa: zero requisição fora.
