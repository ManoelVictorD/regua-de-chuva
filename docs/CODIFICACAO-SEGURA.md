# Padrão de codificação segura de regua-de-chuva

Versão 1, registrada em 31/12/2026 sobre o HEAD base f0d0c42aa8eb5c82f9f0f9ed1ed4798d75f07dac.
Produto: ESP32 que mede nível de água em córrego e rua que alaga. Linguagens próprias: TypeScript do simulador e da web, C++ do firmware.
Referência: NIST SP 800-218, prática PW.5, tarefa PW.5.1.

## Regras por linguagem e ambiente

1. Entrada externa é validada na borda, com tipo, faixa e tamanho
   conferidos antes de qualquer cálculo ou gravação neste produto.
2. Saída para tela, arquivo ou resposta usa codificação do contexto
   e nunca monta marcação com texto de quem usa sem escape.
3. Função insegura conhecida da linguagem fica fora: sem avaliação
   dinâmica de código, sem comando de sistema montado com entrada e
   sem comparação de segredo que vaze por prefixo onde há segredo.
4. Erro devolve mensagem nomeada e curta para quem usa, sem caminho
   interno, sem pilha e sem dado de outra pessoa ou de outro tenant.
5. Registro e rastreio guardam evento e resultado, nunca senha,
   token, credencial ou dado pessoal desnecessário ao diagnóstico.
6. Vulnerabilidade comum da linguagem é conferida na revisão do
   próprio código e nas varreduras já ligadas no CI deste repositório.

## Cobrança automática no repositório

Analisador e formatador configurados: web/eslint.config.js e scripts/format-check.mjs na raiz. A entrega
reprova quando o analisador ou a conferência de formato apontam
violação, e o teste simulator/src/a200-especialistas.test.ts confere a presença deste padrão e da
configuração. Revisão de quem escreveu complementa a ferramenta e
não a substitui. A telemetria MQTT usa TLS com certificado da autoridade do dono e o webhook local é assinado com HMAC.
