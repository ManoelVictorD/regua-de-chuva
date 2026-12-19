# Modelo de ameaças: Régua de Chuva

Aparelho ESP32 na rede de casa medindo nível de água, painel estático
no GitHub Pages e simulador no navegador. Sem conta, sem nuvem
obrigatória, sem credencial padrão e sem dado pessoal coletado.

## Ativos e fronteiras

- O aviso certo na hora certa (integridade do nível e do estado).
- O token do dono e os segredos em `secrets.h` (fora do Git).
- A rede de casa: o aparelho não pode virar ponte para dentro dela.
- A decisão de quem lê: aviso falso em perigo custa caro nos dois
  sentidos (sair à toa ou ficar e alagar).

## Ameaças e controles

| Ameaça | Controle | Evidência |
|---|---|---|
| Eco perdido, ruído ou sensor travado virando nível inventado | mediana de 5, faixa válida, sem-leitura imediato | Unity + Vitest + fuzz |
| Marola no limiar piscando o alarme até ninguém ligar | histerese de 5 cm e debounce de 3 amostras | testes de classificação |
| Vizinho na LAN silenciando o alarme | token do dono, tempo constante, fail-closed sem token | teste Unity de token |
| Webhook apontado para fora (SSRF) | parsing de URL, só host privado ou loopback | teste Unity de URL local |
| Replay de alerta antigo | HMAC com timestamp e nonce persistido em NVS | docs/alerta-local.md |
| MQTT em claro ou broker falso | só TLS 8883 com CA do dono, sem modo insecure | firmware + teste de pacote |
| Nome do ponto com aspas quebrando JSON | escape real, buffer pequeno recusa | teste Unity de webhook |
| CSV com fórmula executando na planilha | prefixo de apóstrofo em célula perigosa | teste do simulador |
| XSS pelo nome do ponto no painel | textContent apenas, CSP connect-src none | lint A88 + console zero |
| Configuração absurda travando o aparelho | validação com volta ao padrão seguro | teste de configuração |
| Congelamento do firmware em plena cheia | watchdog de hardware com panic | main.cpp |
| Segredo vazando no repositório | secrets.h fora do Git, gitleaks no CI | workflow de CI |
| Atualização remota adulterada | OTA desligado por padrão; só com assinatura verificada e chave do dono (docs/FIRMWARE.md) | revisão de código |
| Adulteração física do sensor ou do poste | régua física pintada como conferência visual, calibração periódica | docs/ligacao.md |

## Catálogos (A57–A64)

- A57 cobertura por catálogo: esta matriz é a linha do projeto no
  catálogo de ameaças; classe nova entra aqui na mesma passada.
- A58 ASVS por risco: painel estático sem autenticação (nível 1);
  interface LAN com token tratada como superfície autenticada.
- A59 LLM/agente: sem IA própria, sem agente e sem MCP neste repo;
  N/A por superfície inexistente.
- A60 KEV e inventário: SBOM no CI, Dependabot com cooldown e
  varredura diária do programa cruzam KEV com o inventário.
- A61 SLSA e proveniência: release com SBOM e atestação pelo
  workflow de release; firmware compilado no CI a partir do fonte.
- A62 superfícies: IoT com trilha própria (MQTT TLS, OTA assinado,
  debug fechado, credencial única do dono); mobile e desktop N/A.
- A63 humano: instalação e calibração são do dono; nenhum acesso de
  terceiro é necessário para operar.
- A64 detecção e resposta exercitada: plano em
  `docs/INCIDENT-RESPONSE.md`, com exercício de sensor falhando no
  simulador e no teste de bancada descrito na matriz.

## Canário de detecção (A49)

URL de canário plantada para detectar acesso indevido a este arquivo;
nunca deve ser acessada por pessoa ou ferramenta do projeto:
https://diqoneroweh2aeym0ti4443ry.canarytokens.com/images/traffic/diqoneroweh2aeym0ti4443ry/index.html

Cobertura absoluta não é declarada: lacuna conhecida vira item na
matriz de testes com dono e prazo, nunca silêncio.
