# Español con María

App web instalable en el iPhone (PWA) para que una hablante de portugués aprenda español con clases cortas, conversación por voz y correcciones amables.

## Qué hace

Cada clase dura unos 12 minutos y tiene 4 partes:

1. **Palabras**: 8 tarjetas con audio en español y la traducción al portugués.
2. **Trampa del portugués**: un error típico (por ejemplo, "tiene" en vez de "hay") con un mini ejercicio.
3. **Conversación**: un diálogo guiado. María habla (micrófono) o escribe, y la app responde en voz alta y corrige con amabilidad, una cosa a la vez.
4. **Cierre**: una frase para usar ese mismo día con Jaime.

La pantalla **Mi avance** muestra días practicados, racha, palabras vistas, conversaciones y los errores más repetidos de la semana. Todo se guarda solo en el iPhone.

El prototipo trae 3 unidades (1, 4 y 6) del plan de 12 unidades.

## Cómo está organizado

| Carpeta / archivo | Qué contiene |
| --- | --- |
| `index.html`, `css/styles.css` | La página y su diseño |
| `js/app.js` | Las pantallas y el flujo de cada clase |
| `js/content/units.js` | **El contenido de las clases.** Para agregar una unidad, copia una y cambia el texto |
| `js/engine/corrections.js` | Las reglas que detectan errores típicos de lusohablantes |
| `js/engine/scripted.js` | Motor de conversación con guiones (el que se usa hoy) |
| `js/engine/claude.js` | Motor con Claude, preparado pero **no activo** |
| `js/speech.js` | Voz: hablar y escuchar (Web Speech API de Safari) |
| `js/progress.js` | Progreso guardado en el iPhone |
| `sw.js`, `manifest.webmanifest`, `icons/` | Lo que la hace instalable y usable sin internet |
| `tests/` | Pruebas automáticas |

No usa frameworks ni pasos de compilación: son archivos que el navegador lee tal cual.

## Probarlo en el computador

```bash
python3 -m http.server 8000
# abre http://localhost:8000
npm test   # corre las pruebas (necesita Node 20 o más)
```

## Publicarlo para instalarlo en el iPhone

El iPhone necesita que la app esté en una dirección `https://`. La opción más simple es **GitHub Pages**:

1. En el repositorio: **Settings → Pages → Source: Deploy from a branch → `main` / `(root)`**.
2. Espera 1 o 2 minutos. La dirección será `https://<tu-usuario>.github.io/espanol-maria/`.

Ojo: GitHub Pages en un repositorio **privado** requiere un plan pago (GitHub Pro). Alternativas: hacer el repositorio público (no contiene claves ni datos personales) o publicar gratis en Netlify o Cloudflare Pages.

**Instalar en el iPhone de María:** abrir la dirección en **Safari** → botón **Compartir** → **Agregar a pantalla de inicio**.

## Si no se escucha la voz o suena robótica

- **Modo silencio:** en el iPhone, la voz de las páginas web no suena si el teléfono está en silencio (interruptor del costado). La app muestra un aviso si la voz no arranca.
- **Voces más naturales (gratis):** en el iPhone, Ajustes › Accesibilidad › Contenido leído › Voces › Español, y descargar una voz **Premium** o **Mejorada**. Luego, en la app, botón **🗣️ Voz** para elegirla. La app prefiere sola las voces de alta calidad si están instaladas.

## Voz neural pregrabada (voz chilena de Azure)

Safari en iPhone (iOS 18 o más) no deja que las páginas web usen las voces Mejoradas o Premium del teléfono. Por eso, las frases fijas de la app (palabras, ejemplos, trampas y diálogos) se graban una vez con una voz neural chilena (`es-CL-CatalinaNeural`) y se guardan en `audio/`. Lo que no está grabado, como las correcciones, se lee con la voz del iPhone.

- **Automático:** el workflow `Generar audio` (GitHub Actions) graba las frases nuevas cada vez que cambia el contenido en `main`. También se puede lanzar a mano: Actions › Generar audio › Run workflow.
- **Clave:** se guarda en Settings › Secrets and variables › Actions como `AZURE_SPEECH_KEY` y `AZURE_SPEECH_REGION`. Nunca va en el código.
- **Costo:** las 3 unidades actuales suman unos 3.400 caracteres. El plan gratis de Azure (F0) incluye 500.000 caracteres al mes.
- Para ver cuántos caracteres hay sin grabar nada: `node tools/generar-audio.mjs --contar`.
- Para usar otra voz, crea la variable `AZURE_VOICE` en Settings › Secrets and variables › Actions › Variables (por ejemplo, `es-CL-LorenzoNeural`).

## Limitaciones conocidas

- **Conversación con guiones:** entiende las respuestas esperadas de cada diálogo y los errores típicos, pero no frases muy libres. Tras 2 intentos, le da la respuesta a María y sigue, para que nunca se quede atascada.
- **Micrófono:** depende del reconocimiento de voz de Safari. No hay certeza de que funcione cuando la app está instalada en la pantalla de inicio. Si no funciona, María puede escribir o usar el dictado del teclado (🎤 del teclado del iPhone), que funciona siempre.
- **Pronunciación:** el reconocimiento de voz "arregla" lo que oye, así que la app no puede juzgar la pronunciación con precisión. Eso queda para las conversaciones con Jaime.

## Conectar Claude más adelante

El motor de conversación es intercambiable. Para usar Claude:

1. Crear un servidor pequeño (por ejemplo, un Cloudflare Worker) que guarde la clave de la API en secreto y cumpla el contrato descrito en `js/engine/claude.js`.
2. En `js/app.js`, cambiar `CONFIG_MOTOR` a `{ tipo: 'claude', endpoint: 'https://tu-servidor/conversar' }`.

**Nunca** pongas la clave de la API dentro de esta app: cualquiera puede leer el código de una página web. Si el servidor falla, la app vuelve sola al motor de guiones.
