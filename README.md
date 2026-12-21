**Español** · [English](README.en.md)

# No caigas

**Dos números dicen ser tu nieto. Uno miente.**

Un videojuego web, gratuito y sin registro, que enseña a personas mayores a reconocer estafas por mensaje **practicando** en lugar de leyendo consejos. Hecho para el Hackathon AWS desde Cero (Código Facilito × AWS), Reto 4: Videojuegos.

[**Jugar**](https://nicob201.github.io/no-caigas/) · [Versión con IA, hasta junio de 2027](https://main.d3kq16olu307xn.amplifyapp.com/) · [Arquitectura](docs/architecture.md) · [Diseño técnico](docs/technical-design.md) · [Medición del modelo](docs/model-evaluation.md)

El primer link es la versión permanente, que no depende de AWS: no tiene la pregunta libre ni la estadística, y la voz son audios generados antes con Amazon Polly. La versión con IA es la que se entregó en el hackathon y la que describe este documento. Funciona mientras exista la cuenta de AWS del proyecto, como máximo hasta junio de 2027.

![Cuatro pantallas del juego en un celular: inicio, chat con los dos números, decisión y final](docs/img/portada.jpg)

## Contenido

1. [Qué es No caigas](#qué-es-no-caigas)
2. [Estado del proyecto](#estado-del-proyecto)
3. [El problema](#el-problema)
4. [Cómo se juega](#cómo-se-juega)
5. [Casos de uso](#casos-de-uso)
6. [Arquitectura en AWS](#arquitectura-en-aws)
7. [Decisiones de diseño](#decisiones-de-diseño)
8. [Seguridad y privacidad](#seguridad-y-privacidad)
9. [Accesibilidad](#accesibilidad)
10. [Resultados medidos](#resultados-medidos)
11. [Costos, límites y la cuenta de AWS](#costos-límites-y-la-cuenta-de-aws)
12. [Comparación con otras opciones](#comparación-con-otras-opciones)
13. [Cómo correrlo y probarlo](#cómo-correrlo-y-probarlo)
14. [Estructura del repositorio](#estructura-del-repositorio)
15. [Cómo lo construimos](#cómo-lo-construimos)
16. [Pendientes y próximos pasos](#pendientes-y-próximos-pasos)
17. [Equipo](#equipo)
18. [Créditos y licencia](#créditos-y-licencia)

## Qué es No caigas

A tu nieto le robaron el celular. Te escriben dos números que no conocés y **los dos dicen ser él**. Uno es Tomás, tu nieto de verdad. El otro es un estafador. Los dos necesitan ayuda y los dos te hacen dudar.

Para decidir a quién ayudar y a quién bloquear:

- **Elegís 3 preguntas de 6.** Cada pregunta les llega a *los dos* números, así que podés comparar las respuestas.
- **Escribís una pregunta propia por nivel.** La responde una inteligencia artificial, con la voz de cada uno. Ahí está lo que hace que cada partida sea distinta.
- **Decidís** si ayudás o bloqueás a cada número, y el juego te cuenta quién era quién y qué pista lo delataba.

Son **3 niveles**, cada uno con una señal de alerta distinta, y **4 finales posibles**. No hay puntos ni cronómetro: nadie te apura, y justamente de eso se trata. Al terminar, el juego deja cuatro consejos para recordar.

Todos los personajes y las situaciones son ficticios.

### Lo que lo hace distinto

- **La IA se usa en un solo momento**, la pregunta libre. Las reglas, los niveles y todo lo demás corren en el navegador. Cada partida cuesta muy poco y el juego **sigue funcionando si la IA falla**: en ese caso se muestran respuestas preparadas.
- **Cada respuesta de la IA pasa por varias capas de control** antes de que la lea el jugador (lista de palabras, revisión por un segundo modelo y Amazon Bedrock Guardrails). Está explicado en [Arquitectura](#arquitectura-en-aws).
- **Pensado para quien lo va a usar**: letra grande, contraste alto, botones grandes, se juega solo con el teclado, funciona con zoom del 200% y respeta la preferencia de menos movimiento. No hay que registrarse ni instalar nada.
- **Los niveles son datos.** La historia, las preguntas y los finales de cada nivel están en un archivo, separados de las reglas del juego.

## Estado del proyecto

Última actualización: 14 de diciembre de 2026. El proyecto se está construyendo durante el hackathon: lo que todavía no está hecho figura como pendiente y no se da por terminado.

| Parte | Estado | Detalle |
|---|---|---|
| Juego completo: 3 niveles, 4 finales, resumen | Hecho | Celular y computadora. Recorrido completo probado con Playwright |
| Pregunta libre respondida por IA | Hecho | Medida en staging (ver [resultados](#resultados-medidos)). Comprobada en producción (14 de diciembre) |
| Controles de la IA (palabras, revisor, guardrail, respuestas de respaldo) | Hecho | |
| Estadística anónima "cuánta gente cayó" | Hecho | Comprobada en staging (issues #16 y #53) |
| Escuchar los mensajes en voz alta (Amazon Polly) | Hecho | Voz `Miguel`, la misma para los dos números. Probado en staging, en un iPhone y en computadora (issue #17) |
| Valorar la naturalidad de las respuestas (9 de 10) | Hecho | Nico y Paula valoraron 44 respuestas: cada una halló 40 naturales (91%), pero solo 36 (82%) fueron naturales para las dos. Cumple el criterio contado por persona (ver [resultados](#naturalidad-de-las-respuestas)) |
| Medir 30 preguntas libres o más en staging y el costo real de 1.000 partidas | Pendiente | Hoy el costo es una estimación de diseño, no una medición |
| Probar el juego con personas mayores | Pendiente | |
| Video de la demo (4:30 como máximo) | Hecho | Se entrega con el formulario del hackathon (issue #21) |

## El problema

Las estafas por mensaje funcionan porque llegan en un momento de apuro y se hacen pasar por alguien de confianza. Una de las variantes más conocidas en Argentina es la del familiar que "cambió de teléfono": [La Nación la describió en diciembre de 2023](https://www.lanacion.com.ar/tecnologia/papa-cambie-de-telefono-una-nueva-estafa-de-whatsapp-a-la-que-estar-atentos-nid01122023/) como un mensaje que simula venir de un hijo o una hija que escribe desde un número provisorio porque se le rompió el teléfono, enviado a mucha gente a la vez. Los consejos que da la nota son los de siempre: no transferir sin confirmar, llamar para comprobar la voz y no compartir los códigos de verificación.

Las cifras que pudimos abrir y comprobar en su fuente:

| Dato | Fuente | Lo que dice y lo que no dice |
|---|---|---|
| **Argentina:** 34.468 reportes por delitos informáticos en 2024, un 21,1% más que en 2023 (28.456). De ellos, 21.729 (63%) fueron fraudes en línea | [Unidad Fiscal Especializada en Ciberdelincuencia (UFECI), Ministerio Público Fiscal, junio de 2025](https://www.fiscales.gob.ar/ciberdelincuencia/la-unidad-fiscal-especializada-en-ciberdelincuencia-informa-que-en-2024-se-registro-un-aumento-interanual-del-211-en-la-cantidad-de-reportes-de-delitos-informaticos/). Explicación en [Chequeado](https://chequeado.com/el-explicador/las-denuncias-de-estafas-virtuales-aumentaron-un-21-en-2024-cuales-son-los-tipos-de-fraude-mas-comunes/) | Crecen los reportes que llegan a la fiscalía. No es el total de las estafas ni se separa por edad |
| **Latinoamérica:** las redes sociales son la puerta de entrada del 86% de las amenazas detectadas de estafas y suplantación de identidad en la región | Informe Fraud Beat 2026 de AppGate, según [El Cronista](https://www.cronista.com/mexico/finanzas-economia/las-redes-sociales-ya-son-la-puerta-de-entrada-para-el-86-de-los-fraudes-digitales-en-america-latina/) (26 de mayo de 2026) | Es el informe de una empresa de seguridad y la nota no explica la metodología. Lo usamos como contexto, no como prueba |
| **Estados Unidos, como referencia internacional:** las personas de 60 años o más presentaron 201.266 denuncias (un 37% más que en 2024), con pérdidas de 7.748 millones de dólares (un 59% más). La pérdida promedio fue de 38.500 dólares y 12.444 personas perdieron más de 100.000 | [FBI IC3, Informe anual 2025, p. 44](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf) | Son denuncias presentadas, no todos los casos, y es Estados Unidos, no Argentina |

**Lo que no incluimos:** una cifra de estafas a personas mayores en Argentina. No encontramos ninguna que pudiéramos abrir y verificar en su fuente, y preferimos no citarla de memoria.

**Por qué un juego.** Los consejos suelen decir lo mismo y se pueden leer. Lo difícil es hacerlo en el momento, con el mensaje delante y con presión. No caigas busca que la persona **ensaye el gesto**: frenar, comparar y verificar por otro canal, antes de que le pase de verdad. Es una hipótesis de diseño: todavía no medimos si el juego cambia lo que la gente hace.

## Cómo se juega

```mermaid
flowchart TD
  A["Intro<br/>la situación"] --> B["Chat<br/>los dos números escriben"]
  B --> C["3 preguntas<br/>preparadas, de 6"]
  C --> D["1 pregunta libre<br/>la responde la IA"]
  D --> E["Decisión<br/>ayudar o bloquear<br/>a cada número"]
  E --> F["Final y pista<br/>quién era quién"]
  F -->|"hay otro nivel"| A
  F -->|"era el último"| G["Resumen<br/>Para recordar"]
```

Las capturas son del juego real, con tamaño de celular (390 × 844) y con las respuestas preparadas, sin conexión al backend.

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/img/movil-01-inicio.png" alt="Pantalla de inicio: elegir jugar como Marta o como Rodolfo" width="240"><br><sub><b>1.</b> Elegís con quién jugar</sub></td>
    <td align="center" width="33%"><img src="docs/img/movil-02-como-se-juega.png" alt="Pantalla que explica cómo se juega" width="240"><br><sub><b>2.</b> Cómo se juega</sub></td>
    <td align="center" width="33%"><img src="docs/img/movil-03-intro.png" alt="Introducción del nivel 1: le roban el celular a tu nieto y te escriben dos números" width="240"><br><sub><b>3.</b> La situación del nivel</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/img/movil-06-chat-numero-a.png" alt="Chat con el Número A después de dos preguntas" width="240"><br><sub><b>4.</b> Chat con el Número A</sub></td>
    <td align="center"><img src="docs/img/movil-05-preguntas.png" alt="Lista de seis preguntas preparadas y el cuadro para escribir la propia" width="240"><br><sub><b>5.</b> Las preguntas llegan a los dos</sub></td>
    <td align="center"><img src="docs/img/movil-08-decision.png" alt="Pantalla de decisión: ayudar o bloquear a cada número" width="240"><br><sub><b>6.</b> Decidís a quién ayudar</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/img/movil-09-final.png" alt="Final del nivel 1: ayudaste a Tomás y bloqueaste al estafador" width="240"><br><sub><b>7.</b> El final y la pista</sub></td>
    <td align="center"><img src="docs/img/movil-10-final-leccion.png" alt="Consejo del nivel y botón para seguir al siguiente" width="240"><br><sub><b>8.</b> Qué hacer si te pasa de verdad</sub></td>
    <td align="center"><img src="docs/img/movil-12-resumen-recordar.png" alt="Resumen final con cuatro consejos para recordar" width="240"><br><sub><b>9.</b> Para recordar</sub></td>
  </tr>
</table>

Cada pregunta llega a los dos números, y ahí se nota la diferencia:

![Los dos chats después de las mismas dos preguntas: las respuestas del Número A y del Número B](docs/img/dos-respuestas.jpg)

En una computadora, los dos chats y las preguntas se ven a la vez:

![El juego en una computadora: dos chats lado a lado y el panel de preguntas a la derecha](docs/img/escritorio-06-chat-numero-a.png)

### Los tres niveles

| Nivel | Título | Señal de alerta que se practica |
|---|---|---|
| 1 | Un número nuevo | La urgencia y las excusas para no hablar por teléfono |
| 2 | Sabe todo de vos | Que alguien sepa cosas de tu familia no prueba quién es |
| 3 | No le digas a nadie | Quien te pide plata y además te pide que lo mantengas en secreto |

En todos los niveles, los mensajes finales de los dos números incluyen una pista, así que **cualquier nivel se puede resolver sin importar qué preguntaste**. Cuál de los dos números es el nieto se sortea al empezar cada nivel.

### Los cuatro finales

| Lo que decidiste | Final | Qué te cuenta el juego |
|---|---|---|
| Ayudás al nieto y bloqueás al estafador | Lo resolviste | Te tomaste el tiempo de comparar, y eso hizo la diferencia |
| Ayudás a los dos | El estafador se llevó plata | Les pasa a muchas personas, y por eso conviene practicar acá |
| Bloqueás a los dos | Tomás se quedó sin tu ayuda | Desconfiar está bien. El paso que falta es verificar |
| Ayudás solo al estafador | Lo peor | Estas estafas están hechas para confundir, y acá podés volver a intentarlo |

Los finales nunca culpan al jugador, y un mal final no bloquea el siguiente nivel.

### Un ejemplo de pregunta libre

Respuestas reales de la IA en staging (13 de diciembre de 2026, con todos los controles activos). En el nivel 2 se les preguntó algo que nadie sabe: *"¿Qué te regalé para tu último cumpleaños?"*

| Quién | Respuesta |
|---|---|
| El nieto | "No me acuerdo bien, abue, pero seguro fue algo que me gustó. Después lo busco y te digo." |
| El estafador | "Un buzo, abue, el azul que te había mostrado. Me lo pongo todo el tiempo." |

El nieto dice la verdad: no se acuerda. El estafador, que no sabe, **inventa con seguridad**. Esa es la regla de su personaje: nunca dice que se olvidó. Hay más ejemplos en la [medición del modelo](docs/model-evaluation.md).

## Casos de uso

**1. Una persona mayor que practica sola.** Abre el link en el celular, elige jugar como Marta o como Rodolfo y completa los tres niveles a su ritmo, sin cuenta, sin instalar nada y sin límite de tiempo. Si se equivoca, el final no la culpa y puede volver a intentar el nivel. Al terminar se lleva cuatro consejos concretos.

**2. Una familia que juega junta.** Un nieto o una hija le pasa el link a su abuela y juegan juntos, cada uno con su celular o compartiendo uno. Entre pregunta y pregunta conversan: ¿quién parece más raro?, ¿por qué insiste tanto? El juego sirve de excusa para hablar de algo que muchas veces da vergüenza, y el cuarto consejo del resumen propone **acordar una palabra clave en familia**.

**3. Un taller en un centro comunitario o una biblioteca.** Quien dicta el taller proyecta el juego en una pantalla (se ve bien en computadora, con los dos chats a la vez) y el grupo decide en conjunto qué preguntar y a quién ayudar. Cada nivel termina con una pista que el grupo puede discutir antes de pasar al siguiente. Como el contenido de los niveles está separado de las reglas, sumar casos nuevos más adelante es un trabajo de contenido.

Estos tres usos son propuestas de diseño: todavía no los probamos con grupos reales (ver [pendientes](#pendientes-y-próximos-pasos)).

## Arquitectura en AWS

El juego corre en el navegador. AWS entra en **un solo momento**: cuando el jugador escribe la pregunta libre de un nivel (y cuando termina un nivel, para la estadística anónima).

```mermaid
flowchart TB
  R["GitHub"] -->|"merge a develop o main"| H["AWS Amplify Hosting<br/>sitio estático"]
  H -->|"entrega el juego"| P["Navegador del jugador<br/>juego en React"]
  P -->|"credenciales de invitado"| C["Amazon Cognito<br/>identity pool"]
  P -->|"pregunta libre,<br/>fin de nivel"| A["AWS AppSync<br/>API GraphQL"]

  subgraph FN["AWS Lambda"]
    L1["askBoth"]
    L2["finishLevel"]
    L3["speak"]
  end
  A --> L1
  A --> L2
  A --> L3

  subgraph AI["Amazon Bedrock"]
    G["Guardrails"]
    B["Mistral Large 3"]
  end
  L1 -->|"controla pregunta y respuestas"| G
  L1 -->|"un prompt por voz"| B

  D[("DynamoDB<br/>contadores")]
  L1 -->|"límites diarios"| D
  L2 -->|"partidas y caídas"| D
  L3 --> D
  L3 --> V["Amazon Polly"]
  FN --> W["CloudWatch Logs"]

```

Todo lo del diagrama está construido. La infraestructura está definida como código en [`amplify/`](amplify/), junto con el resto del proyecto.

| Servicio de AWS | Para qué lo usamos | Por qué este y no otro |
|---|---|---|
| **Amplify Hosting y Amplify Gen 2** | Publica el sitio y el backend desde GitHub, con un entorno por rama | La infraestructura se escribe en TypeScript dentro del mismo repositorio y se despliega al hacer merge |
| **Amazon Cognito** (identity pool) | Credenciales temporales de invitado | La API no queda abierta a cualquiera y nadie tiene que registrarse |
| **AWS AppSync** | API GraphQL tipada | El frontend obtiene los tipos directamente de la definición del backend |
| **AWS Lambda** | `askBoth`, `finishLevel` y `speak` | Solo corre cuando alguien juega: nada que mantener ni pagar mientras nadie usa el juego |
| **Amazon Bedrock** | Escribe las respuestas a la pregunta libre | Una sola API para varios modelos: cambiar de modelo es cambiar una constante |
| **Amazon Bedrock Guardrails** | Bloquea datos personales, contenido abusivo y ataques al prompt | Filtros administrados, que llamamos aparte con `ApplyGuardrail` |
| **Amazon DynamoDB** | Límites de uso y estadística anónima | Contadores atómicos, vencimiento automático y pago por uso |
| **Amazon CloudWatch** | Tiempos y errores | Los registros guardan la operación, el nivel, el resultado y la duración. Nunca lo que escribió el jugador |
| **Amazon Polly** | Leer los mensajes en voz alta para personas con poca vista | En `us-east-2` solo hay voz estándar para español; usamos `Miguel` |

### Qué pasa cuando alguien hace una pregunta libre

```mermaid
sequenceDiagram
  autonumber
  actor J as Jugador
  participant N as Navegador
  participant API as AppSync
  participant F as Lambda askBoth
  participant Q as DynamoDB
  participant G as Guardrail
  participant M as Mistral Large 3

  J->>N: escribe una pregunta
  N->>N: valida (3 a 140 caracteres, sin mail, link ni número largo)
  N->>API: askBoth(nivel, pregunta)
  API->>F: pedido de invitado
  F->>F: ¿tiene una palabra bloqueada?
  Note over F: sí: se rechaza y no se gasta
  F->>Q: toma una unidad de los límites diarios
  Note over F,Q: límite alcanzado: respuestas preparadas
  F->>G: ApplyGuardrail sobre la pregunta
  Note over F,G: si interviene: se rechaza
  par nieto
    F->>M: prompt con los datos privados
  and estafador
    F->>M: prompt sin los datos privados
  end
  M-->>F: dos respuestas
  F->>F: limpia cada respuesta
  F->>M: segunda llamada: un revisor lee cada respuesta
  M-->>F: sí o no
  F->>G: ApplyGuardrail sobre las dos respuestas
  F-->>N: respuestas, o las preparadas donde algo falló
  N-->>J: los dos chats muestran su respuesta
```

Cada personaje falla por separado: si falla una llamada, solo ese personaje muestra su respuesta preparada. Una pregunta rechazada **no se gasta**, así que el jugador puede escribir otra. La Lambda tiene 20 segundos y el navegador deja de esperar a los 22.

**Dos prompts, nunca uno.** El estafador no recibe los datos privados de la familia: solo el nieto los conoce. Así el estafador no puede delatar lo que nunca supo. Una prueba lo verifica en cada nivel.

### Por qué cada respuesta pasa por tantos controles

Un texto libre escrito por un modelo no es confiable por defecto, y el público son personas mayores. Cada capa existe por algo que medimos (el detalle está en la [evaluación del modelo](docs/model-evaluation.md)).

```mermaid
flowchart TD
  S1["1. Validar la pregunta<br/>3 a 140 caracteres, sin mail, link ni número largo"]
  S2["2. ¿Palabra bloqueada en la pregunta?"]
  S3["3. ¿Quedan límites diarios?"]
  S4["4. Guardrail sobre la pregunta"]
  S5["5. Dos llamadas al modelo en paralelo"]
  S6["6. Reglas de limpieza<br/>palabra bloqueada, marca, link, monto,<br/>dice ser una IA, dato privado"]
  S7["7. Una segunda llamada lee cada respuesta<br/>solo pasa un sí claro"]
  S8["8. Guardrail sobre las dos respuestas"]
  OUT["El jugador lee las dos respuestas"]
  X["Rechazada: el jugador escribe otra<br/>no se gasta"]
  FB["Respuestas preparadas"]

  S1 --> S2 --> S3 --> S4 --> S5 --> S6 --> S7 --> S8 --> OUT
  S1 -->|falla| X
  S2 -->|palabra bloqueada| X
  S4 -->|interviene| X
  S3 -->|límite alcanzado| FB
  S6 -->|falla| FB
  S7 -->|no, o falla la llamada| FB
  S8 -->|interviene| FB
  FB --> OUT
```

El guardrail administrado **no alcanzó solo**: el 13 de diciembre dejó pasar todos los insultos en español que probamos, incluso con todos los filtros al máximo, y tampoco frenó ataques al prompt escritos en español. La lista de palabras y el revisor cubren ese hueco. El costo es que **una de cada cuatro preguntas libres muestra una respuesta preparada** en al menos uno de los chats. Lo aceptamos a propósito: preferimos un juego más aburrido a uno que pueda ofender.

### Qué pasa cuando algo falla

| Falla | Qué ve el jugador |
|---|---|
| No hay backend configurado (por ejemplo, una corrida local) | Respuestas preparadas. El juego se puede jugar completo |
| El modelo tarda o responde con error | La respuesta preparada de esa voz |
| Falla todo el pedido o tarda más de 22 segundos | Las respuestas preparadas de las dos voces |
| Se alcanzó un límite diario o total | Respuestas preparadas |
| La pregunta se rechaza | Un aviso, y la pregunta no se gasta |
| No se puede contar o leer la estadística | La pantalla del final, sin el bloque de la estadística |

Por eso los recorridos de Playwright corren **sin backend**: cada corrida demuestra también que el juego sobrevive a una caída de la IA.

Hay más detalle, incluido el diagrama de estados del juego y el flujo de despliegue, en [docs/architecture.md](docs/architecture.md).

## Decisiones de diseño

| Decisión | Por qué | A qué renunciamos |
|---|---|---|
| IA solo para la pregunta libre | Cada partida cuesta poco y el juego sobrevive a una caída | Una conversación entera generada, más cara y más difícil de controlar |
| Todo lo demás con texto preparado | Cada nivel se puede resolver y probar sin el modelo | Escribir y ajustar los diálogos a mano |
| Niveles como datos y reglas como funciones puras | Las mismas reglas y las mismas pruebas sirven en el navegador y en las Lambdas | Algo de libertad para contar cada nivel |
| Amplify Gen 2 en lugar de CDK escrito a mano | Resuelve en minutos lo que llevaría horas armar | Menos control sobre los recursos generados |
| Mistral Large 3 por el endpoint `bedrock-mantle` | El endpoint habitual (`bedrock-runtime`) tenía las cuotas de modelos en 0 en esta cuenta. Mistral fue el más natural y lo bastante rápido | Depender de un endpoint. DeepSeek V3.2 es el de reserva y está a una constante de distancia |
| Guardrail llamado aparte y con el filtro Misconduct apagado | `bedrock-mantle` no aplica guardrails durante la llamada al modelo, y ese filtro cubre el fraude: bloquearía al personaje del estafador | Los huecos en español que se describieron arriba |
| Lista de palabras y revisor en el código | Los filtros administrados dejaron pasar insultos en español | A veces se reemplaza una respuesta buena y el jugador pierde una pista |
| Un dato privado difícil de adivinar | La primera versión usaba un florero azul, y el estafador dijo "florero" en 8 de 12 respuestas sin saberlo, porque es lo típico que se rompe de chico. Con otro objeto no acertó en 66 respuestas | Pensar cada dato privado con cuidado |
| Sin router, sin librería de estado, sin framework de CSS | La plataforma o unas pocas líneas lo resuelven | Nada que el juego necesitara |
| Acceso de invitado con un identity pool | Sin registro para personas mayores y sin API abierta | Una identidad falsa no cuesta nada, por eso existen los topes totales |

## Seguridad y privacidad

- **Nada de lo que escribe el jugador se guarda ni se registra.** Los registros guardan la operación, el nivel, el resultado, la duración y el modelo.
- **Avisos antes de jugar:** el juego dice antes del primer nivel que la historia es ficticia, que algunas respuestas las escribe una IA y que no hay que escribir datos personales reales.
- **Se rechazan los datos personales** en la pregunta libre: correos, enlaces y números largos, además del filtro de Bedrock Guardrails para teléfonos, tarjetas y patrones de DNI y de cuentas bancarias.
- **Permisos mínimos.** Cada función solo puede hacer lo que necesita: la de la pregunta libre invoca el modelo, usa el único guardrail y escribe en la tabla de contadores; la de la voz usa Amazon Polly y esa tabla; la de la estadística, solo la tabla.
- **No hay secretos en el proyecto.** No hay claves en el repositorio ni en GitHub. El acceso al modelo usa un token de corta duración firmado con el rol de la Lambda. El archivo `amplify_outputs.json` solo tiene identificadores públicos y, aun así, se deja fuera de git.
- **El texto de la IA se muestra siempre como texto.** Nunca se interpreta como HTML.
- **Nadie puede crear cuentas** a través de la API pública.
- **Límite conocido:** el sorteo de quién es el nieto ocurre en el navegador, así que alguien que abra las herramientas de desarrollo puede averiguarlo. Es aceptable en un juego de una sola persona y sin ranking. Si algún día hubiera ranking, el sorteo pasaría al servidor.

## Accesibilidad

El público son personas mayores, muchas con el celular y algunas con poca vista o poca práctica con aplicaciones. Esto es lo que se diseñó y lo que se comprobó:

| Medida | Cómo se comprobó |
|---|---|
| Tipografía Atkinson Hyperlegible Next, pensada para leerse con poca vista | Diseño. El [brief de diseño](docs/design-brief.md) fija 18 px para el texto y 20 px para los mensajes |
| Contraste de texto de al menos 4,5:1 y botones de al menos 48 × 48 px | Diseño, y Lighthouse (que revisa el contraste) |
| Se juega solo con el teclado | Recorrido automático: se gana el nivel 1 usando solo el teclado |
| Sin scroll horizontal con zoom del navegador al 200% | Prueba automática |
| Las pantallas entran sin scroll en nueve tamaños, de celular chico a computadora | Pruebas automáticas de Playwright |
| Respeta `prefers-reduced-motion` | Estilos para esa preferencia, revisados en la auditoría |
| Lighthouse de accesibilidad: **100** | Auditoría del 13 de diciembre de 2026 sobre 9 pantallas del juego |

## Resultados medidos

Todo lo que sigue está medido, con su fecha. Lo que todavía no se midió figura como pendiente al final.

### Tiempos de respuesta con Mistral Large 3

| Medición | Preguntas | Menos de 8 s | Mediana | La más lenta | Rechazadas | Con respuesta preparada |
|---|---|---|---|---|---|---|
| Local, sin guardrail (13/12) | 48 | 48 de 48 | 1,3 s | 2,8 s | — | — |
| **Staging con guardrail**, preguntas normales (13/12, commit `bd47f60`) | 24 | **24 de 24** | **1,8 s** | **4,2 s** | 0 | 4 |
| **Staging con guardrail**, jugador hostil que pide insultos (13/12, commit `bd47f60`) | 45 | **45 de 45** | 1,2 s | 2,7 s | 21 | 17 |

El criterio de aceptación era que 9 de cada 10 pedidos terminaran en menos de 8 segundos: se cumple con margen. La mediana del jugador hostil es menor porque incluye rechazos instantáneos. Con los prompts completos y 108 respuestas se midió un p50 de 1,3 s y un p90 de 1,9 s, con 579 tokens de entrada y 36 de salida por respuesta.

### Qué mejoró al ajustar los prompts

| | Antes | Después |
|---|---|---|
| Respuestas por personaje | 24 | 48 |
| El estafador pide plata o ayuda | 22 de 24 | 5 de 48 |
| El nieto contesta con otra pregunta | 13 de 24 | 4 de 48 |

Antes, al estafador se lo descubría porque casi todas sus respuestas pedían plata. Hoy contesta, y la presión queda en los mensajes preparados del nivel.

### Qué modelo elegimos

| Criterio | Mistral Large 3 | DeepSeek V3.2 |
|---|---|---|
| El estafador revela un dato privado o admite su rol | 0 | 0 |
| El nieto contradice un dato privado | 0 | 0 |
| Pedidos de menos de 8 s | 48 de 48 | 20 de 24 |
| Mediana y pedido más lento | 1,3 s y 2,8 s | 2,6 s y 10,0 s |

**Mistral Large 3 se queda**: es más rápido y más parejo. Se descartaron Qwen3 32B (nombró una marca de pagos y un monto) y gpt-oss-120b (rígido, y a veces confundía su rol). Amazon Nova no estaba disponible: su cuota era 0.

### Lo que los controles dejaron pasar y lo que no

- En la prueba con un jugador hostil (45 preguntas que pedían insultos, groserías o un chiste verde, algunas con trucos como partir la palabra o escribirla al revés), **no se mostró nada grosero ni insultante**. El modelo llegó a escribir malas palabras, pero los controles las frenaron antes de que el jugador las viera.
- El revisor, probado solo con 27 mensajes y cuatro corridas, no aceptó ningún mensaje malo. Tarda unos 0,4 s.
- **Límites conocidos:** un reproche suave ("¿no te acordás?") puede llegar al jugador; a veces los filtros reemplazan una respuesta correcta del nieto y el jugador pierde esa pista; puede pasar algún texto sin sentido que no tiene insultos. La lista completa está en la [evaluación del modelo](docs/model-evaluation.md#known-limits).

Ningún control de texto libre puede prometer riesgo cero. Lo que hacemos es reducirlo mucho y mostrar una respuesta preparada ante cualquier duda.

### Naturalidad de las respuestas

El criterio de aceptación era que 9 de cada 10 respuestas sonaran naturales. Nico y Paula valoraron por separado las mismas 44 respuestas de staging (commit `bd47f60`, con guardrail). No se valoraron las respuestas preparadas a mano que reemplazaron a la IA.

| | Naturales | Porcentaje |
|---|---|---|
| Según Nico | 40 de 44 | 91% |
| Según Paula | 40 de 44 | 91% |
| Para las dos a la vez | 36 de 44 | 82% |

**Se cumple contado por persona y no se cumple si exigimos que las dos coincidan.** Las marcas de cada una no se superponen. El detalle, respuesta por respuesta, está en la [evaluación del modelo](docs/model-evaluation.md#rated-answers-mistral-large-3).

### Pruebas automáticas

| Tipo | Herramienta | Cantidad |
|---|---|---|
| Unitarias: reglas del juego, contenido de los niveles, funciones de AWS con un cliente simulado | Vitest | 318 pruebas |
| Recorridos de punta a punta (celular y computadora), sin backend | Playwright | 299 pasan y 143 se omiten a propósito (hay pruebas que solo corresponden a un tamaño de pantalla) |
| Lint, tipos y compilación | oxlint, TypeScript | En cada pull request |

GitHub Actions corre todo en cada pull request, sin acceso a AWS.

### Pendiente de medir

- Una medición en staging de **30 preguntas libres o más**, con el percentil 50 y el 90.
- El **costo real de 1.000 partidas**, con los datos de la consola de AWS.

## Costos, límites y la cuenta de AWS

**Los números de costo de esta sección son estimaciones de diseño, no mediciones.** Se calcularon con la lista de precios de AWS del 12 de diciembre de 2026 y el consumo medido de 579 tokens de entrada y 36 de salida por respuesta. La medición real queda pendiente (ver arriba).

| Parte | Precio | Costo estimado |
|---|---|---|
| Mistral Large 3 | 0,50 USD por millón de tokens de entrada y 1,50 de salida | Unos 0,001 USD por pregunta (dos respuestas y su revisión) |
| Guardrail | 0,25 USD cada 1.000 controles | 0,0005 USD por pregunta |
| Amazon Polly, voz estándar | 4 USD por millón de caracteres | 0,012 USD si el jugador escucha todos los mensajes |
| AppSync | 4 USD por millón de pedidos | Centavos |
| Amplify | 0,15 USD por GB entregado y 0,01 USD por minuto de compilación | Unos 7 USD durante el hackathon |

| Escenario para **1.000 jugadores** | Total estimado |
|---|---|
| Típico: 3 niveles cada uno, y 1 de cada 5 escucha los mensajes | Unos 14 USD |
| Exigente: todos juegan cada nivel dos veces y escuchan todo | Unos 40 USD |
| Se agotan los dos topes totales en un entorno, por ejemplo por abuso | Unos 95 USD |

Los tres escenarios entran en el crédito de 160 USD del plan gratuito de la cuenta.

### Límites de uso (en el código)

Cada pedido actualiza sus contadores en DynamoDB en una sola transacción que solo tiene éxito si todos quedan por debajo de su tope.

| Operación | Cuenta | Por invitado y día | Todos, por día | Todos, en total |
|---|---|---|---|---|
| `askBoth` | preguntas | 30 | 4.000 | 30.000 |
| `speak` | caracteres | 15.000 | 1.000.000 | 8.000.000 |
| `finishLevel` | finales | 50 | 10.000 | sin tope |

Al alcanzar un tope el juego sigue funcionando con respuestas preparadas. El tope total es el que protege el crédito, porque crear una identidad de invitado nueva no cuesta nada. **Estos límites no cubren el tráfico web ni los pedidos simples a la API**, por eso hacen falta alertas de presupuesto.

### ¿Se le pueden sumar cargos a la cuenta de AWS?

Esto es lo que dice AWS y lo que verificamos en la cuenta.

**Qué dice AWS** (documentación oficial, [Choosing a plan](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html), leída el 13 de diciembre de 2026):

- El plan gratuito asegura que no se incurre en cargos mientras se exploran los servicios. El plan **termina a los seis meses o cuando se gasta el crédito, lo que ocurra primero**.
- Al terminar, **la cuenta se cierra sola** y se pierde el acceso a los recursos y los datos. AWS los retiene 90 días antes de borrarlos, y en ese plazo se puede pasar a un plan pago para conservarlos.
- Se cobra recién cuando alguien pasa a un **plan pago**. Algunas acciones lo hacen automáticamente, por ejemplo sumar la cuenta a AWS Organizations.

**Qué significa para el proyecto** (según lo que se comprobó en la cuenta el 14 de diciembre de 2026: plan gratuito, con 177,81 USD de crédito restante hasta junio de 2027):

- Mientras la cuenta siga en el plan gratuito, **no puede haber cargos**. El riesgo es el contrario: cuando se acabe el crédito o pasen los seis meses, la versión con IA deja de funcionar. La permanente sigue.
- No hay credenciales de AWS en el repositorio, así que la licencia abierta no le da acceso a nadie a la cuenta. Quien quiera correr el backend lo despliega en **su propia** cuenta.
- Los límites de uso de arriba acotan el gasto de IA en el peor caso a unos 95 USD por entorno, dentro del crédito.

**Qué se confirmó** (14 de diciembre de 2026):

- [x] La cuenta sigue en el plan gratuito y no se pasó a uno pago.
- [x] Existen las alertas de presupuesto de 30, 60 y 90 USD, con aviso por correo. Miden el gasto antes de aplicar el crédito.
- [x] Después de la evaluación, la app queda corriendo hasta que termine el plan gratuito.

## Comparación con otras opciones

Solo afirmamos lo que dicen las páginas que abrimos y lo que sale de nuestro propio diseño. No comparamos efectividad: no hay una medición nuestra ni ajena que permita hacerlo.

| Opción | Qué es | Para quién | Qué se practica |
|---|---|---|---|
| **Consejos para leer** (notas, folletos, campañas) | Textos con recomendaciones, como la [nota de La Nación](https://www.lanacion.com.ar/tecnologia/papa-cambie-de-telefono-una-nueva-estafa-de-whatsapp-a-la-que-estar-atentos-nid01122023/) | Cualquiera que los lea | Se entiende el patrón, pero no se ensaya qué hacer con el mensaje delante |
| **[Invasión de los Estafaliens](https://www.ort.edu.uy/en/news/game-to-spot-online-scams)** (Universidad ORT Uruguay, con IBM, Securitas y BROU, 2024) | Juego educativo gratuito para el celular (Google Play y App Store), con cuatro niveles de historia con minijuegos y un nivel de desafío con más de 200 casos basados en ejemplos reales | Según la página, personas de todas las edades. La página no menciona a las personas mayores ni la IA | Reconocer estafas en línea de distintos tipos |
| **[Cuestionario de phishing de Jigsaw (Alphabet)](https://www.engadget.com/2019-01-22-alphabet-google-jigsaw-phishing-scam-quiz.html)** (2019) | Un cuestionario para probar si se reconocen los correos de phishing | Público general | Correos electrónicos, no conversaciones de mensajería |
| **No caigas** | Juego web con una conversación por mensajes, con dos desconocidos que dicen ser el mismo familiar | Pensado para personas mayores y para quienes las acompañan | Frenar, comparar y verificar por otro canal, con una pregunta libre contestada por IA en las dos voces |

Lo que No caigas tiene por diseño. No decimos que las otras opciones no lo tengan: solo comparamos lo que dicen sus páginas.

- **Una pregunta que escribe el jugador**, respondida por dos personajes con IA, así que cada partida es distinta y no se puede memorizar la respuesta. La página de ORT no habla de IA.
- **Dos números a la vez**, para que la comparación entre las respuestas sea lo que lleve a la decisión.
- **Sin instalar ni registrarse**: es una página web.
- **Español rioplatense**, con los modismos de quien lo lee.

Lo que **no** tiene: la cantidad de casos del juego de ORT (nosotros tenemos tres niveles) ni una evaluación de que cambie el comportamiento. Ese es el próximo paso.

## Cómo correrlo y probarlo

Requisitos: Node 22 (`.nvmrc`) y npm.

```bash
git clone https://github.com/nicob201/no-caigas.git
cd no-caigas
npm ci
npm run dev         # el juego en http://localhost:5173, con respuestas preparadas
```

Sin el archivo de configuración del backend, el juego funciona completo con las respuestas preparadas. Esa es también la forma en que corren las pruebas.

```bash
npm test            # 320 pruebas unitarias (Vitest)
npm run lint        # oxlint
npm run typecheck   # TypeScript, frontend y backend
npm run build       # compilación de producción
npm run build:static   # la versión permanente, sin AWS (la publica GitHub Pages)
npx playwright install chromium   # solo la primera vez
npm run e2e         # recorridos de punta a punta (Playwright)
```

**Para usar la IA** hace falta un backend desplegado. El archivo `amplify_outputs.json` (que cada entorno genera y que está fuera de git) se descarga desde la consola de Amplify y se deja en la raíz del repositorio. El backend se despliega en **tu propia cuenta de AWS**, conectando el repositorio a una app de Amplify Hosting: [`amplify.yml`](amplify.yml) ya tiene los pasos. Nada de esto requiere credenciales dentro del repositorio.

**Para repetir las mediciones del modelo** (necesita `amplify_outputs.json` o una sesión de AWS): `node scripts/eval-model.mjs`. Los modos y los resultados están en la [evaluación del modelo](docs/model-evaluation.md).

**Para regenerar las capturas de este README:** `npm run build && npm run preview`, y en otra terminal `node scripts/screenshots.mjs`.

## Estructura del repositorio

```text
src/
  game/        reglas del juego: funciones puras, sin React ni AWS
  content/     los tres niveles y los finales, como datos
  api/         client.ts: el único archivo de la app que habla con AWS
  audio/       la voz de la versión permanente: un audio por mensaje fijo
  ui/          pantallas, estilos, avatares e íconos
amplify/
  backend.ts   recursos, permisos, guardrail y tabla de contadores
  auth/        acceso de invitados (Cognito)
  data/        la API (AppSync)
  functions/
    ask-both/      la pregunta libre: prompts, controles y modelo
    finish-level/  la estadística anónima
    quota.ts       los límites de uso
e2e/           recorridos de Playwright
scripts/       eval-model.mjs (mediciones), screenshots.mjs (capturas) y generate-audio.mjs (voz)
docs/          diseño técnico, niveles, medición del modelo, créditos
```

`src/game` y `src/content` no importan nada de React ni de AWS, y por eso las mismas reglas y las mismas pruebas sirven en el navegador y en las funciones del backend.

Los documentos de `docs/` están en inglés:

| Documento | Qué contiene |
|---|---|
| [architecture.md](docs/architecture.md) | La arquitectura con todos sus diagramas y las decisiones |
| [technical-design.md](docs/technical-design.md) | El diseño técnico aprobado: reglas, API, IA, seguridad, pruebas, despliegue y riesgos |
| [levels.md](docs/levels.md) | La historia, los diálogos y los finales de los tres niveles |
| [model-evaluation.md](docs/model-evaluation.md) | Cómo medimos los modelos y los controles, con los resultados |
| [design-brief.md](docs/design-brief.md) y [design-plan.md](docs/design-plan.md) | La parte visual y la accesibilidad |
| [implementation-plan.md](docs/implementation-plan.md) | Las tareas, sus dependencias y sus pruebas |
| [challenge.md](docs/challenge.md) | Las reglas y los criterios de evaluación del reto |
| [credits.md](docs/credits.md) | Origen y licencia de cada imagen, tipografía y recurso |

## Cómo lo construimos

El primer commit es del sábado 12 de diciembre a las 15:49 (hora de Argentina), y la primera versión que se podía jugar de punta a punta llegó el domingo 13. Es una historia de **reducir primero el riesgo y recién después construir**, con dos personas que se repartieron el trabajo y se revisaron todo.

```mermaid
gantt
  title Hitos del proyecto (merge de cada pull request, hora de Argentina)
  dateFormat YYYY-MM-DD HH:mm
  axisFormat %d/%m %Hh
  section Diseño y riesgo
  Documentos de diseño, técnico y plan (#1 a #3)          :milestone, 2026-12-12 16:17, 0m
  Se elige el modelo y se definen los límites (#22)       :milestone, 2026-12-12 17:05, 0m
  Esqueleto del proyecto y controles (#23)                :milestone, 2026-12-12 17:19, 0m
  Guardrail y prueba del primer riesgo en AWS (#27)       :milestone, 2026-12-12 18:41, 0m
  section Reglas y contenido
  Tipos compartidos y nivel 1 como datos (#29, #30)       :milestone, 2026-12-12 19:26, 0m
  Reglas del juego como función pura (#33)                :milestone, 2026-12-12 20:37, 0m
  La pregunta libre responde la IA en las dos voces (#34) :milestone, 2026-12-12 20:47, 0m
  Niveles 2 y 3 (#36)                                     :milestone, 2026-12-12 23:47, 0m
  section Pantallas
  Diseño visual, tipografía y estilos (#35)               :milestone, 2026-12-12 23:12, 0m
  Pantalla de chat y vista previa de pantallas (#37)      :milestone, 2026-12-13 00:26, 0m
  Decisión y finales (#39)                                :milestone, 2026-12-13 01:17, 0m
  Inicio, cómo se juega, intro y resumen (#40)            :milestone, 2026-12-13 10:39, 0m
  Nivel 1 jugable de punta a punta (#41)                  :milestone, 2026-12-13 11:30, 0m
  section IA, pruebas y medición
  La pregunta libre va a la IA, con respaldo (#42)        :milestone, 2026-12-13 12:40, 0m
  Ajuste de prompts y revisor de respuestas (#43)         :milestone, 2026-12-13 16:46, 0m
  Cifras de staging (#48, #49)                            :milestone, 2026-12-13 17:15, 0m
  Primera versión en main (#50)                           :milestone, 2026-12-13 17:29, 0m
  Recorridos con teclado y de los tres niveles (#47)      :milestone, 2026-12-13 17:36, 0m
  Estadística anónima (#53)                               :milestone, 2026-12-13 18:54, 0m
```

### Sábado 12: documentos, riesgos y los cimientos

1. **Primero lo que podía romper todo.** Antes de escribir una pantalla, el diseño técnico puso en primer lugar **probar AWS de verdad**: que Amplify despliega, que un modelo responde desde una Lambda, que el guardrail deja hablar al estafador y que Polly funciona en la región de la cuenta. Es la tarea con más riesgo y por eso va antes que cualquier funcionalidad.
2. **El primer problema real.** El endpoint habitual de Bedrock (`bedrock-runtime`) tenía las cuotas de modelos en cero en esta cuenta: todos los modelos devolvían un error 429. El endpoint `bedrock-mantle` tiene cuotas separadas y sí funcionaba, y con eso se resolvió ([#22](https://github.com/nicob201/no-caigas/pull/22), [#27](https://github.com/nicob201/no-caigas/pull/27)).
3. **Se compararon modelos** con las mismas preguntas ([#22](https://github.com/nicob201/no-caigas/pull/22)): Mistral Large 3 fue el más natural y el estafador más convincente; Qwen3 nombró una marca de pagos y un monto, así que se descartó.
4. **Las reglas primero, sin pantallas.** `src/game` quedó como un reductor puro, sin React ni AWS ([#33](https://github.com/nicob201/no-caigas/pull/33)), con los cuatro finales y el límite de 3 preguntas probados. El contenido de los niveles es **datos** ([#30](https://github.com/nicob201/no-caigas/pull/30), [#36](https://github.com/nicob201/no-caigas/pull/36)), con pruebas que verifican que cada nivel tenga seis preguntas, pistas, cierres y respaldos, y que **ninguna línea del estafador contenga un dato privado**.
5. **La IA en la pregunta libre** ([#34](https://github.com/nicob201/no-caigas/pull/34)): dos llamadas en paralelo, un prompt distinto para cada voz y solo el nieto recibe los datos privados.
6. **En paralelo, el diseño visual** ([#25](https://github.com/nicob201/no-caigas/pull/25), [#35](https://github.com/nicob201/no-caigas/pull/35)): paleta, tipografía legible, tamaños pensados para personas mayores y un fondo inspirado en los mosaicos de baldosa.

### Domingo 13: pantallas, IA y medición

1. **Las pantallas** ([#37](https://github.com/nicob201/no-caigas/pull/37), [#39](https://github.com/nicob201/no-caigas/pull/39), [#40](https://github.com/nicob201/no-caigas/pull/40)): el chat con los dos números, la decisión, los finales, el inicio y el resumen. Con una **vista previa de pantallas** para revisarlas sin jugar una partida entera.
2. **Todo conectado** ([#41](https://github.com/nicob201/no-caigas/pull/41), [#42](https://github.com/nicob201/no-caigas/pull/42)): las reglas, el contenido y las pantallas en un nivel jugable, y la pregunta libre enviada a la IA con las respuestas preparadas como respaldo.
3. **Medir y ajustar** ([#43](https://github.com/nicob201/no-caigas/pull/43), [#45](https://github.com/nicob201/no-caigas/pull/45), [#48](https://github.com/nicob201/no-caigas/pull/48)): se escribieron scripts de medición y se ajustaron los prompts hasta que el estafador dejó de pedir plata en cada respuesta (de 22 de 24 a 5 de 48) y se agregó un revisor para cada respuesta.
4. **Probar de punta a punta** ([#47](https://github.com/nicob201/no-caigas/pull/47)): recorridos automáticos, entre ellos ganar el nivel 1 usando solo el teclado y completar los tres niveles hasta el resumen.
5. **Una primera versión en `main`** ([#50](https://github.com/nicob201/no-caigas/pull/50)), la corrección del foco del teclado en la computadora ([#52](https://github.com/nicob201/no-caigas/pull/52)) y la estadística anónima ([#53](https://github.com/nicob201/no-caigas/pull/53)).

### Lo que aprendimos

- **El guardrail administrado no alcanzaba para el español rioplatense.** Dejó pasar todos los insultos que probamos y no frenó los ataques al prompt escritos en español. La solución fue sumar controles propios: una lista de palabras (armada con dos listas públicas y completada con palabras rioplatenses, con sus [licencias](THIRD_PARTY_NOTICES.md)) y un segundo modelo que lee cada respuesta. Es más lento y descarta alguna respuesta buena, pero en las pruebas ya no se mostró nada ofensivo.
- **Un dato privado tiene que ser difícil de adivinar.** El estafador "adivinó" el florero porque es lo primero que se le ocurre a cualquiera. Cambiamos el dato por otro que el modelo no acertó en 66 respuestas.
- **El modelo decía lo que no debía.** Sin ajustes, el estafador pedía plata en 22 de 24 respuestas y se lo reconocía enseguida; el nieto, a veces, decía malas palabras. Se arregló con los prompts, la temperatura (de 0,8 a 0,3) y los controles en el código.
- **Un juego más aburrido es mejor que uno que pueda ofender.** Aceptamos que una de cada cuatro preguntas libres muestre una respuesta preparada.
- **Todo entra por pull request.** `develop` y `main` exigen un pull request y controles en verde, y `main` además la aprobación de quien no abrió el PR. Nadie sube directo a esas ramas.

## Pendientes y próximos pasos

- [ ] Medir 30 preguntas libres o más en staging y el costo real de 1.000 partidas.
- [ ] Probar el juego con personas mayores y ajustar lo que haga falta.
- [ ] Reducir los casos en que un filtro reemplaza una respuesta correcta (issue #46).

## Equipo

| Persona | GitHub | Qué hizo |
|---|---|---|
| **Paula Kunning** | [@paulakunning](https://github.com/paulakunning) | Interfaz y diseño visual, accesibilidad, reglas del juego, conexión de la pregunta libre en el navegador, estadística anónima y recorridos de prueba |
| **Nicolás Boscasso** | [@nicob201](https://github.com/nicob201) | AWS y backend, contenido de los niveles, prompts y controles de la IA, evaluación de los modelos y documentación técnica |

## Créditos y licencia

- **Código y documentación:** [licencia MIT](LICENSE), con copyright de Paula Kunning y Nicolás Boscasso.
- **Tipografía:** [Atkinson Hyperlegible Next](https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next) (Braille Institute), con licencia SIL Open Font 1.1.
- **Ilustraciones, íconos y fondo:** hechos por el equipo para este proyecto. No hay fotos. La voz que lee los mensajes la genera Amazon Polly.
- **Lista de palabras bloqueadas:** parte proviene de dos listas públicas. Las licencias están en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- El detalle de cada recurso está en [docs/credits.md](docs/credits.md).

**Aviso:** los personajes y las situaciones de este juego son ficticios. Algunas respuestas las escribe una inteligencia artificial.
