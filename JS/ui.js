import { usuarioActual, cerrarSesion } from './sesion.js';

const NOMBRES_DE_ROL = { CLIENTE: 'Cliente', ADMIN: 'Admin' };
const CLAVE_AVISO_PENDIENTE = 'bs_aviso_pendiente';
const MAX_AVISOS_VISIBLES = 4;

const CONFIG_AVISO = {
    exito: { icono: 'bi-check-lg', etiqueta: 'Listo', role: 'status', live: 'polite', duracion: 4800 },
    error: { icono: 'bi-exclamation-lg', etiqueta: 'Atención', role: 'alert', live: 'assertive', duracion: 6500 },
    info: { icono: 'bi-info-lg', etiqueta: 'Aviso', role: 'status', live: 'polite', duracion: 5000 }
};

function normalizarTipoAviso(tipo) {
    if (tipo === 'error' || tipo === 'danger') return 'error';
    if (tipo === 'info' || tipo === 'warning' || tipo === 'aviso') return 'info';
    return 'exito';
}

function obtenerZonaAvisos() {
    let zona = document.querySelector('#avisos');
    if (!zona) {
        zona = document.createElement('div');
        zona.id = 'avisos';
        document.body.append(zona);
    } else {
        zona.classList.remove('position-fixed', 'bottom-0', 'end-0', 'p-3');
        zona.removeAttribute('style');
    }
    zona.classList.add('avisos-bs');
    zona.setAttribute('aria-live', 'polite');
    zona.setAttribute('aria-relevant', 'additions');
    return zona;
}

export function guardarAvisoPendiente(mensaje, tipo = 'exito') {
    if (!mensaje) return;
    try {
        sessionStorage.setItem(
            CLAVE_AVISO_PENDIENTE,
            JSON.stringify({ mensaje: String(mensaje), tipo: normalizarTipoAviso(tipo) })
        );
    } catch {
        // Ignorar si sessionStorage no está disponible
    }
}

function mostrarAvisoPendiente() {
    try {
        const guardado = sessionStorage.getItem(CLAVE_AVISO_PENDIENTE);
        if (!guardado) return;
        sessionStorage.removeItem(CLAVE_AVISO_PENDIENTE);
        const datos = JSON.parse(guardado);
        if (datos?.mensaje) {
            avisar(datos.mensaje, datos.tipo || 'exito');
        }
    } catch {
        // Ignorar datos inválidos o almacenamiento bloqueado
    }
}


function obtenerBaseRaiz() {
    const ruta = location.pathname.toLowerCase();
    if (ruta.includes('/html/admin/')) return '../../';
    if (ruta.includes('/html/')) return '../';
    return '';
}

