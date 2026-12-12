// =========================================================
// CAZA SLIMES - SOLUCIÓN COMPLETA (no la mires hasta intentarlo)
// =========================================================

// ---------- CONFIGURACIÓN ----------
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

// ---------- ESTADO ----------
const estado = {
  puntos: 0, tiempo: DURACION, combo: 0, mejorCombo: 0,
  record: Number(localStorage.getItem(CLAVE_RECORD)) || 0,
  dificultad: "normal", activo: false, pausado: false,
  temporizador: null, aparicion: null,
};
const ocultadores = [];   // un setTimeout por hoyo
const ocupados = [];      // qué tipo hay en cada hoyo (o null)

// ---------- PASO 1: seleccionar elementos ----------
const hud = document.getElementById("hud");
const barraTiempo = document.getElementById("barra-tiempo");
const tablero = document.getElementById("tablero");
const controles = document.getElementById("controles");
const efectos = document.getElementById("efectos");
const pantalla = document.getElementById("pantalla");
const martillo = document.getElementById("cursor-martillo");
const ui = {}; // aquí guardaremos los elementos que creemos con JS

// ---------- PASO 2: construir la interfaz ----------
function crearTablero() {
  tablero.innerHTML = "";
  TECLAS.forEach((tecla, i) => {
    const hoyo = document.createElement("div");
    hoyo.className = "hoyo";
    hoyo.dataset.indice = i;

    const etiqueta = document.createElement("span");
    etiqueta.className = "tecla";
    etiqueta.textContent = tecla.toUpperCase();

    const bicho = document.createElement("div");
    bicho.className = "bicho";

    hoyo.append(bicho, etiqueta);
    tablero.appendChild(hoyo);
    ocupados[i] = null;
  });
}

function crearStat(nombre, etiqueta) {
  const caja = document.createElement("div");
  caja.className = "stat";
  const small = document.createElement("small");
  small.textContent = etiqueta;
  const strong = document.createElement("strong");
  strong.textContent = "0";
  caja.append(small, strong);
  hud.appendChild(caja);
  ui[nombre] = { caja, valor: strong };
}

function crearHUD() {
  crearStat("puntos", "Puntos");
  crearStat("combo", "Combo");
  crearStat("record", "Récord");
  crearStat("tiempo", "Tiempo");

  ui.relleno = document.createElement("div");
  ui.relleno.className = "barra-relleno";
  barraTiempo.appendChild(ui.relleno);
}

function crearControles() {
  ui.selectDificultad = document.createElement("select");
  for (const clave in DIFICULTADES) {
    const opcion = document.createElement("option");
    opcion.value = clave;
    opcion.textContent = DIFICULTADES[clave].etiqueta;
    if (clave === estado.dificultad) opcion.selected = true;
    ui.selectDificultad.appendChild(opcion);
  }
  ui.btnPausa = document.createElement("button");
  ui.btnPausa.textContent = "⏸ Pausa";
  ui.btnReiniciar = document.createElement("button");
  ui.btnReiniciar.textContent = "🔄 Reiniciar";
  controles.append(ui.selectDificultad, ui.btnPausa, ui.btnReiniciar);
}

// ---------- PASO 3: actualizar HUD ----------
function multiplicador() {
  return Math.min(5, 1 + Math.floor(estado.combo / 5));
}

function animarStat(stat) {
  stat.valor.classList.remove("subir");
  void stat.valor.offsetWidth; // reinicia la animación
  stat.valor.classList.add("subir");
}

function actualizarStat(stat, texto) {
  if (stat.valor.textContent !== String(texto)) {
    stat.valor.textContent = texto;
    animarStat(stat);
  }
}

function actualizarHUD() {
  actualizarStat(ui.puntos, estado.puntos);
  actualizarStat(ui.combo, "x" + multiplicador());
  actualizarStat(ui.record, Math.max(estado.record, estado.puntos));
  actualizarStat(ui.tiempo, estado.tiempo + "s");
  ui.combo.caja.classList.toggle("fuego", multiplicador() >= 2);
  ui.relleno.style.width = (estado.tiempo / DURACION) * 100 + "%";
  ui.relleno.classList.toggle("urgente", estado.tiempo <= 5);
}

