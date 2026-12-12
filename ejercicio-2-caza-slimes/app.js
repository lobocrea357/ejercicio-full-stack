// =========================================================
// CAZA SLIMES - TU TRABAJO ES AQUÍ
// Sigue los pasos del README.md en orden y prueba cada uno.
// La solución está en /solucion (¡intenta sin mirarla!).
// =========================================================

console.log("app.js conectado correctamente");

// ---------- CONFIGURACIÓN (ya lista, solo úsala) ----------
const TECLAS = ["q", "w", "e", "a", "s", "d", "z", "x", "c"];
const DURACION = 30;
const CLAVE_RECORD = "caza-slimes-record";

const TIPOS = {
  slime:  { emoji: "👾", puntos: 10,  peso: 70 },
  dorado: { emoji: "🌟", puntos: 50,  peso: 15 },
  bomba:  { emoji: "💣", puntos: -30, peso: 15 },
};

const DIFICULTADES = {
  facil:   { etiqueta: "😊 Fácil",   intervalo: 1100, visible: 1400 },
  normal:  { etiqueta: "😎 Normal",  intervalo: 800,  visible: 1000 },
  dificil: { etiqueta: "🔥 Difícil", intervalo: 550,  visible: 700 },
};

// ---------- ESTADO (ya listo) ----------
const estado = {
  puntos: 0, tiempo: DURACION, combo: 0, mejorCombo: 0,
  record: Number(localStorage.getItem(CLAVE_RECORD)) || 0,
  dificultad: "normal", activo: false, pausado: false,
  temporizador: null, aparicion: null,
};
const ocultadores = []; // guarda el setTimeout de cada hoyo (índice 0 a 8)
const ocupados = [];    // qué tipo de bicho hay en cada hoyo (o null si está vacío)
const ui = {};          // aquí guardarás los elementos que crees con JS


// PASO 1 — Seleccionar los contenedores del HTML
// #hud, #barra-tiempo, #tablero, #controles, #efectos, #pantalla, #cursor-martillo


// PASO 2 — Construir la interfaz con createElement (el HTML está vacío)
// crearTablero(): 9 <div class="hoyo" data-indice="i"> y dentro:
//     <div class="bicho"></div> y <span class="tecla">Q</span> (la letra de TECLAS[i]).
//     Deja ocupados[i] = null.
// crearHUD(): 4 cajas <div class="stat"><small>Puntos</small><strong>0</strong></div>
//     (Puntos, Combo, Récord, Tiempo) dentro de #hud, y un <div class="barra-relleno">
//     dentro de #barra-tiempo. Guarda las referencias en el objeto ui.
// crearControles(): un <select> con una <option> por cada dificultad (usa for...in),
//     y dos <button>: "⏸ Pausa" y "🔄 Reiniciar".


// PASO 3 — actualizarHUD()
// - multiplicador(): 1 + Math.floor(combo / 5), máximo 5.
// - Muestra puntos, "x" + multiplicador, récord y tiempo en su <strong>.
// - Al cambiar un valor, reinicia la animación: quita y vuelve a poner la clase "subir"
//   (truco: lee elemento.offsetWidth entre las dos para forzar el reinicio).
// - Clase "fuego" en la caja del combo si multiplicador >= 2  (classList.toggle).
// - Ancho de .barra-relleno = tiempo / DURACION * 100 + "%". Clase "urgente" si tiempo <= 5.


// PASO 4 — mostrarPantalla(titulo, texto, textoBoton, accion) y ocultarPantalla()
// - Dentro de #pantalla crea: <div class="tarjeta-pantalla"><h2/><p/><button/></div>
// - Al hacer clic en el botón: ocultarPantalla() y luego ejecutar accion().
// - Mostrar = agregar clase "visible" a #pantalla (usa requestAnimationFrame para que
//   se vea la transición). Ocultar = quitarla.


// PASO 5 — Los bichos
// - elegirTipo(): sorteo con pesos (70/15/15) usando Math.random() y TIPOS.
// - mostrarBicho(): elige un hoyo LIBRE al azar, pon el emoji del tipo y
//   className = "bicho " + tipo + " visible". Guarda el tipo en ocupados[indice].
//   Con setTimeout, escóndelo después de DIFICULTADES[estado.dificultad].visible ms
//   (si era slime/dorado y se escapó, pierdes el combo).
// - ocultarBicho(indice): clearTimeout, className = "bicho", ocupados[indice] = null.
// - programarAparicion(): setTimeout recursivo (se llama a sí mismo). Espera
//   intervalo * (0.5 + 0.5 * tiempo/DURACION) * azar(0.7 a 1.3): ¡el juego se acelera!


// PASO 6 — golpear(indice)
// - Si el juego no está activo o está en pausa: return.
// - Hoyo vacío (null): clase "fallo" al hoyo (quítala con "animationend") y combo = 0.
// - Slime/dorado: combo++, puntos += TIPOS[tipo].puntos * multiplicador().
// - Bomba: -30 puntos (mínimo 0), -3 segundos, combo = 0 y llama a explotar().
// - Agrega la clase "golpeado" al bicho y ocúltalo cuando termine la animación (animationend).
// - crearFlotante(texto, clase, hoyo): <span class="flotante bueno|oro|malo"> dentro de
//   #efectos, posicionado con style.left/top usando hoyo.getBoundingClientRect().
//   Elimínalo con "animationend".
// - explotar(): clases "temblor" y "destello" en document.body (quítalas con animationend).
// - Al final: actualizarHUD() y, si el tiempo llegó a 0, finalizarJuego().


// PASO 7 — El ciclo del juego
// - tic(): tiempo--, actualizarHUD(), si llega a 0 → finalizarJuego().
// - iniciarJuego(): reinicia el estado, limpia relojes (clearInterval/clearTimeout),
//   setInterval(tic, 1000) y programarAparicion().
// - alternarPausa(): detiene o reanuda los relojes y muestra la pantalla de pausa.
// - finalizarJuego(): detiene todo, guarda el récord en localStorage si lo superaste y
//   muestra la pantalla final con puntos, mejor combo y récord.


// PASO 8 — Eventos del usuario (conectarEventos())
// - "click" en #tablero con delegación: e.target.closest(".hoyo") → golpear(Number(hoyo.dataset.indice)).
// - "keydown" en document: si la tecla (e.key.toLowerCase()) está en TECLAS → golpear(su índice).
//   Ignora e.repeat. Con la barra espaciadora (e.code === "Space") → alternarPausa().
// - "mousemove" en document: mueve #cursor-martillo con style.left/top (clientX / clientY).
// - "mousedown" / "mouseup": agrega / quita la clase "golpe" al martillo.
// - "change" en el <select>: cambia estado.dificultad y reinicia el juego.
// - "click" en Pausa y Reiniciar.
// - "visibilitychange": si cambias de pestaña, pausa el juego automáticamente.
// - "contextmenu" en #tablero: preventDefault().


// PASO 9 — Arranque
// Crea una función iniciar() que llame a crearTablero, crearHUD, crearControles,
// actualizarHUD, conectarEventos y muestre la pantalla de bienvenida con el botón "▶ ¡Jugar!".
// No olvides llamarla al final del archivo.


// ---------- RETOS EXTRA ----------
// ⭐ Sonidos con la Web Audio API (un "beep" distinto por tipo de bicho).
// ⭐ Un bicho "congelador" ❄️ que detiene el tiempo 3 segundos.
// ⭐ Modo oscuro/claro con un botón y la clase en <body>.
// ⭐ Mostrar los 5 mejores puntajes guardados en localStorage.
