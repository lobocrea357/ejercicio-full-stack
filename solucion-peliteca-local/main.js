// =========================================================
// PELITECA - SOLUCIÓN (js/main.js)  ·  conectada a la API de TMDB
// =========================================================

// ---------- CONFIGURACIÓN (viene lista en el ejercicio) ----------
const API_KEY = "ecbcdcf9044928d12b179d9153f5a269";
const API     = "https://api.themoviedb.org/3";
const IDIOMA  = "es-MX";
const IMG     = "https://image.tmdb.org/t/p/w500";

const APIGeneros    = `${API}/genre/movie/list?api_key=${API_KEY}&language=${IDIOMA}`;
const APITendencias = `${API}/trending/movie/day?api_key=${API_KEY}&language=${IDIOMA}`;
const APIPorGenero  = `${API}/discover/movie?api_key=${API_KEY}&language=${IDIOMA}&with_genres=`;
const APIBuscar     = `${API}/search/movie?api_key=${API_KEY}&language=${IDIOMA}&query=`;

// ---------- PASO 1: elementos ----------
const menuSupEl          = document.querySelector("#menuSup");
const tendenciasEl       = document.querySelector("#tendencias");
const menuLatEl          = document.querySelector("#menuLat");
const muestraPeliculasEl = document.querySelector("#muestraPeliculas");
const tituloEl           = document.querySelector("#titulo");
const textBuscarEl       = document.querySelector("#textBuscar");
const detalleModalEl     = document.querySelector("#detalleModal");

// ---------- variables globales ----------
let peliculasActuales = [];   // las que se ven en la lista
let peliculasTendencia = [];  // las de la franja de arriba

// ---------- PASO 2: función que se conecta a la API ----------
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

// ---------- PASO 3: géneros ----------
async function cargarGeneros() {
    const datos = await pedirDatos(APIGeneros);
    if (!datos) return;
    renderMenuSup(datos.genres);
    renderMenuLat(datos.genres);
}
function renderMenuSup(generos) {
    let valor = "";
    generos.forEach(element => {
        valor += `
            <li><a class="dropdown-item" href="#" id="${element.id}" name="${element.name}">${element.name}</a></li>
        `;
    });
    menuSupEl.innerHTML = valor;
}
function renderMenuLat(generos) {
    let valor = "";
    generos.forEach(element => {
        valor += `
            <a href="#" class="btn btn-primary d-grid mt-2" id="${element.id}" name="${element.name}">${element.name}</a>
        `;
    });
    menuLatEl.innerHTML = valor;
}
menuSupEl.addEventListener("click", (e) => {
    e.preventDefault();
    if (e.target.tagName === "A") cargarPeliculasPorGenero(e.target.id, e.target.name);
});
menuLatEl.addEventListener("click", (e) => {
    e.preventDefault();
    if (e.target.tagName === "A") cargarPeliculasPorGenero(e.target.id, e.target.name);
});

// ---------- PASO 4: películas por género ----------
async function cargarPeliculasPorGenero(id, nombre) {
    tituloEl.innerHTML = "Cargando...";
    const datos = await pedirDatos(APIPorGenero + id);
    if (!datos) {
        tituloEl.innerHTML = "No se pudieron cargar las películas";
        return;
    }
    mostrarPeliculas(datos.results, nombre);
}
function mostrarPeliculas(lista, genero) {
    peliculasActuales = lista;
    tituloEl.innerHTML = `${lista.length} Películas - ${genero}`;
    let valor = "";
    lista.forEach(element => {
        valor += `
        <div class="col-md-4 col-lg-3 col-xl-2 mb-2">
            <div class="card h-100">
                <img src="${IMG}${element.poster_path}" class="card-img-top" alt="${element.title}">
                <div class="card-body text-center">
                    <p class="card-title">${element.title}</p>
                </div>
                <div class="card-footer text-center">
                    <a href="#" class="btn btn-success btn-sm d-grid" data-bs-toggle="modal" data-bs-target="#detalle" id="${element.id}">Detalle</a>
                </div>
            </div>
        </div>
        `;
    });
    muestraPeliculasEl.innerHTML = valor;
}
muestraPeliculasEl.addEventListener("click", (e) => {
    if (e.target.id && e.target.tagName === "A") {
        e.preventDefault();
        verDetalle(e.target.id);
    }
});

// ---------- PASO 5: tendencias ----------
async function cargarTendencias() {
    const datos = await pedirDatos(APITendencias);
    if (!datos) return;
    peliculasTendencia = datos.results;
    let valor = "";
    peliculasTendencia.forEach(element => {
        valor += `
            <img src="${IMG}${element.poster_path}" alt="${element.title}" id="${element.id}" data-bs-toggle="modal" data-bs-target="#detalle">
        `;
    });
    tendenciasEl.innerHTML = valor;
}
tendenciasEl.addEventListener("click", (e) => {
    if (e.target.tagName === "IMG") verDetalle(e.target.id);
});

// ---------- PASO 6: detalle ----------
function verDetalle(id) {
    id = parseInt(id);
    const pelicula = peliculasActuales.find(pel => pel.id === id) || peliculasTendencia.find(pel => pel.id === id);
    if (!pelicula) return;
    detalleModalEl.innerHTML = `
        <div class="col-6">
            <img src="${IMG}${pelicula.poster_path}" alt="${pelicula.title}" class="img-fluid img-thumbnail">
        </div>
        <div class="col-6">
            <h4><b>Título:</b> ${pelicula.title}</h4>
            <h5><b>Nota:</b> ${pelicula.vote_average}
            <br><b>Popularidad:</b> ${pelicula.popularity}
            <br><b>Fecha de lanzamiento:</b> ${pelicula.release_date}</h5>
            <h5><b>Sinopsis: </b>${pelicula.overview || "Sin sinopsis disponible."}</h5>
        </div>
    `;
}

// ---------- PASO 7: buscador ----------
textBuscarEl.addEventListener("keyup", async () => {
    const texto = textBuscarEl.value.trim();
    if (texto === "") return;
    const datos = await pedirDatos(APIBuscar + encodeURIComponent(texto));
    if (!datos) return;
    mostrarPeliculas(datos.results, `BUSCAR: ${texto}`);
});

// ---------- PASO 8: arranque ----------
addEventListener("DOMContentLoaded", () => {
    cargarGeneros();
    cargarTendencias();
    cargarPeliculasPorGenero(28, "Acción");
});