// ---------- PASO 4: pantallas (inicio / pausa / fin) ----------
function mostrarPantalla(titulo, texto, textoBoton, accion) {
  pantalla.innerHTML = "";
  const tarjeta = document.createElement("div");
  tarjeta.className = "tarjeta-pantalla";
  const h2 = document.createElement("h2");
  h2.textContent = titulo;
  const p = document.createElement("p");
  p.textContent = texto;
  const boton = document.createElement("button");
  boton.textContent = textoBoton;
  boton.addEventListener("click", () => { ocultarPantalla(); accion(); });
  tarjeta.append(h2, p, boton);
  pantalla.appendChild(tarjeta);
  requestAnimationFrame(() => pantalla.classList.add("visible"));
}

function ocultarPantalla() {
  pantalla.classList.remove("visible");
}

// ---------- PASO 5: bichos ----------
function elegirTipo() {
  const total = Object.values(TIPOS).reduce((suma, t) => suma + t.peso, 0);
  let azar = Math.random() * total;
  for (const nombre in TIPOS) {
    azar -= TIPOS[nombre].peso;
    if (azar <= 0) return nombre;
  }
  return "slime";
}

function bichoDe(indice) {
  return tablero.children[indice].querySelector(".bicho");
}

function mostrarBicho() {
  const libres = ocupados.map((t, i) => (t === null ? i : -1)).filter((i) => i >= 0);
  if (libres.length === 0) return;
  const indice = libres[Math.floor(Math.random() * libres.length)];
  const tipo = elegirTipo();
  const bicho = bichoDe(indice);

  bicho.textContent = TIPOS[tipo].emoji;
  bicho.className = "bicho " + tipo + " visible";
  ocupados[indice] = tipo;

  ocultadores[indice] = setTimeout(() => {
    if (tipo === "slime" || tipo === "dorado") perderCombo(); // se escapó
    ocultarBicho(indice);
  }, DIFICULTADES[estado.dificultad].visible);
}

function ocultarBicho(indice) {
  clearTimeout(ocultadores[indice]);
  bichoDe(indice).className = "bicho";
  ocupados[indice] = null;
}

function ocultarTodos() {
  for (let i = 0; i < TECLAS.length; i++) ocultarBicho(i);
}

function programarAparicion() {
  const base = DIFICULTADES[estado.dificultad].intervalo;
  const aceleracion = 0.5 + 0.5 * (estado.tiempo / DURACION); // más rápido al final
  const espera = base * aceleracion * (0.7 + Math.random() * 0.6);
  estado.aparicion = setTimeout(() => {
    mostrarBicho();
    programarAparicion();
  }, espera);
}

// ---------- PASO 6: golpear ----------
function perderCombo() {
  estado.combo = 0;
  actualizarHUD();
}

function crearFlotante(texto, clase, hoyo) {
  const caja = hoyo.getBoundingClientRect();
  const span = document.createElement("span");
  span.className = "flotante " + clase;
  span.textContent = texto;
  span.style.left = caja.left + caja.width / 2 + "px";
  span.style.top = caja.top + caja.height / 3 + "px";
  span.addEventListener("animationend", () => span.remove());
  efectos.appendChild(span);
}

function explotar() {
  document.body.classList.add("temblor", "destello");
  document.body.addEventListener("animationend", () => {
    document.body.classList.remove("temblor", "destello");
  }, { once: true });
}

function golpear(indice) {
  if (!estado.activo || estado.pausado) return;
  const hoyo = tablero.children[indice];
  const tipo = ocupados[indice];

  if (tipo === null) { // hoyo vacío = fallo
    hoyo.classList.add("fallo");
    hoyo.addEventListener("animationend", () => hoyo.classList.remove("fallo"), { once: true });
    perderCombo();
    return;
  }

  const bicho = bichoDe(indice);
  clearTimeout(ocultadores[indice]);
  ocupados[indice] = "golpeado"; // evita golpearlo dos veces
  bicho.classList.add("golpeado");
  bicho.addEventListener("animationend", () => ocultarBicho(indice), { once: true });

  if (tipo === "bomba") {
    estado.puntos = Math.max(0, estado.puntos + TIPOS.bomba.puntos);
    estado.tiempo = Math.max(0, estado.tiempo - 3);
    estado.combo = 0;
    crearFlotante(TIPOS.bomba.puntos + " y -3s", "malo", hoyo);
    explotar();
  } else if (tipo === "slime" || tipo === "dorado") {
    estado.combo++;
    estado.mejorCombo = Math.max(estado.mejorCombo, estado.combo);
    const ganados = TIPOS[tipo].puntos * multiplicador();
    estado.puntos += ganados;
    crearFlotante("+" + ganados, tipo === "dorado" ? "oro" : "bueno", hoyo);
  }
  actualizarHUD();
  if (estado.tiempo <= 0) finalizarJuego();
}