export function prepararEncabezado() {
    const usuario = usuarioActual();
    const base = obtenerBaseRaiz();
    
    document.querySelectorAll('[data-ver]').forEach(elemento => {
        const regla = elemento.dataset.ver;
        let visible = true;
        if (regla === 'sin-sesion') visible = !usuario;
        else if (regla === 'con-sesion') visible = Boolean(usuario);
        else visible = Boolean(usuario) && regla.split(',').includes(usuario.rol);
        elemento.hidden = !visible;
        elemento.classList.toggle('d-none', !visible);
    });

    const pagina = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.menu a, .navbar-bs .nav-link').forEach(enlace => {
        const hrefArchivo = enlace.getAttribute('href')?.split('/').pop();
        if (hrefArchivo === pagina) {
            enlace.setAttribute('aria-current', 'page');
            enlace.classList.add('active');
        }
    });

    // Sincronizar contador del carrito en navbar (también al volver con Atrás / bfcache)
    const sincronizarBadgeCarrito = () => {
        try {
            const pedido = JSON.parse(localStorage.getItem('miPedido')) || [];
            const totalItems = pedido.reduce((acc, item) => acc + Number(item.cantidad || 1), 0);
            document.querySelectorAll('.carrito .badge').forEach(badge => {
                badge.textContent = totalItems > 0 ? String(totalItems) : '';
            });
        } catch {
            // Ignorar si localStorage no está disponible
        }
    };
    sincronizarBadgeCarrito();
    window.addEventListener('pageshow', sincronizarBadgeCarrito);
    window.addEventListener('storage', sincronizarBadgeCarrito);

    // Respetar prefers-reduced-motion y conectar botón de pausa/reanudación en carruseles
    const prefiereSinMovimiento = Boolean(
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
    if (prefiereSinMovimiento) {
        document.querySelectorAll('.carousel[data-bs-ride="carousel"]').forEach(carrusel => {
            carrusel.removeAttribute('data-bs-ride');
            carrusel.setAttribute('data-bs-interval', 'false');
            window.bootstrap?.Carousel.getInstance(carrusel)?.pause();
        });
    }

    document.querySelectorAll('[data-pausa-carrusel]').forEach(boton => {
        const selector = boton.getAttribute('data-pausa-carrusel');
        const carrusel = selector ? document.querySelector(selector) : null;
        if (!carrusel) return;

        let pausado = prefiereSinMovimiento;
        const actualizarBoton = () => {
            boton.setAttribute('aria-pressed', String(pausado));
            boton.setAttribute(
                'aria-label',
                pausado ? 'Reanudar carrusel principal' : 'Pausar carrusel principal'
            );
            const icono = boton.querySelector('i');
            const texto = boton.querySelector('span');
            if (icono) icono.className = pausado ? 'bi bi-play-fill' : 'bi bi-pause-fill';
            if (texto) texto.textContent = pausado ? 'Reanudar' : 'Pausar';
        };
        actualizarBoton();

        boton.addEventListener('click', () => {
            const instancia = window.bootstrap?.Carousel.getOrCreateInstance(carrusel);
            if (!instancia) return;
            pausado = !pausado;
            if (pausado) instancia.pause();
            else instancia.cycle();
            actualizarBoton();
        });
    });

    const quien = document.querySelector('#quien');
    if (usuario && quien) {
        quien.replaceChildren();
        const rol = document.createElement('span');
        rol.className = 'rol badge bg-secondary';
        rol.textContent = NOMBRES_DE_ROL[usuario.rol] ?? usuario.rol;
        quien.append(rol);
    }

    const accionesNav = document.querySelector('.navbar-acciones');
    if (usuario && accionesNav && !accionesNav.querySelector('.btn-nav-pedidos')) {
        const enlacePedidos = document.createElement('a');
        enlacePedidos.href = `${base}HTML/mis-pedidos.html`;
        enlacePedidos.className = 'btn-nav-admin btn-nav-pedidos';
        if (pagina === 'mis-pedidos.html') {
            enlacePedidos.setAttribute('aria-current', 'page');
        }
        enlacePedidos.innerHTML = '<i class="bi bi-bag-check" aria-hidden="true"></i><span>Mis pedidos</span>';
        const bloqueSesion = accionesNav.querySelector('.navbar-sesion');
        if (bloqueSesion) {
            accionesNav.insertBefore(enlacePedidos, bloqueSesion);
        } else {
            accionesNav.append(enlacePedidos);
        }
    }

    document.querySelector('#salir')?.addEventListener('click', () => {
        cerrarSesion();
        location.href = `${base}index.html`;
    });

    mostrarAvisoPendiente();
}

export function exigirRol(...roles) {
    const usuario = usuarioActual();
    const base = obtenerBaseRaiz();
    if (!usuario) {
        const volver = encodeURIComponent(location.pathname);
        location.href = `${base}HTML/login.html?volver=${volver}`;
        return false;
    }
    if (roles.length && !roles.includes(usuario.rol)) {
        const contenedor = document.querySelector('main') ?? document.body;
        contenedor.innerHTML = `
            <section class="aviso-pagina">
                <h1>Esta sección no es para tu cuenta</h1>
                <p>Ingresaste como ${NOMBRES_DE_ROL[usuario.rol] ?? usuario.rol}. Si necesitas otro permiso, pídeselo al equipo de Blank Space.</p>
                <a class="boton" href="${base}index.html">Ver inicio</a>
            </section>`;
        return false;
    }
    return true;
}

export function leerFormulario(formulario) {
    return Object.fromEntries(new FormData(formulario).entries());
}

