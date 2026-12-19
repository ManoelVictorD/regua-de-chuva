# Resposta a incidente: Régua de Chuva

1. **Segredo vazou** (secrets.h commitado, token exposto): troque o
   token e as senhas no aparelho e no broker, revogue o antigo e só
   então limpe o histórico. Segredo trocado vale mais que histórico
   limpo.
2. **Aviso falso em perigo**: confira sensor sujo, poste torto e
   calibração contra a régua física; registre o nível real e o lido.
3. **Sem leitura em plena chuva**: trate como perigo até provar o
   contrário; confira alimentação e cabo; ligue 199 ou 193 se a água
   estiver subindo.
4. **Aparelho comprometido na LAN**: desligue da rede, regrave o
   firmware por USB a partir de release conhecida e troque segredos.
5. **Painel fora do ar**: o aparelho continua avisando localmente;
   verifique o workflow de Pages e o uptime.

Exercício: o cenário sensor falhando do simulador e o teste de
bancada de desconectar o sensor exercitam a resposta sem emergência
real.
