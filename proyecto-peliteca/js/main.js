// Punto de entrada: maneja el estado (guardado en la URL), los eventos y coordina api + ui.
import {
  obtenerGeneros, explorarPeliculas, buscarPeliculas, obtenerDetalle,
  guardarClave, obtenerClave, ErrorApi, MAX_PAGINAS,
} from "./api.js";
import { listarFavoritos, esFavorita, alternarFavorita } from "./favoritos.js";
import {
  renderGrilla, renderEsqueletos, renderPaginacion, renderMensaje,
  renderPedirClave, renderDetalle, renderDetalleCargando,
} from "./ui.js";
import { debounce } from "./utils.js";

const $ = (selector) => document.querySelector(selector);
const dom = {
  buscador: $("#buscador"), input: $("#input-busqueda"),
  genero: $("#select-genero"), orden: $("#select-orden"),
  filtros: $("#filtros"), notaFiltros: $("#nota-filtros"),
  titulo: $("#titulo-seccion"), estado: $("#estado"), grilla: $("#grilla"), paginacion: $("#paginacion"),
  btnExplorar: $("#btn-explorar"), btnFavoritos: $("#btn-favoritos"), contadorFav: $("#contador-fav"),
  btnTema: $("#btn-tema"), detalle: $("#detalle"),
};

// ---------- Estado en la URL (#q=matrix&p=2&m=603) → se puede compartir y funciona el botón "atrás" ----------
const POR_DEFECTO = { query: "", genre: "", sort: "popularity.desc", page: 1, view: "explorar", movie: "" };

function leerHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  return {
    query: p.get("q") || "", genre: p.get("g") || "", sort: p.get("s") || POR_DEFECTO.sort,
    page: Math.min(MAX_PAGINAS, Math.max(1, Number(p.get("p")) || 1)),
    view: p.get("v") === "fav" ? "fav" : "explorar", movie: p.get("m") || "",
  };
}

function navegar(cambios) {
  const e = { ...leerHash(), ...cambios };
  const p = new URLSearchParams();
  if (e.query) p.set("q", e.query);
  if (e.genre) p.set("g", e.genre);
  if (e.sort !== POR_DEFECTO.sort) p.set("s", e.sort);
  if (e.page > 1) p.set("p", e.page);
  if (e.view === "fav") p.set("v", "fav");
  if (e.movie) p.set("m", e.movie);
  location.hash = p.toString();
}

// Películas visibles / abierta: necesarias para guardarlas como favoritas
const peliculasEnPantalla = new Map();
let peliculaDetalleActual = null;

// ---------- Listado ----------
let controlLista = null; // AbortController de la petición en curso
let claveListaActual = "";

async function cargarLista(e) {
  controlLista?.abort(); // si el usuario sigue escribiendo, cancelamos la petición anterior
  controlLista = new AbortController();
  const { signal } = controlLista;

  dom.estado.replaceChildren();
  dom.paginacion.replaceChildren();
  renderEsqueletos(dom.grilla);

  try {
    const buscando = e.query !== "";
    const datos = buscando
      ? await buscarPeliculas({ texto: e.query, pagina: e.page }, signal)
      : await explorarPeliculas({ pagina: e.page, genero: e.genre, orden: e.sort }, signal);

    if (datos.results.length === 0) {
      dom.grilla.replaceChildren();
      renderMensaje(dom.estado, "🔍", "Sin resultados", buscando ? `No encontramos nada para “${e.query}”.` : "Prueba con otro género.");
      return;
    }
    datos.results.forEach((p) => peliculasEnPantalla.set(p.id, p));
    renderGrilla(dom.grilla, datos.results, esFavorita);
    renderPaginacion(dom.paginacion, e.page, Math.min(datos.total_pages, MAX_PAGINAS));
  } catch (error) {
    if (error.name === "AbortError") return;
    dom.grilla.replaceChildren();
    mostrarError(error, () => cargarLista(e));
  }
}

