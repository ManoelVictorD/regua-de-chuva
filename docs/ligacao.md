# Ligação e instalação: Régua de Chuva

## Esquema

| Peça | Pino ESP32 | Observação |
|---|---|---|
| JSN-SR04T TRIG | GPIO 5 | pulso de 10 microssegundos |
| JSN-SR04T ECHO | GPIO 18 | divisor de tensão se o módulo for 5 V |
| LED seguro | GPIO 25 | resistor de 220 ohm |
| LED atenção | GPIO 26 | resistor de 220 ohm |
| LED perigo | GPIO 27 | resistor de 220 ohm |
| Buzzer | GPIO 14 | transistor se a corrente passar de 20 mA |
| Botão silenciar | GPIO 0 | pull-up interno, silencia 30 min |

## Instalação

1. Sensor sobre o leito, apontando para baixo, acima do nível de
   perigo e fora do caminho da enxurrada e de galhos.
2. Poste com régua física pintada: atenção e perigo nas alturas do
   seu ponto, conferidas com quem já viu a rua alagar.
3. Caixa estanque e fonte fora da área alagável, com proteção contra
   surto e cabo com curva de gotejamento.
4. Altura do sensor medida com trena e gravada em `secrets.h`.
5. Calibração em dois níveis contra a régua física (simulador
   calcula inclinação e erro máximo).
6. Teste de LED, buzzer, botão e sem-leitura (desconecte o sensor e
   confirme o aviso) antes da estação de chuva.

## Bancada (HIL)

Sem hardware no ambiente de construção, o teste de bancada é manual e
descrito: balde com água subindo em degraus de 10 cm, leitura
conferida na régua física, transição de estados e buzzer registrados.
A lógica que decide está coberta por Unity nativo e Vitest; o que a
bancada prova é fiação, eco real e alimentação.
