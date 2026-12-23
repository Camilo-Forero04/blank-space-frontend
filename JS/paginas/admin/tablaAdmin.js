import { formatoPrecio, escapar } from "../../formato.js";
import { mapaColores, normalizar, resolverRutaImagen } from "./utilidades.js";

const tablaBody = document.getElementById("cuerpo-tabla");
const buscador = document.querySelector("#buscador");
const selectTalla = document.querySelector("#filtroTalla");
const selectColor = document.querySelector("#filtroColor");
const btnLimpiarFiltros = document.querySelector("#btn-limpiar-filtros");

let datosTabla = [];
let fuse = null;

export function mostrarEstadoTabla(mensaje, clase = "text-secondary") {
  if (!tablaBody) return;
  tablaBody.innerHTML = `
    <tr>
      <td colspan="7" class="text-center py-4 ${clase}">${escapar(mensaje)}</td>
    </tr>`;
}

export function poblarFiltrosSuperiores({ tallas, colores }) {
  if (selectTalla && tallas.length > 0) {
    const previo = selectTalla.value;
    selectTalla.innerHTML =
      '<option value="">Todas las tallas</option>' +
      tallas
        .map(
          (t) =>
            `<option value="${escapar(t.nombre)}">${escapar(t.nombre)}</option>`,
        )
        .join("");
    selectTalla.value = previo;
  }

  if (selectColor && colores.length > 0) {
    const previo = selectColor.value;
    selectColor.innerHTML =
      '<option value="">Todos los colores</option>' +
      colores
        .map(
          (c) =>
            `<option value="${escapar(c.nombre.toLowerCase())}">${escapar(c.nombre)}</option>`,
        )
        .join("");
    selectColor.value = previo;
  }
}

export function renderizarTabla(lista) {
  if (!tablaBody) return;
  tablaBody.innerHTML = "";

  if (!lista.length) {
    mostrarEstadoTabla("No hay productos registrados.");
    prepararFiltros();
    return;
  }

  lista.forEach((producto) => {
    const fila = document.createElement("tr");
    fila.dataset.tallas = (producto.tallas || []).join(",");
    fila.dataset.colores = (producto.colores || []).join(",");

    const coloresProd = producto.colores || [];
    const tallasProd = producto.tallas || [];
    const htmlPuntosColor = coloresProd
      .slice(0, 4)
      .map((color) => {
        const bg = mapaColores[normalizar(color)] || "#adb5bd";
        return `<span class="resumen-color-dot" style="background-color: ${bg};" title="${escapar(color)}"></span>`;
      })
      .join("");
    const htmlExtraColor =
      coloresProd.length > 4
        ? `<span class="resumen-color-extra">+${coloresProd.length - 4}</span>`
        : "";
    const textoResumen = `${tallasProd.length} ${tallasProd.length === 1 ? "talla" : "tallas"} · ${coloresProd.length} ${coloresProd.length === 1 ? "color" : "colores"}`;
    const rutaImg = resolverRutaImagen(producto.imagen);
    const totalUnidades = Number(producto.stock) || 0;
    const estadoStock =
      totalUnidades <= 0
        ? { texto: "Agotado", clase: "stock-agotado", icono: "bi-x-circle" }
        : totalUnidades <= 5
          ? { texto: "Bajo", clase: "stock-bajo", icono: "bi-exclamation-circle" }
          : { texto: "Disponible", clase: "stock-disponible", icono: "bi-check-lg" };
    const etiquetaUnidades = `${totalUnidades} ${totalUnidades === 1 ? "ud" : "uds"}`;

    fila.innerHTML = `
      <th class="text-center align-middle">${producto.id}</th>
      <td class="text-center align-middle">
        <img src="${escapar(rutaImg)}" alt="${escapar(producto.nombre)}" class="img-thumbnail" style="width: 50px; height: 50px; object-fit: cover;">
      </td>
      <td class="align-middle fw-semibold">${escapar(producto.nombre)}</td>
      <td class="align-middle fw-bold precio-admin-tabla">${formatoPrecio(producto.precio)}</td>
      <td class="align-middle">
        <div class="celda-stock-admin">
          <div class="stock-info-grupo">
            <span class="stock-total-unidades">${etiquetaUnidades}</span>
            <span class="badge stock-badge ${estadoStock.clase}">
              <i class="bi ${estadoStock.icono}" aria-hidden="true"></i>
              ${estadoStock.texto}
            </span>
          </div>
          <button type="button" class="btn btn-sm btn-glaucous btn-ver-tallas" onclick="verVariantes(${producto.id})">
            Ver tallas
          </button>
        </div>
      </td>
      <td class="align-middle">
        <div class="d-flex flex-column gap-1">
          <div class="d-flex align-items-center gap-1">${htmlPuntosColor}${htmlExtraColor}</div>
          <span class="resumen-conteo">${textoResumen}</span>
        </div>
      </td>
      <td class="align-middle text-center">
        <div class="d-inline-flex gap-1">
          <button type="button" class="btn btn-sm btn-accion-tomato" onclick="editarProducto(${producto.id})" title="Editar">
            <i class="bi bi-pencil"></i>
          </button>
          <button type="button" class="btn btn-sm btn-accion-tomato btn-accion-eliminar" onclick="abrirModalEliminar(${producto.id})" title="Eliminar">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      </td>
    `;

    tablaBody.appendChild(fila);
  });

  prepararFiltros();
}

