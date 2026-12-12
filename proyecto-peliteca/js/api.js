// Capa de acceso a TMDB. Ninguna otra parte de la app usa fetch directamente.

const CLAVE_LS = "peliteca:tmdb-key";
const MAX_PAGINAS = 500; // límite de TMDB

class ErrorApi extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

const obtenerClave = () => API_KEY || localStorage.getItem(CLAVE_LS) || "";
const guardarClave = (clave) => localStorage.setItem(CLAVE_LS, clave.trim());

async function pedir(ruta, params = {}, signal) {
  const clave = obtenerClave();
  if (!clave) throw new ErrorApi(401, "Falta la API key de TMDB.");

  const url = new URL(API_BASE + ruta);
  url.searchParams.set("api_key", clave);
  url.searchParams.set("language", IDIOMA);
  for (const [k, v] of Object.entries(params)) {
    if (v !== "" && v != null) url.searchParams.set(k, v);
  }

  let respuesta;
  try {
    respuesta = await fetch(url, { signal });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ErrorApi(0, "No se pudo conectar con TMDB. Revisa tu internet.");
  }
  if (!respuesta.ok) {
    throw new ErrorApi(
      respuesta.status,
      respuesta.status === 401 ? "La API key no es válida." : `TMDB respondió con error ${respuesta.status}.`
    );
  }
  return respuesta.json();
}

let cacheGeneros = null;
async function obtenerGeneros() {
  if (!cacheGeneros) cacheGeneros = (await pedir("/genre/movie/list")).genres;
  return cacheGeneros;
}

function explorarPeliculas({ pagina, genero, orden }, signal) {
  const hoy = new Date().toISOString().slice(0, 10);
  return pedir("/discover/movie", {
    page: pagina,
    with_genres: genero,
    sort_by: orden,
    include_adult: false,
    "vote_count.gte": orden === "vote_average.desc" ? 300 : "", // evita notas 10 con 2 votos
    "primary_release_date.lte": orden === "primary_release_date.desc" ? hoy : "",
  }, signal);
}

const buscarPeliculas = ({ texto, pagina }, signal) =>
  pedir("/search/movie", { query: texto, page: pagina, include_adult: false }, signal);

const obtenerDetalle = (id, signal) =>
  pedir(`/movie/${id}`, { append_to_response: "credits,videos,similar", include_video_language: "es,en,null" }, signal);
