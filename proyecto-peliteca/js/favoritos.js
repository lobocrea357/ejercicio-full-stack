// Favoritos guardados en localStorage (se guarda lo mínimo para pintar la tarjeta sin pedir nada a la API).
const CLAVE = "peliteca:favoritos";

function leer() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) || [];
  } catch {
    return []; // JSON corrupto: empezamos de cero
  }
}

const guardar = (lista) => localStorage.setItem(CLAVE, JSON.stringify(lista));

export const listarFavoritos = () => leer();
export const esFavorita = (id) => leer().some((p) => p.id === id);

/** Agrega o quita la película. Devuelve true si quedó como favorita. */
export function alternarFavorita(pelicula) {
  const lista = leer();
  const existe = lista.some((p) => p.id === pelicula.id);
  if (existe) {
    guardar(lista.filter((p) => p.id !== pelicula.id));
    return false;
  }
  const { id, title, poster_path, release_date, vote_average } = pelicula;
  guardar([{ id, title, poster_path, release_date, vote_average }, ...lista]);
  return true;
}