export function prepararFiltros() {
  const filas = document.querySelectorAll("#cuerpo-tabla tr[data-tallas]");

  datosTabla = Array.from(filas).map((fila, index) => {
    const celdas = fila.querySelectorAll("td");
    return {
      indice: index,
      nombre: normalizar(celdas[1]?.textContent || ""),
      tallas: (fila.dataset.tallas || "")
        .split(",")
        .filter(Boolean)
        .map((t) => t.trim().toLowerCase()),
      colores: (fila.dataset.colores || "")
        .split(",")
        .filter(Boolean)
        .map((c) => normalizar(c)),
    };
  });

  fuse =
    typeof Fuse !== "undefined" && datosTabla.length > 0
      ? new Fuse(datosTabla, {
          keys: ["nombre"],
          threshold: 0.3,
          ignoreLocation: true,
        })
      : null;

  filtrarAdmin();
}

export function filtrarAdmin() {
  if (!buscador || !selectTalla || !selectColor) return;

  const filas = document.querySelectorAll("#cuerpo-tabla tr[data-tallas]");
  const texto = normalizar(buscador.value);
  const tallaBuscada = selectTalla.value.toLowerCase();
  const colorBuscado = normalizar(selectColor.value);

  const indicesValidosTexto =
    texto && fuse ? fuse.search(texto).map((r) => r.item.indice) : [];

  filas.forEach((fila, index) => {
    if (!datosTabla[index]) return;

    const cumpleTexto =
      texto === "" ||
      (fuse
        ? indicesValidosTexto.includes(index)
        : datosTabla[index].nombre.includes(texto));
    const cumpleTalla =
      tallaBuscada === "" || datosTabla[index].tallas.includes(tallaBuscada);
    const cumpleColor =
      colorBuscado === "" || datosTabla[index].colores.includes(colorBuscado);

    fila.hidden = !(cumpleTexto && cumpleTalla && cumpleColor);
  });
}

export function inicializarFiltros() {
  buscador?.addEventListener("input", filtrarAdmin);
  selectTalla?.addEventListener("change", filtrarAdmin);
  selectColor?.addEventListener("change", filtrarAdmin);
  btnLimpiarFiltros?.addEventListener("click", () => {
    if (buscador) buscador.value = "";
    if (selectTalla) selectTalla.value = "";
    if (selectColor) selectColor.value = "";
    filtrarAdmin();
  });
}

