// =========================================================
// PELITECA - SOLUCIÓN (js/main.js) · conectada a la API de TMDB
// =========================================================

// ---------- CONFIGURACIÓN ----------
const API_KEY = "ecbcdcf9044928d12b179d9153f5a269";
const API     = "https://api.themoviedb.org/3";
const IDIOMA  = "es-MX";
const IMG     = "https://image.tmdb.org/t/p";

// ---------- PASO 1: elementos ----------
const buscadorEl      = document.querySelector("#buscador");
const inputBusquedaEl = document.querySelector("#input-busqueda");
const selectGeneroEl  = document.querySelector("#select-genero");
const selectOrdenEl   = document.querySelector("#select-orden");
const filtrosEl       = document.querySelector("#filtros");
const notaFiltrosEl   = document.querySelector("#nota-filtros");
const tituloEl        = document.querySelector("#titulo-seccion");
const estadoEl        = document.querySelector("#estado");
const grillaEl        = document.querySelector("#grilla");
const paginacionEl    = document.querySelector("#paginacion");
const btnExplorarEl   = document.querySelector("#btn-explorar");
const btnFavoritosEl  = document.querySelector("#btn-favoritos");
const contadorFavEl   = document.querySelector("#contador-fav");
const btnTemaEl       = document.querySelector("#btn-tema");
const detalleEl       = document.querySelector("#detalle");

// ---------- PASO 2: variables globales ----------
let paginaActual = 1;
let totalPaginas = 1;
let generoActual = "";
let ordenActual = "popularity.desc";
let textoBusqueda = "";
let vistaActual = "explorar";          // "explorar" o "favoritas"
let peliculasActuales = [];
let peliculaDetalle = null;
let favoritas = JSON.parse(localStorage.getItem("peliteca-favoritas")) || [];

// ---------- PASO 3: conexión a la API ----------
async function pedirDatos(url) {
    try {
        const resp = await fetch(url);
        if (resp.status === 200) {
            const datos = await resp.json();
            return datos;
        } else {
            console.log("error del api", resp.status);
            return null;
        }
    } catch (error) {
        console.log(error);
        return null;
    }
}

// ---------- PASO 4: géneros ----------
async function cargarGeneros() {
    const datos = await pedirDatos(`${API}/genre/movie/list?api_key=${API_KEY}&language=${IDIOMA}`);
    if (!datos) return;
    let valor = `<option value="">Todos</option>`;
    datos.genres.forEach(element => {
        valor += `<option value="${element.id}">${element.name}</option>`;
    });
    selectGeneroEl.innerHTML = valor;
}

// ---------- PASO 5: cargar y mostrar películas ----------
function mostrarMensaje(icono, titulo, texto) {
    estadoEl.innerHTML = `
        <div class="mensaje">
            <span class="mensaje-icono">${icono}</span>
            <h2>${titulo}</h2>
            <p>${texto}</p>
        </div>
    `;
}

async function cargarPeliculas() {
    grillaEl.innerHTML = "";
    paginacionEl.innerHTML = "";
    mostrarMensaje("⏳", "Cargando...", "Un momento, buscando películas.");

    let url;
    if (textoBusqueda !== "") {
        url = `${API}/search/movie?api_key=${API_KEY}&language=${IDIOMA}&page=${paginaActual}&query=${encodeURIComponent(textoBusqueda)}`;
    } else {
        url = `${API}/discover/movie?api_key=${API_KEY}&language=${IDIOMA}&page=${paginaActual}&with_genres=${generoActual}&sort_by=${ordenActual}`;
        if (ordenActual === "vote_average.desc") url += "&vote_count.gte=300";
    }

    const datos = await pedirDatos(url);
    if (!datos) {
        mostrarMensaje("⚠️", "Algo salió mal", "No se pudieron cargar las películas. Revisa tu internet e intenta de nuevo.");
        return;
    }
    if (datos.results.length === 0) {
        mostrarMensaje("🔍", "Sin resultados", "Prueba con otra búsqueda u otro género.");
        return;
    }
    estadoEl.innerHTML = "";
    totalPaginas = Math.min(datos.total_pages, 500);
    mostrarPeliculas(datos.results);
    mostrarPaginacion();
}

