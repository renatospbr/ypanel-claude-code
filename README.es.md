<div align="center">

[Português](README.md) · [English](README.en.md) · **Español**

<img src="docs/img/capa-es.png" alt="YPanel: Tus prompts, bajo control." width="100%">

# YPanel

**Aprueba, ejecuta en orden y sigue cada informe hasta que se revise, dentro de Claude Code, VS Code y OpenCode.**

![0.64.0](https://img.shields.io/badge/YPanel-0.64.0-6d5dfc) ![Windows](https://img.shields.io/badge/Windows-11-0078D4) ![Claude Code](https://img.shields.io/badge/Claude%20Code-✓-D97757) ![VS Code](https://img.shields.io/badge/VS%20Code-✓-1f9cf0) ![OpenCode](https://img.shields.io/badge/OpenCode-✓-22c55e) [![MIT](https://img.shields.io/badge/MIT-green)](LICENSE)

[Vídeos](#vídeos) · [Instalación](#instalación) · [Primeros pasos](#primeros-pasos) · [Funciones](#funciones) · [Seguridad](#seguridad-y-privacidad) · [Problemas comunes](#problemas-comunes)

</div>

## Qué es

Quien trabaja con muchos prompts pierde la cuenta de lo que ya se ejecutó y de lo que nadie revisó. YPanel se queda junto al chat y sigue cada pedido en cuatro pasos:

| 1. Prompt | 2. Ejecución | 3. Revisión | 4. Cerrado |
|---|---|---|---|
| El pedido se guarda en un archivo | Tú apruebas y el panel lo envía al chat | Otro chat o modelo comprueba el informe | Resultado revisado. Si falta algo, se reabre |

## Vídeos

Cada función explicada con la pantalla real del panel. El clic descarga el vídeo. Con el panel instalado, se abren con la linterna de arriba.

<p align="center"><a href="https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/es/completo.mp4"><img src="docs/img/previa-es.webp" alt="Guía completa" width="100%"></a></p>

| Vídeo | Qué muestra | Duración |
|---|---|---|
| 🎬 **[Guía completa](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/es/completo.mp4)** | Todo en un solo vídeo, con capítulos | 8:34 |
| ▶️ **[Empezar](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/es/comecar.mp4)** | Del pedido al resultado revisado | 0:51 |
| ▶️ **[Pantalla principal](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/es/tela-principal.mp4)** | Cada parte de la pantalla | 2:22 |
| ▶️ **[Ejecución](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/es/bloco-execucao.mp4)** | Automático, cola, bloqueo y git | 1:27 |
| ▶️ **[Revisión](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/es/bloco-leitura.mp4)** | Quién revisa los informes | 0:53 |
| ▶️ **[Modo Relevo](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/es/bloco-revezamento.mp4)** | Un programa y un modelo por etapa | 0:57 |
| ▶️ **[Audio](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/es/bloco-audio.mp4)** | Voz, ritmo y repetición | 0:48 |
| ▶️ **[Avisos y pantalla](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/es/bloco-avisos-e-tela.mp4)** | Avisos, animaciones y diseño | 0:48 |
| ▶️ **[Copia de seguridad](https://github.com/renatospbr/ypanel-claude-code/raw/main/videos/es/bloco-backup.mp4)** | Dispositivo en uso y cambio | 0:40 |

## Requisitos

- Windows. Probado en Windows 11.
- **Claude Code** (aplicación de Claude, VS Code o terminal a pantalla completa), probado en la versión 2.1.346; **u OpenCode** 2.6.4 o posterior.
- Las fechas y horas del panel usan la hora de São Paulo (UTC−3).

El panel, su voz y estos vídeos están en español. Los archivos que crea en tu proyecto y los pedidos que envía al chat están en portugués.

## Instalación

### Claude Code, aplicación de Claude y VS Code

En Claude Code, escribe:

```
/plugin install ypanel-claude-code --marketplace renatospbr/ypanel-claude-code
```

Acepta el origen e instálalo para tu usuario. Una instalación sirve para los tres.

### Instalador para todos, con OpenCode

1. Haz clic en **Code**, luego en **Download ZIP**, y extráelo en una carpeta definitiva.
2. Haz doble clic en `instalar.cmd`. Muestra los programas que encontró y pregunta una vez antes de instalar. Sus mensajes están en portugués; responde `S` para aceptar.
3. No borres ni muevas la carpeta: Claude Code lee el plugin desde ella.

Para ver lo que haría, sin guardar nada: `instalar.cmd -Simular`. En OpenCode, aprueba el panel la primera vez.

## Primeros pasos

1. Abre un chat **en la carpeta de tu proyecto** y escribe `/YPanel`.
2. Pide con tus palabras: *"Crea un prompt para que lo ejecute el panel: una página de contacto"*.
3. El prompt aparece en el panel. Haz clic en **Ejecutar** y en **Confirmar**.
4. Cuando salga el informe, haz clic en la versión para abrirlo y luego en **Revisar ahora**.

El panel crea la carpeta `relatorios_execucoes` con el primer cambio del proyecto. Nada de lo que ya existe se reemplaza.

## Funciones

<p align="center"><img src="docs/img/controles-es.png" alt="Bloques Ejecución, Modo Relevo y Audio de los Controles" width="100%"></p>

| Función | Qué hace |
|---|---|
| **Confirmar antes de ejecutar** | Ningún prompt sale sin tu clic. Activado de fábrica |
| **Cola de prompts** | Hasta 10 en orden, cada uno después del informe anterior |
| **Modo automático** | Los prompts nuevos se ejecutan solos en el chat elegido. Desactivado de fábrica |
| **Nunca dos veces** | Una versión ya enviada o ejecutada se bloquea, con aviso |
| **Modo Relevo** | Un programa y un modelo para crear, otro para ejecutar, otro para revisar |
| **Quién hizo cada etapa** | Programa, fecha y el modelo que respondió de verdad |
| **Avisos por voz** | Inicio, fin y fallos, en español, portugués o inglés |
| **Git local** | En proyectos nuevos, guarda cada versión en tu ordenador. Nunca la envía |

### Decisiones con un clic

Cuando un informe trae una pregunta, aparece con botones en el panel y encima del cuadro de mensaje. Si respondes en un lugar, desaparece de los otros. Si la misma pregunta vuelve, **Déjà vu** muestra lo que ya respondiste.

<p align="center"><img src="docs/img/decisao-es.png" alt="Tarjetas Esperándote y Déjà vu" width="100%"></p>

### Seis diseños de pantalla

El icono de la paleta cambia el diseño. Tu elección se guarda.

<p align="center"><img src="docs/img/telas-es.png" alt="Los seis diseños de la pantalla principal" width="100%"></p>

### Copia de seguridad

El bloque Copia de seguridad solo aparece con Sincronia, un programa aparte que no viene en este paquete.

## Seguridad y privacidad

- El panel no usa internet y no cambia tus informes ni tus prompts.
- Los permisos de Claude Code y de OpenCode siguen valiendo. **OpenCode, de forma predeterminada, cambia archivos y ejecuta comandos sin preguntar.**
- **Cuidado con el automático sin confirmación:** cualquier programa que escriba en la carpeta `prompts` puede iniciar una ejecución.
- Si el archivo cambia después de aprobarlo, el envío se bloquea.
- Las contraseñas y claves en formatos conocidos aparecen como `[removido]`. No confíes solo en eso: evita secretos en los informes.

## Problemas comunes

| Problema | Qué hacer |
|---|---|
| El panel no aparece | Escribe `/YPanel`. Si el comando no existe, revisa `/plugin` |
| Actualicé y nada cambió | Escribe `/reload-plugins`, o cierra y abre el programa |
| No hay informes en la lista | Abre el chat en la carpeta del proyecto, no en una subcarpeta |
| Prompt "inválido" | La primera y la última línea deben ser iguales, con la versión del nombre del archivo |
| Se queda en "ejecutando" | Falta la línea de la versión en `INDEX.md` |
| Sin voz | Revisa el altavoz de arriba y las voces de Windows en tu idioma |

**Desinstalar:** `claude plugin uninstall ypanel-claude-code@ypanel`. En OpenCode, desactívalo en Configuración › Extensiones › Plugins. Los informes se quedan.

## Licencia

[MIT](LICENSE). Proyecto independiente, sin relación con Anthropic ni con OpenCode.

Voz generada por inteligencia artificial. Los mensajes de voz en español del panel usan el modelo Supertonic 3, de Supertone ([detalles, en portugués](vozes/ORIGEM.md)).