export function mostrarModalVariantes(producto) {
  if (!producto) return;
  const titulo = document.getElementById("modalVariantesTitulo");
  const subtitulo = document.getElementById("modalVariantesSubtitulo");
  const contenido = document.getElementById("contenido-variantes");
  if (!contenido) return;

  const variantes = producto.variantes || [];
  const totalUnidades =
    producto.stock != null
      ? Number(producto.stock) || 0
      : variantes.reduce((acc, v) => acc + (Number(v.stock) || 0), 0);
  const categoria = producto.categoriaNombre || "Sin categoría";
  const textoUnidades = `${totalUnidades} ${totalUnidades === 1 ? "unidad" : "unidades"} en total`;

  if (titulo) titulo.textContent = producto.nombre || "Producto";
  if (subtitulo) {
    subtitulo.textContent = `${categoria} · ${textoUnidades}`;
  }

  const colores = [];
  const coloresVistos = new Set();
  const agregarColor = (c) => {
    const clave = normalizar(c);
    if (!clave || coloresVistos.has(clave)) return;
    coloresVistos.add(clave);
    colores.push(c);
  };
  (producto.colores || []).forEach(agregarColor);
  variantes.forEach((v) => agregarColor(v.colorNombre));

  const tallas = [];
  const tallasVistas = new Set();
  const agregarTalla = (t) => {
    const clave = normalizar(t);
    if (!clave || tallasVistas.has(clave)) return;
    tallasVistas.add(clave);
    tallas.push(t);
  };
  (producto.tallas || []).forEach(agregarTalla);
  variantes.forEach((v) => agregarTalla(v.tallaNombre));

  const mapaStock = new Map();
  variantes.forEach((v) => {
    const clave = `${normalizar(v.colorNombre)}|${normalizar(v.tallaNombre)}`;
    mapaStock.set(clave, Number(v.stock) || 0);
  });

  if (colores.length === 0 || tallas.length === 0) {
    contenido.innerHTML = `<p class="mb-0 text-muted">Sin variantes registradas para este producto.</p>`;
  } else {
    const cabeceraTallas = tallas
      .map((t) => `<th scope="col" class="text-center">${escapar(t)}</th>`)
      .join("");

    const filasMatriz = colores
      .map((color) => {
        const bg = mapaColores[normalizar(color)] || "#adb5bd";
        const celdas = tallas
          .map((talla) => {
            const clave = `${normalizar(color)}|${normalizar(talla)}`;
            if (!mapaStock.has(clave)) {
              return `<td class="matriz-celda matriz-celda-vacia text-center"><span class="matriz-guion" aria-label="Sin variante">—</span></td>`;
            }
            const cantidad = mapaStock.get(clave);
            if (cantidad <= 0) {
              return `
                <td class="matriz-celda matriz-celda-agotado text-center">
                  <span class="matriz-cantidad">0</span>
                  <span class="matriz-estado">Agotado</span>
                </td>`;
            }
            if (cantidad <= 5) {
              return `
                <td class="matriz-celda matriz-celda-bajo text-center">
                  <span class="matriz-cantidad">${cantidad}</span>
                  <span class="matriz-estado">Bajo</span>
                </td>`;
            }
            return `
              <td class="matriz-celda matriz-celda-ok text-center">
                <span class="matriz-cantidad">${cantidad}</span>
              </td>`;
          })
          .join("");

        return `
          <tr>
            <th scope="row" class="matriz-color-th">
              <span class="matriz-color-celda">
                <span class="matriz-color-muestra" style="background-color: ${bg};" aria-hidden="true"></span>
                <span class="text-capitalize">${escapar(color)}</span>
              </span>
            </th>
            ${celdas}
          </tr>`;
      })
      .join("");

    contenido.innerHTML = `
      <div class="matriz-variantes-scroll table-responsive">
        <table class="table matriz-variantes-tabla align-middle mb-0">
          <thead>
            <tr>
              <th scope="col">Color</th>
              ${cabeceraTallas}
            </tr>
          </thead>
          <tbody>
            ${filasMatriz}
          </tbody>
        </table>
      </div>
    `;
  }

  const modalEl = document.getElementById("modalVariantes");
  if (modalEl && typeof bootstrap !== "undefined") {
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }
}