export function mostrarErrores(formulario, errores) {
    limpiarErrores(formulario);
    Object.entries(errores).forEach(([campo, mensaje]) => {
        const entrada = formulario.elements[campo];
        const espacio = formulario.querySelector(`#error-${campo}`);
        if (entrada) entrada.setAttribute('aria-invalid', 'true');
        if (espacio) espacio.textContent = mensaje;
    });
    const primero = formulario.querySelector('[aria-invalid="true"]');
    primero?.focus();
    return Object.keys(errores).length > 0;
}

export function limpiarErrores(formulario) {
    formulario.querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'));
    formulario.querySelectorAll('.campo-error').forEach(e => (e.textContent = ''));
    const general = formulario.querySelector('.error-general');
    if (general) general.textContent = '';
}

export function mostrarErrorGeneral(formulario, mensaje) {
    const general = formulario.querySelector('.error-general');
    if (general) general.textContent = mensaje;
}

export function avisar(mensaje, tipo = 'exito', opciones = {}) {
    if (!mensaje) return null;

    const zona = obtenerZonaAvisos();
    const tipoNormalizado = normalizarTipoAviso(tipo);
    const config = CONFIG_AVISO[tipoNormalizado];
    const duracion = Number.isFinite(opciones.duracion) ? opciones.duracion : config.duracion;
    const etiquetaTexto = opciones.etiqueta ?? config.etiqueta;

    while (zona.children.length >= MAX_AVISOS_VISIBLES) {
        zona.firstElementChild?.remove();
    }

    const aviso = document.createElement('div');
    aviso.className = `aviso aviso-${tipoNormalizado}`;
    aviso.setAttribute('role', config.role);
    aviso.setAttribute('aria-live', config.live);

    const iconoWrap = document.createElement('span');
    iconoWrap.className = 'aviso-icono';
    iconoWrap.setAttribute('aria-hidden', 'true');
    const icono = document.createElement('i');
    icono.className = `bi ${config.icono}`;
    iconoWrap.append(icono);

    const cuerpo = document.createElement('div');
    cuerpo.className = 'aviso-cuerpo';

    const etiqueta = document.createElement('span');
    etiqueta.className = 'aviso-etiqueta';
    etiqueta.textContent = etiquetaTexto;

    const texto = document.createElement('p');
    texto.className = 'aviso-texto';
    texto.textContent = String(mensaje);

    cuerpo.append(etiqueta, texto);

    const botonCerrar = document.createElement('button');
    botonCerrar.type = 'button';
    botonCerrar.className = 'aviso-cerrar';
    botonCerrar.setAttribute('aria-label', 'Cerrar notificación');
    const iconoCerrar = document.createElement('i');
    iconoCerrar.className = 'bi bi-x-lg';
    iconoCerrar.setAttribute('aria-hidden', 'true');
    botonCerrar.append(iconoCerrar);

    aviso.append(iconoWrap, cuerpo, botonCerrar);
    zona.append(aviso);

    let temporizador = null;
    let cerrado = false;

    const cerrar = () => {
        if (cerrado) return;
        cerrado = true;
        if (temporizador) clearTimeout(temporizador);
        const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (sinMovimiento) {
            aviso.remove();
            return;
        }
        aviso.classList.add('aviso-saliendo');
        setTimeout(() => aviso.remove(), 200);
    };

    const programarCierre = () => {
        if (duracion <= 0 || cerrado) return;
        if (temporizador) clearTimeout(temporizador);
        temporizador = setTimeout(cerrar, duracion);
    };

    const pausarCierre = () => {
        if (temporizador) {
            clearTimeout(temporizador);
            temporizador = null;
        }
    };

    botonCerrar.addEventListener('click', cerrar);
    aviso.addEventListener('mouseenter', pausarCierre);
    aviso.addEventListener('mouseleave', programarCierre);
    aviso.addEventListener('focusin', pausarCierre);
    aviso.addEventListener('focusout', programarCierre);

    programarCierre();
    return aviso;
}

export async function conCarga(boton, textoCargando, tarea) {
    const textoOriginal = boton.textContent;
    boton.disabled = true;
    boton.textContent = textoCargando;
    try {
        return await tarea();
    } finally {
        boton.disabled = false;
        boton.textContent = textoOriginal;
    }
}