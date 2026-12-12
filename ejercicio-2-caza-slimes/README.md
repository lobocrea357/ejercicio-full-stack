# 👾 Ejercicio 2: Caza Slimes (HTML + CSS + JS)

Un minijuego tipo *Whack-a-mole*: aparecen bichos en un tablero de 3×3 y debes golpearlos con el mouse **o con el teclado** antes de que se escondan. Cuidado con las bombas 💣.

Este ejercicio trabaja principalmente **eventos** (`click`, `keydown`, `mousemove`, `mousedown/up`, `change`, `animationend`, `visibilitychange`, `contextmenu`) y **funciones** (organizar la lógica en piezas pequeñas que se llaman entre sí).

## 🧩 Cómo está repartido el trabajo

| Archivo | Estado | Qué hacer |
| :--- | :--- | :--- |
| `index.html` | ✅ Solo contenedores vacíos | No lo modifiques. **Todo el contenido se crea con JS.** |
| `styles.css` | ✅ Terminado | Solo efectos complejos (animaciones, sombras, gradientes). Léelo para saber qué clases debes poner/quitar desde JS. |
| `app.js` | 🔴 Tu trabajo | Seguir los pasos 1 al 9 comentados dentro del archivo. |
| `solucion/` | 🔒 | Versión completa. Úsala solo si te trabas. |

> El CSS ya trae comentarios `/* JS: ... */` que te dicen exactamente qué clase agregar y cuándo.

## 🎮 Reglas del juego

- 30 segundos en el reloj.
- 👾 Slime: **+10** · 🌟 Dorado: **+50** · 💣 Bomba: **-30 puntos y -3 segundos**.
- Cada 5 golpes seguidos sube el multiplicador del combo (máx. x5).
- Fallar (clic en un hoyo vacío) o dejar escapar un bicho rompe el combo.
- Teclas: `Q W E / A S D / Z X C` golpean cada hoyo · `Espacio` pausa.
- El récord se guarda en `localStorage`.

## ✅ Pasos

- [ ] **1. Seleccionar elementos** del DOM.
- [ ] **2. Construir la interfaz** con `createElement`: tablero, HUD y controles.
- [ ] **3. `actualizarHUD()`**: puntos, combo, récord, tiempo y barra.
- [ ] **4. Pantallas** de inicio/pausa/fin con `mostrarPantalla()`.
- [ ] **5. Bichos**: aparición aleatoria con `setTimeout` recursivo.
- [ ] **6. `golpear()`**: puntos, combo, bomba, textos flotantes.
- [ ] **7. Ciclo del juego**: `iniciarJuego`, `tic`, `alternarPausa`, `finalizarJuego`.
- [ ] **8. Eventos** del mouse, teclado, select y pestaña.
- [ ] **9. Arranque** con `iniciar()`.

Cada paso está explicado en `app.js`. Prueba al terminar cada uno (`F12` → Console).

## 📏 Reglas

1. No modifiques `index.html` ni `styles.css`.
2. JavaScript puro, sin librerías.
3. Cada tarea en su propia función pequeña.

## 💡 Tips

- Para reiniciar una animación CSS: quita la clase, lee `elemento.offsetWidth` y vuélvela a poner.
- `{ once: true }` en `addEventListener` hace que el evento se ejecute una sola vez.
- Si algo no se ve, inspecciona el elemento y confirma que tenga las clases que pide el CSS.

¡A cazar! 🔨
