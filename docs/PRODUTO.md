# Produto: Régua de Chuva

## Persona e dor

Morador da parte baixa, perto de córrego ou rua que alaga, em cidade
sob alerta de chuva intensa. O alerta regional não diz o nível na rua
dele. Ele precisa de minutos de antecedência para tirar o carro,
subir os móveis e sair pela parte alta.

## Métrica de sucesso

Tempo entre o cruzamento do limiar de atenção e o de perigo no ponto
monitorado, com o aviso chegando por LED, buzzer e rede local. Falha
de sensor aparece como sem leitura, nunca como silêncio.

## Critérios de aceite

- Nível em cm conferido contra régua física na calibração.
- Histerese e debounce provados em teste (alarme não pisca).
- Simulador reproduz 5 cenários de cheia sem hardware.
- Nenhuma credencial padrão; rede só com segredo do dono.
- Custo de materiais publicado com data e validade (frescor).

## Fora de escopo

Previsão de chuva, vazão, alerta oficial e aplicativo de celular.
Defesa Civil e Bombeiros continuam sendo a autoridade em emergência.
