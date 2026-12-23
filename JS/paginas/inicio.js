import { pedir, ErrorApi } from '../api.js';
import { API_URL } from '../config.js';
import { escapar } from '../formato.js';
import { avisar, conCarga } from '../ui.js';

function resolverImagenInicio(url) {
  if (!url) return '';
  if (url.startsWith('/api/')) return `${API_URL}${url}`;
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  return url.startsWith('/') ? url.slice(1) : url;
}

async function cargarDestacadosMasPedidos() {
  const tarjetas = Array.from(document.querySelectorAll('.seccion-destacados .destacado-card'));
  if (tarjetas.length === 0) return;

  try {
    const destacados = await pedir('/api/productos/destacados?limite=3');
    if (!Array.isArray(destacados) || destacados.length < 3) return;

    tarjetas.slice(0, 3).forEach((card, idx) => {
      const prod = destacados[idx];
      if (!prod) return;

      const nombreEl = card.querySelector('.destacado-nombre');
      if (nombreEl && prod.nombre) {
        nombreEl.textContent = prod.nombre;
      }

      const imgEl = card.querySelector('.destacado-media img');
      const nuevaUrl = resolverImagenInicio(prod.imagenUrl);
      if (imgEl && nuevaUrl) {
        imgEl.src = nuevaUrl;
        imgEl.alt = `${prod.nombre} personalizable de Blank Space`;
      }
    });
  } catch {
    // Mantiene el contenido estático de respaldo si la API no está disponible
  }
}

function renderizarEstrellas(calificacion) {
  const n = Math.max(1, Math.min(5, Number(calificacion) || 5));
  let html = '';
  for (let i = 1; i <= 5; i += 1) {
    html += `<i class="bi ${i <= n ? 'bi-star-fill' : 'bi-star'}" aria-hidden="true"></i>`;
  }
  return html;
}

function renderizarResenasEnCarrusel(resenas) {
  const carrusel = document.getElementById('carrusel-comentarios');
  if (!carrusel || !Array.isArray(resenas) || resenas.length === 0) return;

  const indicadores = carrusel.querySelector('.carousel-indicators');
  const inner = carrusel.querySelector('.carousel-inner');
  if (!indicadores || !inner) return;

  indicadores.innerHTML = resenas
    .map(
      (_, idx) => `
      <button
        type="button"
        data-bs-target="#carrusel-comentarios"
        data-bs-slide-to="${idx}"
        class="${idx === 0 ? 'active' : ''}"
        ${idx === 0 ? 'aria-current="true"' : ''}
        aria-label="Reseña ${idx + 1}"
      ></button>`,
    )
    .join('');

  inner.innerHTML = resenas
    .map((r, idx) => {
      const cal = Math.max(1, Math.min(5, Number(r.calificacion) || 5));
      const fecha = r.fechaCreacion
        ? new Date(r.fechaCreacion).toLocaleDateString('es-CO', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })
        : 'Cliente verificado';
      return `
        <div class="carousel-item${idx === 0 ? ' active' : ''}">
          <article class="resena-slide-bs">
            <div class="resena-estrellas" aria-label="Calificación: ${cal} de 5 estrellas">
              ${renderizarEstrellas(cal)}
            </div>
            <p class="resena-texto resena-texto-carrusel">«${escapar(r.comentario)}»</p>
            <footer class="resena-pie">
              <strong class="resena-autor">${escapar(r.autor || 'Cliente Blank Space')}</strong>
              <span class="resena-meta">${escapar(fecha)}</span>
            </footer>
          </article>
        </div>`;
    })
    .join('');
}

async function cargarResenasReales() {
  try {
    const resenas = await pedir('/api/resenas');
    if (Array.isArray(resenas) && resenas.length > 0) {
      renderizarResenasEnCarrusel(resenas);
    }
  } catch {
    // Mantiene las reseñas de respaldo si la API no está disponible
  }
}

function inicializarFormularioResena() {
  const form = document.getElementById('form-nueva-resena');
  const modalEl = document.getElementById('modalResena');
  const inputCalificacion = document.getElementById('resena-calificacion');
  const inputComentario = document.getElementById('resena-comentario');
  const alertaEl = document.getElementById('alerta-resena');
  if (!form || !inputCalificacion || !inputComentario) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (alertaEl) {
      alertaEl.className = 'alerta-inline d-none mb-3';
      alertaEl.textContent = '';
    }

    const calificacion = Number(inputCalificacion.value) || 5;
    const comentario = inputComentario.value.trim();

    if (comentario.length < 10) {
      if (alertaEl) {
        alertaEl.className = 'alerta-inline alerta-inline--error mb-3';
        alertaEl.textContent = 'Escribe al menos 10 caracteres en tu reseña.';
      }
      return;
    }

    const btn = form.querySelector('button[type="submit"]');
    try {
      await conCarga(btn, 'Publicando...', async () => {
        await pedir('/api/resenas', {
          metodo: 'POST',
          cuerpo: { calificacion, comentario },
        });
      });

      form.reset();
      if (modalEl && typeof window.bootstrap !== 'undefined') {
        window.bootstrap.Modal.getInstance(modalEl)?.hide();
      }
      avisar('¡Gracias por compartir tu reseña!', 'exito');
      await cargarResenasReales();
    } catch (error) {
      const msg =
        error instanceof ErrorApi
          ? error.message
          : 'No se pudo publicar tu reseña. Intenta de nuevo.';
      if (alertaEl) {
        alertaEl.className = 'alerta-inline alerta-inline--error mb-3';
        alertaEl.textContent = msg;
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  cargarDestacadosMasPedidos();
  cargarResenasReales();
  inicializarFormularioResena();
});
