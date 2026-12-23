import { pedir } from '../api.js';
import { API_URL } from '../config.js';
import { formatoFecha, formatoPrecio, escapar } from '../formato.js';
import { exigirRol, avisar } from '../ui.js';

const ESTADOS_BADGE = {
    PENDIENTE: { texto: 'Pendiente', clase: 'estado-pedido estado-pendiente' },
    PAGADO: { texto: 'Pagado', clase: 'estado-pedido estado-pagado' },
    ENVIADO: { texto: 'Enviado', clase: 'estado-pedido estado-enviado' },
    ENTREGADO: { texto: 'Entregado', clase: 'estado-pedido estado-entregado' },
    CANCELADO: { texto: 'Cancelado', clase: 'estado-pedido estado-cancelado' },
};

let misPedidos = [];
let pedidoAbiertoId = null;

const cuerpoTabla = document.getElementById('cuerpo-tabla-mis-pedidos');
const badgeTotal = document.getElementById('total-mis-pedidos');
const filtroEstado = document.getElementById('filtro-estado-mios');

const modalEl = document.getElementById('modalMiPedido');
const modalIdEl = document.getElementById('mi-pedido-id');
const modalEstadoEl = document.getElementById('mi-pedido-estado');
const modalTotalEl = document.getElementById('mi-pedido-total');
const modalDireccionEl = document.getElementById('mi-pedido-direccion');
const modalItemsEl = document.getElementById('mi-pedido-items');

function formatearDireccion(envio) {
    if (!envio) return 'Sin dirección registrada';
    const partes = [envio.direccion, envio.barrio, envio.ciudad].filter(Boolean);
    const base = partes.join(', ');
    return envio.telefono ? `${base} (Tel: ${envio.telefono})` : base;
}

function renderizarBadgeEstado(estado) {
    const info = ESTADOS_BADGE[estado] ?? { texto: estado || 'Desconocido', clase: 'bg-secondary' };
    return `<span class="badge ${info.clase}">${escapar(info.texto)}</span>`;
}

function resolverImagenPedido(url) {
    if (!url) return '';
    if (url.startsWith('/api/')) return `${API_URL}${url}`;
    if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) return url;
    const limpia = url.startsWith('/') ? url.slice(1) : url;
    return `../${limpia}`;
}

function renderizarTabla(lista) {
    if (!cuerpoTabla) return;

    if (badgeTotal) {
        const n = lista.length;
        badgeTotal.textContent = `Total: ${n} ${n === 1 ? 'pedido' : 'pedidos'}`;
        badgeTotal.className = 'badge bg-tomato fw-semibold';
    }

    if (!lista.length) {
        const hayFiltro = Boolean(filtroEstado?.value);
        cuerpoTabla.innerHTML = hayFiltro
            ? `
                <tr>
                    <td colspan="6" class="text-center py-4 text-muted">
                        No tienes pedidos con el estado seleccionado.
                    </td>
                </tr>`
            : `
                <tr>
                    <td colspan="6" class="text-center py-5">
                        <p class="text-muted mb-3">Aún no has realizado ningún pedido.</p>
                        <div class="d-flex justify-content-center gap-2 flex-wrap">
                            <a href="catalogo.html" class="btn-principal-bs text-decoration-none">Explorar catálogo</a>
                            <a href="taller.html" class="btn-secundario-bs text-decoration-none">Ir al Taller 2D</a>
                        </div>
                    </td>
                </tr>`;
        return;
    }

    cuerpoTabla.innerHTML = lista
        .map((pedido) => {
            const fecha = pedido.fechaCreacion ? formatoFecha(pedido.fechaCreacion) : '—';
            const total = formatoPrecio(pedido.total);
            const destino = pedido.envio?.ciudad || '—';
            return `
                <tr>
                    <td><strong>#${pedido.id}</strong></td>
                    <td class="text-capitalize">${escapar(fecha)}</td>
                    <td>${escapar(destino)}</td>
                    <td class="fw-semibold">${escapar(total)}</td>
                    <td>${renderizarBadgeEstado(pedido.estado)}</td>
                    <td class="text-center">
                        <button
                            type="button"
                            class="btn btn-sm btn-outline-secondary btn-ver-mi-pedido"
                            data-id="${pedido.id}">
                            Ver detalles
                        </button>
                    </td>
                </tr>`;
        })
        .join('');
}

function aplicarFiltro() {
    const estado = filtroEstado?.value || '';
    const filtrados = estado ? misPedidos.filter((p) => p.estado === estado) : misPedidos;
    renderizarTabla(filtrados);
}