function mostrarPeliculas(lista) {
    peliculasActuales = lista;
    let valor = "";
    lista.forEach(element => {
        const esFav = esFavorita(element.id);
        const imagen = element.poster_path
            ? `<img src="${IMG}/w342${element.poster_path}" alt="Póster de ${element.title}" loading="lazy">`
            : `<div class="sin-poster">🎬</div>`;
        const anio = element.release_date ? element.release_date.slice(0, 4) : "—";
        valor += `
        <article class="tarjeta" data-id="${element.id}">
            <button type="button" class="tarjeta-abrir" aria-label="Ver detalle">${imagen}</button>
            <span class="nota">★ ${(element.vote_average || 0).toFixed(1)}</span>
            <button type="button" class="btn-fav" data-fav="${element.id}" aria-pressed="${esFav}" aria-label="Favorita">${esFav ? "❤" : "♡"}</button>
            <div class="tarjeta-info">
                <h3>${element.title}</h3>
                <p>${anio}</p>
            </div>
        </article>
        `;
    });
    grillaEl.innerHTML = valor;
}

function mostrarPaginacion() {
    paginacionEl.innerHTML = `
        <button type="button" data-pagina="${paginaActual - 1}" ${paginaActual <= 1 ? "disabled" : ""}>← Anterior</button>
        <span class="puntos">Página ${paginaActual} de ${totalPaginas}</span>
        <button type="button" data-pagina="${paginaActual + 1}" ${paginaActual >= totalPaginas ? "disabled" : ""}>Siguiente →</button>
    `;
}

paginacionEl.addEventListener("click", (e) => {
    const boton = e.target.closest("button[data-pagina]");
    if (!boton || boton.disabled) return;
    paginaActual = Number(boton.dataset.pagina);
    cargarPeliculas();
    window.scrollTo({ top: 0, behavior: "smooth" });
});

// ---------- PASO 6: filtros y buscador ----------
function actualizarControles() {
    const buscando = textoBusqueda !== "";
    selectGeneroEl.disabled = buscando;
    selectOrdenEl.disabled = buscando;
    notaFiltrosEl.hidden = !buscando;
    if (vistaActual === "favoritas") tituloEl.innerHTML = "Mis favoritas";
    else if (buscando) tituloEl.innerHTML = `Resultados para “${textoBusqueda}”`;
    else tituloEl.innerHTML = "Películas populares";
}

selectGeneroEl.addEventListener("change", () => {
    generoActual = selectGeneroEl.value;
    paginaActual = 1;
    cargarPeliculas();
});
selectOrdenEl.addEventListener("change", () => {
    ordenActual = selectOrdenEl.value;
    paginaActual = 1;
    cargarPeliculas();
});
buscadorEl.addEventListener("submit", (e) => e.preventDefault());
inputBusquedaEl.addEventListener("keyup", () => {
    const texto = inputBusquedaEl.value.trim();
    if (texto === textoBusqueda) return;
    textoBusqueda = texto;
    paginaActual = 1;
    vistaActual = "explorar";
    cambiarBotonesVista();
    actualizarControles();
    cargarPeliculas();
});

// ---------- PASO 7: favoritas ----------
function guardarFavoritas() {
    localStorage.setItem("peliteca-favoritas", JSON.stringify(favoritas));
}
function esFavorita(id) {
    return favoritas.some(pelicula => pelicula.id === id);
}
function actualizarContador() {
    contadorFavEl.textContent = favoritas.length;
}
function buscarPelicula(id) {
    return peliculasActuales.find(p => p.id === id)
        || favoritas.find(p => p.id === id)
        || (peliculaDetalle && peliculaDetalle.id === id ? peliculaDetalle : null);
}
function alternarFavorita(id) {
    if (esFavorita(id)) {
        favoritas = favoritas.filter(pelicula => pelicula.id !== id);
    } else {
        const p = buscarPelicula(id);
        if (!p) return;
        favoritas.unshift({ id: p.id, title: p.title, poster_path: p.poster_path, release_date: p.release_date, vote_average: p.vote_average });
    }
    guardarFavoritas();
    actualizarContador();
    if (vistaActual === "favoritas") mostrarFavoritas();
    pintarCorazones(id);
}
function pintarCorazones(id) {
    const esFav = esFavorita(id);
    document.querySelectorAll(`[data-fav="${id}"]`).forEach(boton => {
        boton.textContent = esFav ? "❤" : "♡";
        boton.setAttribute("aria-pressed", String(esFav));
    });
}
function mostrarFavoritas() {
    actualizarControles();
    paginacionEl.innerHTML = "";
    if (favoritas.length === 0) {
        grillaEl.innerHTML = "";
        mostrarMensaje("💔", "Aún no tienes favoritas", "Toca el ♡ en cualquier película para guardarla aquí.");
        return;
    }
    estadoEl.innerHTML = "";
    mostrarPeliculas(favoritas);
}
function cambiarBotonesVista() {
    btnExplorarEl.classList.toggle("activo", vistaActual === "explorar");
    btnFavoritosEl.classList.toggle("activo", vistaActual === "favoritas");
    filtrosEl.hidden = vistaActual === "favoritas";
}
btnExplorarEl.addEventListener("click", () => {
    vistaActual = "explorar";
    cambiarBotonesVista();
    actualizarControles();
    cargarPeliculas();
});
btnFavoritosEl.addEventListener("click", () => {
    vistaActual = "favoritas";
    cambiarBotonesVista();
    mostrarFavoritas();
});

