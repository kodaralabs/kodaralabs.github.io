# KODARA Labs · Sitio web

Sitio para promocionar los servicios de KODARA Labs: páginas web, sistemas web, invitaciones digitales, software a la medida, videos publicitarios animados y micrositios de eventos.

Está hecho solo con HTML, CSS y JavaScript, sin librerías externas, así que funciona directo en GitHub Pages. Un pequeño script (`herramientas/construir.sh`) prepara la versión optimizada.

## Estructura

```
index.html                 Página principal: portada, servicios y un capítulo por público
                           (Negocios · Invitaciones · Empresas), proceso, calidad, planes,
                           preguntas y contacto
css/styles.css             Sistema de diseño: tokens (colores, tipografía, radios) y componentes
css/chatbot.css            Estilos del asistente "Kodi"
css/fonts.css              Fuentes propias (Inter y Space Grotesk)
js/main.js                 CONFIG (WhatsApp/correo), menú, apariciones, formulario e invitación
js/pro.js                  Demos en dispositivos, videos, anillos, visor y botón flotante
js/chatbot.js              Asistente "Kodi" (se descarga solo cuando alguien lo abre)
js/app.js                  Generado: main.js + pro.js compactados (no editar)
herramientas/construir.sh  Incrusta el CSS en index.html y genera js/app.js
assets/                    Logotipo, favicon, fuentes, imagen para compartir (og-kodara.jpg)
                           y capturas de trabajos
demos/                     Demos funcionales (ficticias) que se muestran en el portafolio
  restaurante.html           Landing publicitaria "Brasa & Leña"
  punto-de-venta.html        Sistema POS "Café Aurora"  (?demo=1 llena el ticket)
  invitacion.html            Boda premium "Sofía & Alejandro" (?abierta=1 salta el sobre)
  tienda.html                Tienda en línea "NOVA"
  demo-badge.js              Etiqueta "Demo por KODARA Labs → Quiero uno así" (con data-real dice "Proyecto real")
trabajos/                  Trabajos reales con nombres y datos cambiados por privacidad
videos/index.html          Estudio de videos animados (ver y descargar en MP4/WebM)
redes-sociales/            Imágenes publicitarias (PNG) y plantillas editables (HTML)
.nojekyll                  Le indica a GitHub Pages que publique los archivos tal cual
```

## Si editas estilos o scripts (importante)

Para que la página cargue rápido (PageSpeed en verde), el CSS va incrustado dentro de `index.html` y los scripts se unen en `js/app.js`. Edita siempre los archivos originales (`css/*.css`, `js/main.js`, `js/pro.js`, `js/chatbot.js`) y luego ejecuta en Git Bash, desde la carpeta del proyecto:

```bash
bash herramientas/construir.sh
```

## Videos publicitarios

Abre `videos/index.html` en Chrome o Edge, elige el video y el formato (vertical 9:16 o cuadrado 1:1) y presiona **Descargar video**. La grabación tarda lo mismo que el video (unos 15 s); deja la pestaña abierta y visible mientras graba.

## 1. Configura tus datos (importante)

Abre `js/main.js` y edita el bloque `CONFIG` del inicio:

```js
const CONFIG = {
  whatsapp: "525653491725",           // 52 + número a 10 dígitos, solo números
  email: "",                          // pon tu correo o déjalo vacío para ocultarlo
  mensajeWhatsApp: "¡Hola KODARA Labs! Me interesa cotizar un proyecto.",
};
```

El formulario de contacto, el botón flotante y los enlaces de WhatsApp usan esos datos. Cada botón de WhatsApp lleva su propio mensaje en el atributo `data-wa` del HTML, así sabes desde qué parte de la página te escriben.

## 2. Publícalo en GitHub Pages

1. Crea una cuenta u organización en GitHub, por ejemplo `kodaralabs`.
2. Crea un repositorio **público** llamado exactamente `kodaralabs.github.io` (tu usuario + `.github.io`).
3. Sube el contenido de esta carpeta, ya sea arrastrando los archivos en la web de GitHub o con estos comandos:
   ```bash
   git init
   git add .
   git commit -m "Sitio KODARA Labs"
   git branch -M main
   git remote add origin https://github.com/kodaralabs/kodaralabs.github.io.git
   git push -u origin main
   ```
4. En el repositorio entra a **Settings → Pages**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`.
5. Unos minutos después el sitio estará en `https://kodaralabs.github.io`.

### Dominio propio (opcional)

Si compras `kodaralabs.com` o `kodara.mx`, agrégalo en **Settings → Pages → Custom domain** y configura los registros DNS que GitHub te indique.

## Personalización rápida

- **Colores:** cambia los tokens al inicio de `css/styles.css` (`--accent` es el violeta de botones y enlaces; `--grad` solo se usa en el logotipo y la frase destacada de la portada).
- **Textos:** todo está en `index.html`, organizado por secciones con comentarios.
- **Demo de invitación:** los nombres, fechas y lugares están en `js/main.js`, en el objeto `themes`.
