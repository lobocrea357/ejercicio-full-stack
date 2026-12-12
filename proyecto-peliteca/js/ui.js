// Funciones que construyen el HTML. No hacen fetch ni guardan estado.
import { IMG_BASE } from "./config.js";
import { el, anio, duracion, nota } from "./utils.js";

const img = (ruta, tam) => `${IMG_BASE}/${tam}${ruta}`;

function botonFavorito(id, esFav) {
  return el("button", {
    type: "button", class: "btn-fav", "data-fav": id,
    "aria-pressed": String(esFav),
    "aria-label": esFav ? "Quitar de favoritos" : "Agregar a favoritos",
  }, esFav ? "❤" : "♡");
}

export function crearTarjeta(p, esFav) {
  const poster = p.poster_path
    ? el("img", { src: img(p.poster_path, "w342"), alt: `Póster de ${p.title}`, loading: "lazy" })
    : el("div", { class: "sin-poster" }, "🎬");

  return el("article", { class: "tarjeta", dataset: { id: p.id } },
    el("button", { type: "button", class: "tarjeta-abrir", "aria-label": `Ver detalle de ${p.title}` }, poster),
    el("span", { class: "nota" }, "★ " + nota(p.vote_average)),
    botonFavorito(p.id, esFav),
    el("div", { class: "tarjeta-info" },
      el("h3", {}, p.title),
      el("p", {}, anio(p.release_date))
    )
  );
}

export function renderGrilla(contenedor, peliculas, esFavorita) {
  contenedor.replaceChildren(...peliculas.map((p) => crearTarjeta(p, esFavorita(p.id))));
}

export function renderEsqueletos(contenedor, cantidad = 12) {
  contenedor.replaceChildren(
    ...Array.from({ length: cantidad }, () => el("div", { class: "tarjeta esqueleto", "aria-hidden": "true" }))
  );
}

/** Números de página a mostrar: 1 … 4 5 [6] 7 8 … 500 */
function paginasVisibles(actual, total) {
  const set = new Set([1, total]);
  for (let i = actual - 2; i <= actual + 2; i++) if (i >= 1 && i <= total) set.add(i);
  const orden = [...set].sort((a, b) => a - b);
  const resultado = [];
  orden.forEach((n, i) => {
    if (i > 0 && n - orden[i - 1] > 1) resultado.push("…");
    resultado.push(n);
  });
  return resultado;
}

export function renderPaginacion(contenedor, actual, total) {
  if (total <= 1) return contenedor.replaceChildren();
  const boton = (texto, pagina, extra = {}) =>
    el("button", { type: "button", dataset: { pagina }, ...extra }, texto);

  contenedor.replaceChildren(
    boton("← Anterior", actual - 1, { disabled: actual <= 1 }),
    ...paginasVisibles(actual, total).map((n) =>
      n === "…"
        ? el("span", { class: "puntos" }, "…")
        : boton(String(n), n, { class: n === actual ? "actual" : "", "aria-current": n === actual ? "page" : false })
    ),
    boton("Siguiente →", actual + 1, { disabled: actual >= total })
  );
}

export function renderMensaje(contenedor, icono, titulo, texto, ...extra) {
  contenedor.replaceChildren(
    el("div", { class: "mensaje" }, el("span", { class: "mensaje-icono" }, icono), el("h2", {}, titulo), el("p", {}, texto), ...extra)
  );
}

export function renderPedirClave(contenedor, motivo, alGuardar) {
  const input = el("input", { type: "text", placeholder: "Pega tu API Key (v3)", "aria-label": "API Key de TMDB", autocomplete: "off" });
  const formulario = el("form", { class: "form-clave" }, input, el("button", { type: "submit" }, "Guardar y continuar"));
  formulario.addEventListener("submit", (e) => {
    e.preventDefault();
    if (input.value.trim()) alGuardar(input.value);
  });
  renderMensaje(
    contenedor, "🔑", "Necesitamos tu API Key de TMDB", motivo, formulario,
    el("p", { class: "ayuda" }, "Es gratis: ",
      el("a", { href: "https://www.themoviedb.org/settings/api", target: "_blank", rel: "noopener" }, "themoviedb.org/settings/api"),
      ". Se guarda solo en tu navegador.")
  );
}