function mostrarError(error, reintentar) {
  if (error instanceof ErrorApi && error.estado === 401) {
    renderPedirClave(dom.estado, error.message, (clave) => { guardarClave(clave); location.reload(); });
    return;
  }
  const boton = document.createElement("button");
  boton.type = "button";
  boton.textContent = "Reintentar";
  boton.addEventListener("click", reintentar);
  renderMensaje(dom.estado, "⚠️", "Algo salió mal", error.message || "Error inesperado.", boton);
}

function cargarFavoritas() {
  const favoritas = listarFavoritos();
  dom.estado.replaceChildren();
  dom.paginacion.replaceChildren();
  if (favoritas.length === 0) {
    dom.grilla.replaceChildren();
    renderMensaje(dom.estado, "💔", "Aún no tienes favoritas", "Toca el ♡ en cualquier película para guardarla aquí.");
    return;
  }
  renderGrilla(dom.grilla, favoritas, () => true);
}

// ---------- Detalle ----------
let controlDetalle = null;

async function abrirDetalle(id) {
  if (!dom.detalle.open) dom.detalle.showModal();
  controlDetalle?.abort();
  controlDetalle = new AbortController();
  renderDetalleCargando(dom.detalle);
  try {
    const datos = await obtenerDetalle(id, controlDetalle.signal);
    peliculaDetalleActual = datos;
    renderDetalle(dom.detalle, datos, esFavorita(datos.id), cerrarDetalle);
    dom.detalle.scrollTop = 0;
  } catch (error) {
    if (error.name === "AbortError") return;
    renderDetalle(dom.detalle, { id, title: "No se pudo cargar", overview: error.message, genres: [] }, false, cerrarDetalle);
  }
}

function cerrarDetalle() {
  if (dom.detalle.open) dom.detalle.close();
}

// ---------- Render general según la URL ----------
function sincronizarControles(e) {
  if (dom.input.value !== e.query) dom.input.value = e.query;
  dom.genero.value = e.genre;
  dom.orden.value = e.sort;
  const buscando = e.query !== "";
  dom.genero.disabled = dom.orden.disabled = buscando;
  dom.notaFiltros.hidden = !buscando;
  dom.filtros.hidden = e.view === "fav";
  dom.btnExplorar.classList.toggle("activo", e.view === "explorar");
  dom.btnFavoritos.classList.toggle("activo", e.view === "fav");
  dom.titulo.textContent =
    e.view === "fav" ? "Mis favoritas"
    : buscando ? `Resultados para “${e.query}”`
    : "Películas populares";
  if (e.view === "explorar" && !buscando) {
    const nombres = { "vote_average.desc": "Mejor valoradas", "primary_release_date.desc": "Estrenos recientes", "revenue.desc": "Mayor recaudación" };
    dom.titulo.textContent = nombres[e.sort] || "Películas populares";
  }
}

