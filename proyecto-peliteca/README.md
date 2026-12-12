# 🎬 Peliteca

Explora, busca y guarda tus películas favoritas con datos reales de [TMDB](https://www.themoviedb.org). Proyecto de portafolio en **HTML, CSS y JavaScript puro** (sin frameworks ni build).

## ✨ Características

- 🔎 **Búsqueda** con *debounce* y cancelación de peticiones obsoletas (`AbortController`).
- 🎭 **Filtros** por género y orden (populares, mejor valoradas, estrenos, recaudación).
- 📄 **Paginación** con elipsis (`1 … 4 5 [6] 7 8 … 500`).
- ❤ **Favoritos** persistentes en `localStorage`, con contador y vista propia.
- 🎞️ **Detalle** en `<dialog>` nativo: sinopsis, reparto, director, tráiler de YouTube y películas similares.
- 🔗 **Estado en la URL** (`#q=matrix&p=2&m=603`): se puede compartir y el botón "atrás" funciona.
- 🌓 Tema claro/oscuro, esqueletos de carga, estados de error/vacío, atajo `/` para buscar.
- ♿ Accesible: foco visible, `aria-*`, navegación por teclado, `prefers-reduced-motion`.
- 📱 Responsive.

## 🚀 Cómo ejecutarlo

1. Consigue tu **API Key (v3)** gratis: crea cuenta en TMDB → Configuración → API.
2. Pégala en `js/config.js` (`API_KEY`) **o déjala vacía**: la app te la pedirá y la guardará solo en tu navegador.
3. Sirve la carpeta con un servidor local (los módulos ES no funcionan con doble clic):
   ```bash
   cd proyecto-peliteca
   python3 -m http.server 8000
   ```
   y abre http://localhost:8000 (o usa la extensión *Live Server* de VS Code).

> ⚠️ Una API key en el frontend es visible para cualquiera. Para un demo público déjala vacía en el repo (o usa una clave que puedas regenerar).

## 🗂️ Estructura

```
index.html
css/styles.css        Variables de tema, grid, componentes, responsive
js/config.js          API key y URLs
js/api.js             Único lugar con fetch (manejo de errores, caché de géneros)
js/favoritos.js       Lectura/escritura en localStorage
js/ui.js              Funciones que construyen el DOM (sin estado)
js/utils.js           el(), debounce(), formateadores
js/main.js            Estado (URL), eventos y coordinación
```

## 🧠 Decisiones técnicas

- **Separación de capas:** `api` (datos) → `main` (estado y eventos) → `ui` (render).
- **DOM seguro:** se construye con `createElement`/`textContent`, nunca con `innerHTML` y datos externos.
- **URL como fuente de verdad:** cada acción cambia el hash y un único `hashchange` renderiza.
- **Peticiones cancelables:** si escribes rápido o cambias de página, la petición anterior se aborta.

## 🔭 Ideas para seguir

- Scroll infinito con `IntersectionObserver`.
- Caché de respuestas en `sessionStorage`.
- Pruebas unitarias de `favoritos.js` y `utils.js`.
- Desplegar en GitHub Pages.

---
Este producto utiliza la API de TMDB pero no está avalado ni certificado por TMDB.