export function renderDetalle(dialogo, d, esFav, alCerrar) {
  const director = d.credits?.crew?.find((c) => c.job === "Director");
  const reparto = (d.credits?.cast || []).slice(0, 8);
  const trailer = (d.videos?.results || []).find((v) => v.site === "YouTube" && v.type === "Trailer")
    || (d.videos?.results || []).find((v) => v.site === "YouTube");
  const similares = (d.similar?.results || []).filter((s) => s.poster_path).slice(0, 8);

  const fondo = d.backdrop_path ? `url(${img(d.backdrop_path, "w780")})` : "none";

  const zonaTrailer = el("div", { class: "trailer" });
  if (trailer) {
    zonaTrailer.append(el("button", {
      type: "button", class: "btn-primario",
      onclick: () => zonaTrailer.replaceChildren(el("iframe", {
        src: `https://www.youtube-nocookie.com/embed/${trailer.key}?autoplay=1`,
        title: `Tráiler de ${d.title}`, allow: "autoplay; encrypted-media; fullscreen", allowfullscreen: true,
      })),
    }, "▶ Ver tráiler"));
  }

  dialogo.replaceChildren(
    el("div", { class: "detalle-cabecera", style: `--imagen:${fondo}` },
      el("button", { type: "button", class: "btn-cerrar", "aria-label": "Cerrar", onclick: alCerrar }, "✕")),
    el("div", { class: "detalle-cuerpo" },
      d.poster_path
        ? el("img", { class: "detalle-poster", src: img(d.poster_path, "w500"), alt: `Póster de ${d.title}` })
        : el("div", { class: "detalle-poster sin-poster" }, "🎬"),
      el("div", { class: "detalle-texto" },
        el("h2", {}, d.title, el("span", { class: "anio" }, ` (${anio(d.release_date)})`)),
        d.tagline ? el("p", { class: "lema" }, `“${d.tagline}”`) : null,
        el("p", { class: "meta" },
          `★ ${nota(d.vote_average)}`, d.runtime ? ` · ${duracion(d.runtime)}` : "", director ? ` · Dirige ${director.name}` : ""),
        el("ul", { class: "generos" }, ...(d.genres || []).map((g) => el("li", {}, g.name))),
        el("p", { class: "sinopsis" }, d.overview || "Sin sinopsis disponible en español."),
        el("div", { class: "detalle-acciones" }, zonaTrailer, botonFavorito(d.id, esFav))
      )
    ),
    reparto.length ? el("section", { class: "bloque" },
      el("h3", {}, "Reparto"),
      el("ul", { class: "reparto" }, ...reparto.map((a) => el("li", {},
        a.profile_path ? el("img", { src: img(a.profile_path, "w185"), alt: a.name, loading: "lazy" }) : el("div", { class: "sin-poster" }, "👤"),
        el("strong", {}, a.name), el("span", {}, a.character || "")
      )))
    ) : null,
    similares.length ? el("section", { class: "bloque" },
      el("h3", {}, "Películas similares"),
      el("ul", { class: "similares" }, ...similares.map((s) => el("li", {},
        el("button", { type: "button", dataset: { similar: s.id }, "aria-label": s.title },
          el("img", { src: img(s.poster_path, "w185"), alt: s.title, loading: "lazy" }))
      )))
    ) : null
  );
}

export function renderDetalleCargando(dialogo) {
  dialogo.replaceChildren(el("div", { class: "detalle-cargando" }, el("div", { class: "spinner" }), el("p", {}, "Cargando…")));
}