grillaEl.addEventListener("click", (e) => {
    const tarjeta = e.target.closest(".tarjeta");
    if (!tarjeta) return;
    const id = Number(tarjeta.dataset.id);
    if (e.target.closest(".btn-fav")) {
        alternarFavorita(id);
    } else {
        verDetalle(id);
    }
});

// ---------- PASO 8: detalle ----------
async function verDetalle(id) {
    detalleEl.innerHTML = `<div class="detalle-cargando"><div class="spinner"></div><p>Cargando…</p></div>`;
    if (!detalleEl.open) detalleEl.showModal();

    const datos = await pedirDatos(`${API}/movie/${id}?api_key=${API_KEY}&language=${IDIOMA}&append_to_response=credits`);
    if (!datos) {
        detalleEl.innerHTML = `
            <div class="mensaje">
                <span class="mensaje-icono">⚠️</span>
                <h2>No se pudo cargar</h2>
                <button type="button" class="btn-cerrar-simple">Cerrar</button>
            </div>`;
        return;
    }
    peliculaDetalle = datos;
    const esFav = esFavorita(datos.id);
    const fondo = datos.backdrop_path ? `url(${IMG}/w780${datos.backdrop_path})` : "none";
    const poster = datos.poster_path
        ? `<img class="detalle-poster" src="${IMG}/w500${datos.poster_path}" alt="Póster de ${datos.title}">`
        : `<div class="detalle-poster sin-poster">🎬</div>`;
    const anio = datos.release_date ? datos.release_date.slice(0, 4) : "—";
    const horas = Math.floor(datos.runtime / 60);
    const duracion = datos.runtime ? ` · ${horas}h ${datos.runtime % 60}m` : "";
    const director = datos.credits.crew.find(persona => persona.job === "Director");

    let generosHTML = "";
    datos.genres.forEach(g => { generosHTML += `<li>${g.name}</li>`; });

    let repartoHTML = "";
    datos.credits.cast.slice(0, 8).forEach(actor => {
        const foto = actor.profile_path
            ? `<img src="${IMG}/w185${actor.profile_path}" alt="${actor.name}" loading="lazy">`
            : `<div class="sin-poster">👤</div>`;
        repartoHTML += `<li>${foto}<strong>${actor.name}</strong><span>${actor.character}</span></li>`;
    });

    detalleEl.innerHTML = `
        <div class="detalle-cabecera" style="--imagen:${fondo}">
            <button type="button" class="btn-cerrar" aria-label="Cerrar">✕</button>
        </div>
        <div class="detalle-cuerpo">
            ${poster}
            <div class="detalle-texto">
                <h2>${datos.title}<span class="anio"> (${anio})</span></h2>
                ${datos.tagline ? `<p class="lema">“${datos.tagline}”</p>` : ""}
                <p class="meta">★ ${(datos.vote_average || 0).toFixed(1)}${duracion}${director ? ` · Dirige ${director.name}` : ""}</p>
                <ul class="generos">${generosHTML}</ul>
                <p class="sinopsis">${datos.overview || "Sin sinopsis disponible en español."}</p>
                <div class="detalle-acciones">
                    <button type="button" class="btn-fav" data-fav="${datos.id}" aria-pressed="${esFav}" aria-label="Favorita">${esFav ? "❤" : "♡"}</button>
                </div>
            </div>
        </div>
        ${repartoHTML ? `<section class="bloque"><h3>Reparto</h3><ul class="reparto">${repartoHTML}</ul></section>` : ""}
    `;
}
detalleEl.addEventListener("click", (e) => {
    if (e.target === detalleEl || e.target.closest(".btn-cerrar") || e.target.closest(".btn-cerrar-simple")) {
        detalleEl.close();
    } else if (e.target.closest(".btn-fav")) {
        alternarFavorita(Number(e.target.closest(".btn-fav").dataset.fav));
    }
});

// ---------- PASO 9: tema ----------
function aplicarTema(tema) {
    document.documentElement.dataset.theme = tema;
    localStorage.setItem("peliteca-tema", tema);
}
btnTemaEl.addEventListener("click", () => {
    aplicarTema(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

// ---------- PASO 10: arranque ----------
addEventListener("DOMContentLoaded", () => {
    aplicarTema(localStorage.getItem("peliteca-tema") || "dark");
    actualizarContador();
    cargarGeneros();
    cargarPeliculas();
});
