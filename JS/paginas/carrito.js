import { pedir, ErrorApi } from '../api.js';
import { leerToken } from '../sesion.js';
import { formatoPrecio, escapar } from '../formato.js';
import { avisar } from '../ui.js';

document.addEventListener("DOMContentLoaded", function () {

  // CLAVE DE LOCALSTORAGE
  const CLAVE_STORAGE_CARRITO = "miPedido";

  // ELEMENTOS DEL DOM SEGÚN TU HTML
  const contenedorListaProductos = document.getElementById("lista-productos-carrito");
  const elementoCarritoVacio = document.getElementById("carrito-vacio");
  const cantidadProductos = document.getElementById("texto-cantidad-productos");

  const resumenSubtotal = document.getElementById("resumen-subtotal");
  const resumenEnvio = document.getElementById("resumen-envio");
  const resumenDescuento = document.getElementById("resumen-descuento");
  const resumenTotal = document.getElementById("resumen-total");
  const botonFinalizarPedido = document.getElementById("btn-finalizar-pedido");

  const inputCiudad = document.getElementById("envio-ciudad");
  const inputTelefono = document.getElementById("envio-telefono");
  const inputBarrio = document.getElementById("envio-barrio");
  const inputDireccion = document.getElementById("envio-direccion");
  const modalConfirmadoEl = document.getElementById("modalPedidoConfirmado");

  const CANTIDAD_MIN = 1;
  const CANTIDAD_MAX = 100;
  const inputsEnvio = [inputCiudad, inputTelefono, inputBarrio, inputDireccion].filter(Boolean);

  inputsEnvio.forEach((input) => {
    input.addEventListener("input", () => input.classList.remove("is-invalid"));
  });

  let enviandoPedido = false;

  // Lee pedido desde el localStorage
  function obtenerPedidoGuardado() {
    try {
      return JSON.parse(localStorage.getItem(CLAVE_STORAGE_CARRITO)) || [];
    } catch (error) {
      console.error("Error al leer miPedido del localStorage:", error);
      return [];
    }
  }

  // Guarda cambios en el localStorage
  function guardarPedidoActualizado(pedido) {
    try {
      localStorage.setItem(CLAVE_STORAGE_CARRITO, JSON.stringify(pedido));
    } catch (error) {
      console.error("Error al guardar en el localStorage:", error);
    }
  }

  // Actualiza los valores del resumen del pedido
  function actualizarResumenPedido(pedido) {
    const subtotal = pedido.reduce(function (acumulador, item) {
      return acumulador + (Number(item.precio) * Number(item.cantidad));
    }, 0);

    const envio = subtotal > 0 ? 10000 : 0;
    const descuento = 0;
    const totalGeneral = subtotal + (subtotal > 0 ? envio : 0) - descuento;

    if (resumenSubtotal) resumenSubtotal.textContent = formatoPrecio(subtotal);
    if (resumenEnvio) resumenEnvio.textContent = subtotal > 0 ? formatoPrecio(envio) : formatoPrecio(0);
    if (resumenDescuento) resumenDescuento.textContent = `-${formatoPrecio(descuento)}`;
    if (resumenTotal) resumenTotal.textContent = formatoPrecio(totalGeneral);

    // Habilita o deshabilita el botón de finalizar pedido
    if (botonFinalizarPedido) {
      if (!enviandoPedido && pedido.length > 0) {
        botonFinalizarPedido.removeAttribute("disabled");
      } else {
        botonFinalizarPedido.setAttribute("disabled", "true");
      }
    }

    // Actualiza contador de articulos y badge del navbar
    const totalUnidades = pedido.reduce((acc, item) => acc + Number(item.cantidad || 0), 0);
    if (cantidadProductos) {
      cantidadProductos.textContent = totalUnidades + (totalUnidades === 1 ? " Artículo en tu bolsa" : " Artículos en tu bolsa");
    }
    document.querySelectorAll(".carrito .badge").forEach((badge) => {
      badge.textContent = totalUnidades > 0 ? String(totalUnidades) : "";
    });
  }

  // Función para eliminar un item del carrito
  window.eliminarItemCarrito = function (index) {
    let pedido = obtenerPedidoGuardado();
    pedido.splice(index, 1);
    guardarPedidoActualizado(pedido);
    renderizarCarrito();
  };

  // Renderiza la interfaz del carrito
  function renderizarCarrito() {
    const pedido = obtenerPedidoGuardado();

    if (!contenedorListaProductos) return;

    if (pedido.length === 0) {
      if (elementoCarritoVacio) elementoCarritoVacio.classList.remove("d-none");

      const listaCarrito = document.getElementById("contenedor-cards-dinamicas");
      if (listaCarrito) listaCarrito.remove();

      actualizarResumenPedido(pedido);
      return;
    }

    if (elementoCarritoVacio) elementoCarritoVacio.classList.add("d-none");

    let listaCarrito = document.getElementById("contenedor-cards-dinamicas");
    if (!listaCarrito) {
      listaCarrito = document.createElement("div");
      listaCarrito.id = "contenedor-cards-dinamicas";
      listaCarrito.className = "d-flex flex-column gap-3 mt-3";
      contenedorListaProductos.appendChild(listaCarrito);
    }

    listaCarrito.innerHTML = "";

    pedido.forEach(function (item, index) {
      const articulo = document.createElement("div");
      articulo.className = "card border-0 shadow-sm rounded-3 p-3 bg-white text-dark d-flex flex-row align-items-center justify-content-between gap-3";
      const precioTotalItem = Number(item.precio) * Number(item.cantidad);

      articulo.innerHTML = `
        <div class="d-flex align-items-center gap-3">
          <img src="${item.vistaPrevia || '../IMG/camisetas.jpg'}" alt="${item.nombre}" class="rounded border" style="width: 75px; height: 75px; object-fit: cover;">
          <div>
            <h5 class="mb-1 fw-bold text-dark">${escapar(item.nombre)}</h5>
            <p class="mb-1 text-muted small">
              Talla: <span class="badge bg-secondary">${escapar(item.talla || 'N/A')}</span> | 
              Color: <span class="text-capitalize fw-semibold">${escapar(item.color || 'Estándar')}</span> |
              Cantidad: <span class="fw-semibold text-dark">${Number(item.cantidad)}</span>
              ${item.diseno ? `<br>Diseño: <span class="text-info">${escapar(item.diseno)}</span>` : ''}
            </p>
            <span class="fw-bold text-tomato">${formatoPrecio(precioTotalItem)}</span>
          </div>
        </div>

        <div class="d-flex align-items-center">
          <button type="button"
                  class="btn btn-outline-danger btn-sm rounded-circle d-flex align-items-center justify-content-center"
                  style="width: 35px; height: 35px;"
                  onclick="eliminarItemCarrito(${index})" title="Eliminar producto">
            <i class="bi bi-trash"></i>
          </button>
        </div>
      `;

      listaCarrito.appendChild(articulo);
    });

    actualizarResumenPedido(pedido);
  }

  function marcarInvalido(input, mensaje) {
    if (input) {
      input.classList.add("is-invalid");
      input.focus();
    }
    avisar(mensaje, "error");
    return null;
  }

  function obtenerDatosEnvio() {
    inputsEnvio.forEach((input) => input.classList.remove("is-invalid"));

    const ciudad = inputCiudad ? inputCiudad.value.trim() : "";
    const telefono = inputTelefono ? inputTelefono.value.trim() : "";
    const barrio = inputBarrio ? inputBarrio.value.trim() : "";
    const direccion = inputDireccion ? inputDireccion.value.trim() : "";

    if (ciudad.length < 2 || ciudad.length > 100) {
      return marcarInvalido(inputCiudad, "Ingresa una ciudad válida (mínimo 2 caracteres).");
    }

    const telefonoLimpio = telefono.replace(/[\s\-()]/g, "");
    if (!/^\+?\d{7,15}$/.test(telefonoLimpio)) {
      return marcarInvalido(inputTelefono, "Ingresa un teléfono válido (entre 7 y 15 dígitos).");
    }

    if (barrio.length < 2 || barrio.length > 100) {
      return marcarInvalido(inputBarrio, "Ingresa un barrio válido (mínimo 2 caracteres).");
    }

    if (direccion.length < 5 || direccion.length > 200) {
      return marcarInvalido(inputDireccion, "Ingresa una dirección completa (mínimo 5 caracteres).");
    }

    return { ciudad, telefono: telefonoLimpio, barrio, direccion };
  }

  function redirigirALogin() {
    localStorage.setItem("redirigirDespuesDeLogin", "vista-carrito.html");
    window.location.href = "login.html";
  }

  function normalizarTexto(valor) {
    return String(valor || "").trim().toLowerCase();
  }

  function esEnteroPositivo(valor) {
    const n = Number(valor);
    return Number.isInteger(n) && n > 0;
  }

  // Busca la ProductoVariante real en la API para validar existencia y stock
  async function obtenerVarianteProducto(item, cacheVariantes) {
    const productoId = Number(item.id);
    if (!esEnteroPositivo(productoId)) return null;

    if (!cacheVariantes.has(productoId)) {
      const variantes = await pedir(`/api/productos-variantes/producto/${productoId}`);
      cacheVariantes.set(productoId, Array.isArray(variantes) ? variantes : []);
    }

    const listaVariantes = cacheVariantes.get(productoId);
    const idVarianteGuardado = item.productoVarianteId ?? item.idVariante ?? item.varianteId;

    if (esEnteroPositivo(idVarianteGuardado)) {
      const porId = listaVariantes.find((v) => Number(v.id) === Number(idVarianteGuardado));
      if (porId) return porId;
    }

    const tallaItem = normalizarTexto(item.talla);
    const colorItem = normalizarTexto(item.color);

    return (
      listaVariantes.find((v) => {
        const tallaVar = normalizarTexto(v.tallaNombre);
        const colorVar = normalizarTexto(v.colorNombre);
        const coincideTalla = !tallaItem || tallaVar === tallaItem;
        const coincideColor = !colorItem || colorVar === colorItem;
        return coincideTalla && coincideColor;
      }) || null
    );
  }

  // Valida todos los detalles antes de crear el pedido para no dejar pedidos vacíos
  async function validarYPrepararDetalles(pedido) {
    const detalles = [];
    const cacheVariantes = new Map();
    const cantidadPorVariante = new Map();

    for (const item of pedido) {
      const nombreItem = item.nombre || "Producto";
      const cantidad = Number(item.cantidad);

      if (!Number.isInteger(cantidad) || cantidad < CANTIDAD_MIN || cantidad > CANTIDAD_MAX) {
        throw new Error(
          `La cantidad de "${nombreItem}" debe ser un número entero entre ${CANTIDAD_MIN} y ${CANTIDAD_MAX}.`,
        );
      }

      const variante = await obtenerVarianteProducto(item, cacheVariantes);
      if (!variante || !esEnteroPositivo(variante.id)) {
        throw new Error(
          `No se encontró una variante válida para "${nombreItem}" (${item.talla || "sin talla"} / ${item.color || "sin color"}).`,
        );
      }

      const varianteId = Number(variante.id);
      const acumulado = (cantidadPorVariante.get(varianteId) || 0) + cantidad;
      cantidadPorVariante.set(varianteId, acumulado);

      if (typeof variante.stock === "number") {
        if (variante.stock <= 0) {
          throw new Error(`"${nombreItem}" (${item.talla || ""} ${item.color || ""}) ya no tiene stock disponible.`);
        }
        if (acumulado > variante.stock) {
          throw new Error(
            `Solo hay ${variante.stock} ${variante.stock === 1 ? "unidad disponible" : "unidades disponibles"} de "${nombreItem}" (${item.talla || ""} ${item.color || ""}).`,
          );
        }
      }

      const rawDisenioId = item.disenioId ?? item.disenoId;
      let disenioId = null;
      if (rawDisenioId !== null && rawDisenioId !== undefined && rawDisenioId !== "") {
        if (!esEnteroPositivo(rawDisenioId)) {
          throw new Error(`El diseño asociado a "${nombreItem}" no es válido. Vuelve a guardarlo desde el taller.`);
        }
        disenioId = Number(rawDisenioId);
      }

      detalles.push({
        cantidad,
        disenioId,
        productoVarianteId: varianteId,
      });
    }

    return detalles;
  }

  function extraerMensajeError(error) {
    if (error instanceof ErrorApi && error.campos && typeof error.campos === "object") {
      const mensajesCampos = Object.values(error.campos).filter(Boolean);
      if (mensajesCampos.length > 0) {
        return mensajesCampos.join(" ");
      }
    }
    return error?.message || "No se pudo completar el pedido.";
  }

  // Finalizar pedido (valida detalles y sesión, crea pedido y crea detalles)
  if (botonFinalizarPedido) {
    botonFinalizarPedido.addEventListener("click", async function () {
      const pedido = obtenerPedidoGuardado();
      if (pedido.length === 0) {
        avisar("Tu carrito está vacío.", "error");
        return;
      }

      const envio = obtenerDatosEnvio();
      if (!envio) return;

      // Verificar sesión
      if (!leerToken()) {
        redirigirALogin();
        return;
      }

      enviandoPedido = true;
      actualizarResumenPedido(pedido);

      try {
        // Validar todos los detalles (cantidades, variantes, stock y diseños) antes de crear el pedido
        const detallesPreparados = await validarYPrepararDetalles(pedido);

        // Crear el pedido y todos sus detalles en una sola transacción atómica
        const pedidoCreado = await pedir("/api/pedidos", {
          metodo: "POST",
          cuerpo: {
            envio,
            items: detallesPreparados
          }
        });

        const pedidoId = pedidoCreado?.id;
        if (!esEnteroPositivo(pedidoId)) {
          throw new Error("El servidor no devolvió un id de pedido válido.");
        }

        localStorage.removeItem(CLAVE_STORAGE_CARRITO);
        localStorage.removeItem("miLista");
        inputsEnvio.forEach((input) => {
          input.value = "";
          input.classList.remove("is-invalid");
        });
        renderizarCarrito();
        avisar(`¡Pedido #${pedidoId} creado con éxito!`, "exito");

        if (modalConfirmadoEl && typeof bootstrap !== "undefined") {
          bootstrap.Modal.getOrCreateInstance(modalConfirmadoEl).show();
        }
      } catch (error) {
        console.error("Error al crear el pedido:", error);
        if (error instanceof ErrorApi && (error.status === 401 || error.status === 403)) {
          redirigirALogin();
          return;
        }
        avisar(extraerMensajeError(error), "error");
      } finally {
        enviandoPedido = false;
        actualizarResumenPedido(obtenerPedidoGuardado());
      }
    });
  }

  window.addEventListener("pageshow", renderizarCarrito);
  renderizarCarrito();
});