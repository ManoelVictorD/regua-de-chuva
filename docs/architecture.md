# Arquitetura: Régua de Chuva

```
JSN-SR04T --pulso--> ESP32 (firmware/)
                       |- núcleo puro C++ (regua.cpp)
                       |- LED + buzzer + botão
                       |- web LAN: /status, /silenciar (token)
                       |- webhook local HMAC (endereço privado)
                       |- MQTT TLS opcional (CA do dono)
simulator/ núcleo TypeScript espelhado + cenários determinísticos
web/ painel Vite que importa o simulador, zero requisição externa
```

Decisões: núcleo puro duplicado em C++ e TypeScript com os mesmos
limiares e regras, para o simulador provar o comportamento do
aparelho sem hardware. Sem biblioteca externa no firmware: pulso
ultrassônico direto e pacote MQTT montado à mão sobre TLS reduzem a
superfície de dependências. Estado é calculado no aparelho; nuvem é
opcional e nunca decide o alarme.
