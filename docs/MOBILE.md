# Mobile e PWA: Régua de Chuva

Sem aplicativo de loja: superfície inexistente. O painel é responsivo
com breakpoint testado em 390x844, safe-area, manifest instalável e
service worker de shell. O aviso no celular chega pelo webhook ou
MQTT do dono, não por nuvem do projeto.

## Manifest rico (ESP-07, baseline A125, 20/12/2026)

Atalhos do app no manifest, apontando para rota ou âncora que existe
na página: Nível da água (./#medidor); Simulador de cheia (./#simulador); Montagem e calibração (./#montagem). Ícone de cada atalho é o ícone já servido do app.

Capturas no manifest: `screenshots/desktop.png` (1440x900, wide) e
`screenshots/celular.png` (390x844, narrow), copiadas da baseline
visual versionada (`web/tests/visual-baselines/desktop.png` e `web/tests/visual-baselines/mobile.png`) para o caminho servido
em `web/public/screenshots/`, com tamanho e tipo conferidos no PNG.

share_target: N/A justificado. O painel não recebe conteúdo compartilhado de outros apps e nenhum handler lê título, texto ou URL de compartilhamento. A leitura vem do sensor ou do cenário simulado na própria tela.
Criar a entrada sem destino real seria decorativo. Revisitar somente
se surgir uma entrada real por compartilhamento, com handler que leia
os parâmetros e trate o conteúdo recebido com validação.
