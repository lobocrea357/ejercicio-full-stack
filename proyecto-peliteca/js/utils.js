// Utilidades pequeñas y reutilizables.

/** Crea un elemento del DOM: el("div", {class: "x", onclick: fn}, "texto", otroNodo) */
export function el(etiqueta, props = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(props)) {
    if (valor === false || valor == null) continue;
    if (clave === "class") nodo.className = valor;
    else if (clave === "dataset") Object.assign(nodo.dataset, valor);
    else if (clave.startsWith("on")) nodo.addEventListener(clave.slice(2), valor);
    else nodo.setAttribute(clave, valor === true ? "" : valor);
  }
  nodo.append(...hijos.flat().filter((h) => h != null && h !== false));
  return nodo;
}

/** Retrasa la ejecución hasta que el usuario deja de escribir. */
export function debounce(fn, espera = 400) {
  let id;
  return (...args) => {
    clearTimeout(id);
    id = setTimeout(() => fn(...args), espera);
  };
}

export const anio = (fecha) => (fecha ? fecha.slice(0, 4) : "—");

export function duracion(minutos) {
  if (!minutos) return "";
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

export const nota = (n) => (n ? n.toFixed(1) : "N/D");