function renderizarItems(items) {
    if (!modalItemsEl) return;

    if (!Array.isArray(items) || items.length === 0) {
        modalItemsEl.innerHTML = '<p class="small text-muted mb-0">Este pedido no tiene prendas registradas.</p>';
        return;
    }

    modalItemsEl.innerHTML = items
        .map((item) => {
            const imgProd = resolverImagenPedido(item.productoImagen);
            const metaVariante = [
                item.talla ? `Talla ${escapar(item.talla)}` : null,
                item.color ? escapar(item.color) : null,
            ]
                .filter(Boolean)
                .join(' · ');

            let htmlDisenio = '<span class="pedido-sin-disenio">Sin diseño personalizado</span>';
            if (item.disenio) {
                const imgDisenio = resolverImagenPedido(item.disenio.imagen);
                const tipoDisenio = escapar(item.disenio.categoriaDisenio || 'Personalizado');
                const extraPrecio = item.disenio.precioAdicional
                    ? ` (+${formatoPrecio(item.disenio.precioAdicional)})`
                    : '';
                const enlaceArte = imgDisenio
                    ? `<a href="${escapar(imgDisenio)}" target="_blank" rel="noopener noreferrer" class="pedido-disenio-link">Ver arte <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i></a>`
                    : '';
                const thumbDisenio = imgDisenio
                    ? `<img src="${escapar(imgDisenio)}" alt="Diseño personalizado" class="pedido-disenio-thumb">`
                    : '';
                htmlDisenio = `
                    <div class="pedido-disenio-bloque">
                        ${thumbDisenio}
                        <div class="pedido-disenio-info">
                            <span class="pedido-disenio-etiqueta"><i class="bi bi-brush" aria-hidden="true"></i> ${tipoDisenio}${extraPrecio}</span>
                            ${enlaceArte}
                        </div>
                    </div>`;
            }

            return `
                <article class="pedido-item-card">
                    <div class="pedido-item-fila">
                        ${imgProd ? `<img src="${escapar(imgProd)}" alt="${escapar(item.productoNombre)}" class="pedido-item-thumb">` : ''}
                        <div class="pedido-item-datos">
                            <div class="pedido-item-titulo">
                                <strong>${escapar(item.productoNombre || 'Producto')}</strong>
                                <span class="pedido-item-cantidad">× ${item.cantidad}</span>
                            </div>
                            ${metaVariante ? `<span class="pedido-item-meta text-capitalize">${metaVariante}</span>` : ''}
                            <span class="pedido-item-subtotal">${formatoPrecio(item.subtotal ?? item.precioUnitario)}</span>
                        </div>
                    </div>
                    ${htmlDisenio}
                </article>`;
        })
        .join('');
}

async function abrirDetalle(id) {
    const pedido = misPedidos.find((p) => p.id === id);
    if (!pedido) return;

    pedidoAbiertoId = pedido.id;
    if (modalIdEl) modalIdEl.textContent = `#${pedido.id}`;
    if (modalEstadoEl) modalEstadoEl.innerHTML = renderizarBadgeEstado(pedido.estado);
    if (modalTotalEl) modalTotalEl.textContent = formatoPrecio(pedido.total);
    if (modalDireccionEl) modalDireccionEl.textContent = formatearDireccion(pedido.envio);
    if (modalItemsEl) {
        modalItemsEl.innerHTML = '<p class="small text-muted mb-0">Cargando prendas del pedido...</p>';
    }

    if (modalEl && typeof bootstrap !== 'undefined') {
        bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }

    try {
        const items = await pedir(`/api/pedidos/${pedido.id}/detalles`);
        if (pedidoAbiertoId === pedido.id) {
            renderizarItems(items);
        }
    } catch (error) {
        console.error('Error cargando detalles de mi pedido:', error);
        if (modalItemsEl && pedidoAbiertoId === pedido.id) {
            modalItemsEl.innerHTML =
                '<p class="small text-danger mb-0">No se pudieron cargar las prendas de este pedido.</p>';
        }
    }
}

async function cargarMisPedidos() {
    if (cuerpoTabla) {
        cuerpoTabla.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-4 text-muted">Cargando tus pedidos...</td>
            </tr>`;
    }

    try {
        const respuesta = await pedir('/api/pedidos/mios');
        misPedidos = Array.isArray(respuesta) ? respuesta : [];
        aplicarFiltro();
    } catch (error) {
        console.error('Error al cargar mis pedidos:', error);
        if (cuerpoTabla) {
            cuerpoTabla.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-4 text-danger">
                        ${escapar(error.message || 'No se pudieron cargar tus pedidos.')}
                    </td>
                </tr>`;
        }
        avisar(error.message || 'No se pudieron cargar tus pedidos.', 'error');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (!exigirRol('CLIENTE', 'ADMIN')) return;

    cuerpoTabla?.addEventListener('click', (e) => {
        const boton = e.target.closest('.btn-ver-mi-pedido');
        if (!boton) return;
        abrirDetalle(Number(boton.dataset.id));
    });

    filtroEstado?.addEventListener('change', aplicarFiltro);

    cargarMisPedidos();
});
