# STRAJA

[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · **Español** · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md)

<p align="center"><img src="docs/logo.svg" width="160" alt="STRAJA"></p>

> **Un escudo contra los agentes de IA que leen tu teléfono**

_Version: 2.0.1 · 2026-12-11_

STRAJA te muestra qué apps pueden leer tus notificaciones, tu pantalla, tus fotos y tus SMS, te avisa cuando una nueva obtiene acceso y te lleva a la pantalla exacta de ajustes para retirarlo. Sin conexión, sin cuentas, sin permiso de Internet.

**[Descargar APK (Android)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-android.apk) · [Descargar IPA (iPhone, sin firmar)](https://github.com/chiuta/STRAJA/releases/latest/download/STRAJA-ios-unsigned.ipa) · [Código en GitHub](https://github.com/chiuta/STRAJA)**

> **Limitación: auditoría solo en Android.** La auditoría de apps (acceso a notificaciones, accesibilidad, permisos) solo funciona en Android. En iPhone, iOS oculta los permisos de otras apps: STRAJA ofrece solo la guía, un registro manual y recordatorios, sin auditoría automática. El IPA no está firmado ni verificado en iPhone reales.

<p align="center"><img src="docs/media/es-home.webp" width="190"> <img src="docs/media/es-apps.webp" width="190"> <img src="docs/media/es-monitor.webp" width="190"> <img src="docs/media/es-guide.webp" width="190"></p>

## Por qué existe STRAJA

En noviembre de 2026 un artículo de prensa advertía de que los agentes de IA con los permisos adecuados pueden leer lo que aparece en el teléfono: mensajes de apps cifradas, fotos, notificaciones. El cifrado no está roto; el contenido se lee cuando se muestra. STRAJA convierte esa advertencia en algo que puedes comprobar y corregir.

## Las cuatro vías de acceso

1. **Notificaciones** — Un oyente de notificaciones ve cada mensaje en el instante en que se muestra, sea cual sea la app.
2. **Accesibilidad** — Un servicio de accesibilidad puede leer toda la pantalla y tocar por ti.
3. **Asistente digital** — El asistente predeterminado puede recibir el texto de la pantalla o una captura.
4. **Fotos y SMS** — Los permisos de medios, almacenamiento y SMS exponen tu galería y tus mensajes.

## Funciones

- **Auditoría de accesos (Android)** — Lista las apps con acceso a notificaciones, servicios de accesibilidad, rol de asistente y permisos de medios/SMS, con una puntuación de riesgo por app y para todo el teléfono.
- **Monitor en segundo plano** — Una comprobación periódica compara el teléfono con una referencia y te avisa de cada acceso nuevo. Nada sale del teléfono.
- **Un toque hasta la pantalla correcta** — Abre la página exacta de ajustes del sistema para retirar un acceso; nunca cambia nada en silencio.
- **Acceso temporal** — Concede acceso para una tarea y recibe un recordatorio para retirarlo a los 15 minutos, 1 hora, 4 horas o un día.
- **Guía de protección** — Una lista de 12 puntos del artículo, recordatorio semanal, seguridad de pantalla de Signal y un mensaje para tus contactos.
- **Privada por diseño** — Sin permiso INTERNET, sin copia de seguridad, capturas de la propia app bloqueadas, 8 idiomas, temas claro y oscuro.
- **Versión nueva, solo cuando usted lo pide** — Un botón de Ajustes abre en el navegador la página de versiones en github.com; GitHub ve entonces su dirección IP. STRAJA no hace ninguna petición de red y sigue sin el permiso INTERNET.

### Novedades de la 2.0: pruebas, no solo inventario

- **Una auditoría más amplia** — Los teclados de terceros son una quinta vía de acceso. Las apps que se comportan como agentes se señalan aunque su nombre sea desconocido, y el acceso sin revisar durante 90 días se marca como caducado.
- **El señuelo** — Una notificación falsa de mensaje. Si se descarta, se abre o recibe respuesta con la pantalla apagada, actuó un programa. Los agentes que solo leen no dejan rastro, y la app lo dice.
- **El espejo y el testigo de captura** — Una pantalla de prueba cuenta cuántas veces un programa pide su contenido; un indicador detecta cuándo la pantalla de la app es capturada o grabada (Android 14/15+).
- **Prueba del blindaje y registro de exposición** — Tras ocultar el contenido de los mensajes en las notificaciones, una palabra de prueba muestra si de verdad funcionó. Un registro opcional cuenta cuántas notificaciones podían leer otros programas. Solo números, nunca texto.
- **Cuarentena del agente y guardia mutua** — Traslado guiado de una app de IA al Espacio privado, verificado con un nuevo análisis. Un código QR generado sin conexión resume la exposición del teléfono para la persona con la que va a hablar.
- **Retirada directa y auditoría desde capturas** — Con Shizuku (opcional, experimental) STRAJA retira ella misma el acceso y el acceso temporal termina automáticamente. En iPhone, el registro se rellena a partir de capturas de los ajustes de privacidad, leídas en el dispositivo.

## Inicio rápido

1. Descarga el APK (Android) o el IPA sin firmar (iPhone, para instalar con AltStore o Sideloadly) de la última versión.
2. Abre STRAJA y toca Analizar ahora (Android) o abre la Guía (iPhone).
3. Abre la lista de apps, toca una y sigue el botón para retirar lo que no necesita.
4. Activa el monitor y el recordatorio semanal.

_El archivo para iPhone no está firmado con un certificado de desarrollador de Apple; las herramientas de instalación lo firman con tu propio Apple ID._

## Límites honestos

- STRAJA no puede detener a un agente. Android e iOS no permiten que una app retire el acceso de otra; muestra, avisa y te lleva a la pantalla correcta.
- No puede bloquear las capturas hechas por otras apps. Solo su propia pantalla está protegida.
- iPhone: iOS oculta los permisos de otras apps, así que no hay auditoría, solo la guía, un registro manual y recordatorios.
- La lista de agentes de IA conocidos es orientativa. Marca a mano lo que falte.

## Compilación

Requiere Node 24 o posterior y JDK 21. Ejecuta npm install, npm test y luego npx cap sync. El flujo de GitHub Actions construye el APK firmado y el IPA sin firmar y los adjunta a cada etiqueta v*. Las versiones solo se publican si los secretos de firma de Android están configurados; sin ellos solo compila y prueba.

## Privacidad

Sin analítica, sin servidores, sin cuentas y sin permiso INTERNET: la app no puede enviar nada al exterior. Todo lo que muestra se queda en el teléfono y la copia de seguridad de Android está desactivada.

## Documentación

- [Registro de cambios](CHANGELOG.md)
- [Código fuente](https://github.com/chiuta/STRAJA)
- [Versiones](https://github.com/chiuta/STRAJA/releases)
- [Site](https://straja.chiuta.ro/)

## Apoya el proyecto

STRAJA es gratuita y trade-free. Si te sirve, puedes invitar un café al autor: <https://buymeacoffee.com/echo.of.the.strings>

## Licencia

Apache-2.0 © Alexandru‑Ionuț Chiuță (Alexio).