// ---------- PASO 7: ciclo del juego ----------
function tic() {
  estado.tiempo--;
  actualizarHUD();
  if (estado.tiempo <= 0) finalizarJuego();
}

function iniciarJuego() {
  Object.assign(estado, { puntos: 0, tiempo: DURACION, combo: 0, mejorCombo: 0, activo: true, pausado: false });
  ocultarTodos();
  actualizarHUD();
  clearInterval(estado.temporizador);
  clearTimeout(estado.aparicion);
  estado.temporizador = setInterval(tic, 1000);
  programarAparicion();
}

function detenerRelojes() {
  clearInterval(estado.temporizador);
  clearTimeout(estado.aparicion);
}

function alternarPausa() {
  if (!estado.activo) return;
  if (estado.pausado) {
    estado.pausado = false;
    ocultarPantalla();
    estado.temporizador = setInterval(tic, 1000);
    programarAparicion();
  } else {
    estado.pausado = true;
    detenerRelojes();
    ocultarTodos();
    mostrarPantalla("⏸ Pausa", "Respira un segundo.", "▶ Continuar", alternarPausa);
  }
}

function finalizarJuego() {
  if (!estado.activo) return;
  estado.activo = false;
  detenerRelojes();
  ocultarTodos();
  const nuevoRecord = estado.puntos > estado.record;
  if (nuevoRecord) {
    estado.record = estado.puntos;
    localStorage.setItem(CLAVE_RECORD, estado.record);
  }
  actualizarHUD();
  mostrarPantalla(
    nuevoRecord ? "🏆 ¡Nuevo récord!" : "⏰ ¡Se acabó el tiempo!",
    `Puntos: ${estado.puntos}\nMejor combo: ${estado.mejorCombo}\nRécord: ${estado.record}`,
    "🔁 Jugar otra vez",
    iniciarJuego
  );
}

// ---------- PASO 8: eventos del usuario ----------
function conectarEventos() {
  // clic en un hoyo (delegación de eventos)
  tablero.addEventListener("click", (e) => {
    const hoyo = e.target.closest(".hoyo");
    if (hoyo) golpear(Number(hoyo.dataset.indice));
  });

  // teclado: Q W E A S D Z X C golpean, Espacio pausa
  document.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const tecla = e.key.toLowerCase();
    if (TECLAS.includes(tecla)) golpear(TECLAS.indexOf(tecla));
    if (e.code === "Space") { e.preventDefault(); alternarPausa(); }
  });

  // martillo que sigue al mouse
  document.addEventListener("mousemove", (e) => {
    martillo.style.left = e.clientX + "px";
    martillo.style.top = e.clientY + "px";
  });
  document.addEventListener("mousedown", () => martillo.classList.add("golpe"));
  document.addEventListener("mouseup", () => martillo.classList.remove("golpe"));

  // dificultad
  ui.selectDificultad.addEventListener("change", () => {
    estado.dificultad = ui.selectDificultad.value;
    iniciarJuego();
  });

  ui.btnPausa.addEventListener("click", alternarPausa);
  ui.btnReiniciar.addEventListener("click", iniciarJuego);

  // pausa automática si cambias de pestaña
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && estado.activo && !estado.pausado) alternarPausa();
  });

  // sin menú contextual sobre el tablero
  tablero.addEventListener("contextmenu", (e) => e.preventDefault());
}

// ---------- ARRANQUE ----------
function iniciar() {
  crearTablero();
  crearHUD();
  crearControles();
  actualizarHUD();
  conectarEventos();
  mostrarPantalla(
    "👾 Caza Slimes",
    "👾 +10   🌟 +50   💣 -30 y -3s\nEncadena golpes para subir el combo.",
    "▶ ¡Jugar!",
    iniciarJuego
  );
}

iniciar();