function alCambiarHash() {
  const e = leerHash();
  sincronizarControles(e);

  const clave = e.view === "fav" ? "fav" : [e.query, e.genre, e.sort, e.page].join("|");
  if (clave !== claveListaActual) {
    claveListaActual = clave;
    e.view === "fav" ? cargarFavoritas() : cargarLista(e);
    if (clave !== "fav") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (e.movie) abrirDetalle(e.movie);
  else cerrarDetalle();
}

function actualizarContadorFav() {
  dom.contadorFav.textContent = listarFavoritos().length;
}

/** Marca/desmarca todos los corazones de esa película visibles en pantalla. */
function pintarFavorita(id, esFav) {
  document.querySelectorAll(`[data-fav="${id}"]`).forEach((b) => {
    b.textContent = esFav ? "❤" : "♡";
    b.setAttribute("aria-pressed", String(esFav));
    b.setAttribute("aria-label", esFav ? "Quitar de favoritos" : "Agregar a favoritos");
  });
}

// ---------- Eventos ----------
const buscarConRetraso = debounce((texto) => navegar({ query: texto.trim(), page: 1 }), 450);
dom.input.addEventListener("input", () => buscarConRetraso(dom.input.value));
dom.buscador.addEventListener("submit", (ev) => {
  ev.preventDefault();
  navegar({ query: dom.input.value.trim(), page: 1 });
});

dom.genero.addEventListener("change", () => navegar({ genre: dom.genero.value, page: 1 }));
dom.orden.addEventListener("change", () => navegar({ sort: dom.orden.value, page: 1 }));
dom.btnExplorar.addEventListener("click", () => navegar({ view: "explorar" }));
dom.btnFavoritos.addEventListener("click", () => navegar({ view: "fav", movie: "" }));

dom.paginacion.addEventListener("click", (ev) => {
  const boton = ev.target.closest("button[data-pagina]");
  if (boton && !boton.disabled) navegar({ page: Number(boton.dataset.pagina) });
});

// Clic en tarjetas (delegación): corazón o abrir detalle
dom.grilla.addEventListener("click", (ev) => {
  const tarjeta = ev.target.closest(".tarjeta");
  if (!tarjeta || tarjeta.classList.contains("esqueleto")) return;
  const id = Number(tarjeta.dataset.id);

  if (ev.target.closest(".btn-fav")) {
    const pelicula = listarFavoritos().find((p) => p.id === id) || peliculasEnPantalla.get(id);
    const ahoraFav = alternarFavorita(pelicula);
    pintarFavorita(id, ahoraFav);
    actualizarContadorFav();
    if (!ahoraFav && leerHash().view === "fav") {
      tarjeta.remove();
      if (!dom.grilla.children.length) cargarFavoritas();
    }
    return;
  }
  navegar({ movie: id });
});

// Clic dentro del detalle: favorito o película similar
dom.detalle.addEventListener("click", (ev) => {
  if (ev.target === dom.detalle) return cerrarDetalle(); // clic en el fondo oscuro

  const similar = ev.target.closest("[data-similar]");
  if (similar) return navegar({ movie: similar.dataset.similar });

  const fav = ev.target.closest(".btn-fav");
  if (fav) {
    const id = Number(fav.dataset.fav);
    const guardada = listarFavoritos().find((p) => p.id === id);
    const pelicula = guardada || (peliculaDetalleActual?.id === id ? peliculaDetalleActual : null);
    if (!pelicula) return;
    const ahoraFav = alternarFavorita(pelicula);
    pintarFavorita(id, ahoraFav);
    actualizarContadorFav();
  }
});

// Al cerrar (botón, Esc o clic fuera) quitamos "m" de la URL
dom.detalle.addEventListener("close", () => {
  controlDetalle?.abort();
  if (leerHash().movie) navegar({ movie: "" });
  if (leerHash().view === "fav") cargarFavoritas(); // por si quitaste una favorita desde el detalle
});

// Atajo "/" para enfocar el buscador
document.addEventListener("keydown", (ev) => {
  const escribiendo = ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName);
  if (ev.key === "/" && !escribiendo) {
    ev.preventDefault();
    dom.input.focus();
  }
});

window.addEventListener("hashchange", alCambiarHash);

// ---------- Tema claro / oscuro ----------
function aplicarTema(tema) {
  document.documentElement.dataset.theme = tema;
  localStorage.setItem("peliteca:tema", tema);
}
const temaGuardado = localStorage.getItem("peliteca:tema")
  || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
aplicarTema(temaGuardado);
dom.btnTema.addEventListener("click", () =>
  aplicarTema(document.documentElement.dataset.theme === "dark" ? "light" : "dark"));

// ---------- Inicio ----------
async function iniciar() {
  actualizarContadorFav();
  if (!obtenerClave()) {
    renderPedirClave(dom.estado, "Pega tu clave para empezar a explorar películas.", (clave) => { guardarClave(clave); location.reload(); });
    return;
  }
  try {
    const generos = await obtenerGeneros();
    dom.genero.append(...generos.map((g) => new Option(g.name, g.id)));
  } catch (error) {
    mostrarError(error, () => location.reload());
    return;
  }
  alCambiarHash();
}

iniciar();
