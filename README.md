# Blank Space — Frontend

Aplicación web de comercio electrónico y **Taller 2D** para personas y marcas que quieren personalizar camisetas, gorras y medias bajo demanda sin depender de software de diseño externo. Permite subir arte propio sobre la prenda, calcular precios según técnica (*estampado* o *bordado*), completar pedidos con autenticación JWT y administrar inventario y órdenes desde un panel dedicado.

**Demo en vivo:** https://jhonatanreyes276.github.io/ProyectoFinal-Frontend/

```mermaid
flowchart LR
  UI["Frontend Estático<br/>HTML · CSS Modular · ES Modules"] -->|REST + JWT| API["blank-space-api<br/>Spring Boot (Render)"]
  UI -->|Upload imágenes admin| SB["Supabase Storage<br/>Bucket productos"]
  API --> DB[("PostgreSQL")]
```

---

## Requisitos previos

- **Navegador moderno** con soporte para ES Modules y HTML5 Canvas (Chrome/Edge >= 110, Firefox >= 110 o Safari >= 16).
- **Servidor HTTP local** (uno de los siguientes):
  - **Python >= 3.10** (recomendado para levantar rápido en local), o
  - **Node.js >= 20** (para `npx serve` y validación de sintaxis con `node --check`), o
  - Extensión **Live Server** en VS Code.
- **Backend activo:** instancia de `blank-space-api` en Render o ejecutándose en local.

---

## Instalación y configuración

1. Clona el repositorio y entra en la carpeta:

```bash
git clone https://github.com/Camilo-Forero04/proyecto-final-frontend.git
cd proyecto-final-frontend
```

2. Configura los endpoints en `JS/config.js` según tu entorno (no requiere `npm install` ni compilación):

| Variable (`JS/config.js`) | Requerida | Qué controla |
| :--- | :--- | :--- |
| `API_URL` | Sí | URL base de `blank-space-api` (p. ej. `http://localhost:8080` en local o tu servicio en Render). |
| `SUPABASE_URL` | Opcional* | URL de tu proyecto de Supabase para subir imágenes de producto desde el panel admin. |
| `SUPABASE_ANON_KEY` | Opcional* | Clave pública (*publishable/anon*) de Supabase Storage. Nunca coloques claves `service_role`. |
| `SUPABASE_BUCKET` | Opcional* | Nombre del bucket público de Storage (por defecto `productos`). |

*\*Si `SUPABASE_URL` o `SUPABASE_ANON_KEY` están vacíos, el panel admin sube las imágenes automáticamente al respaldo binario del backend (`POST /api/imagenes-producto/subir`).*

---

## Uso y ejecución

### Desarrollo local

Sirve el proyecto en el puerto `5500` (el origen autorizado por defecto en `CORS_ORIGENES` del backend):

```bash
python3 -m http.server 5500 --bind 127.0.0.1
```

Abre `http://127.0.0.1:5500` en tu navegador. *(Si prefieres VS Code, abre `index.html` con **Live Server** en el puerto `5500`.)*

### Producción

El frontend es 100% estático: cualquier push a la rama publicada en GitHub Pages despliega directamente `index.html`, `HTML/`, `CSS/`, `JS/` e `IMG/` sin paso de build.

---

## Comandos principales

```bash
# Levantar servidor local en el puerto configurado para CORS
python3 -m http.server 5500 --bind 127.0.0.1

# Validar sintaxis de todos los módulos JavaScript (Node.js >= 20)
for f in JS/*.js JS/paginas/*.js JS/paginas/admin/*.js; do node --check "$f" || exit 1; done
```

---

## Estructura de carpetas

```text
proyecto-final-frontend/
├── index.html                   # Inicio (Hero, Destacados top 3 y Reseñas reales)
├── DESIGN.md                    # Sistema de diseño, tokens WCAG AA y guía visual
├── HTML/
│   ├── catalogo.html            # Catálogo filtrable y offcanvas "Mi lista"
│   ├── taller.html              # Taller 2D interactivo sobre Canvas
│   ├── vista-carrito.html       # Carrito, datos de envío y creación de pedido
│   ├── login.html               # Inicio de sesión, registro y recuperación
│   ├── sobre-nosotros.html      # Historia, pilares y equipo
│   ├── contacto.html            # Formulario de contacto validado
│   ├── vistasPedidos.html       # Gestión de pedidos, estados y diseños (ADMIN)
│   └── Admin/
│       └── admin.html           # Inventario, matriz de stock y CRUD (ADMIN)
├── CSS/
│   ├── tokens.css               # Variables globales de color, tipografía y swatches
│   ├── base.css                 # Reset, navbar, footer, botones base y reduced-motion
│   ├── componentes.css          # Toasts, alertas inline, chips y badges de estado
│   └── paginas/                 # Hojas aisladas por vista (inicio, catalogo, taller, etc.)
├── JS/
│   ├── config.js                # URLs de API y Supabase Storage
│   ├── api.js                   # Cliente HTTP con timeout y manejo de errores JWT
│   ├── sesion.js                # Gestión de token JWT en sessionStorage
│   ├── ui.js                    # Navbar por rol, toasts y estados de carga
│   ├── formato.js               # Formateo de precios, fechas y escape XSS
│   ├── contacto.js              # Validación de contacto
│   ├── pedidosAdmin.js          # Listado, filtros y detalle con diseños de pedidos
│   └── paginas/                 # Controladores por vista + sub-módulos de admin/
├── IMG/                         # Activos WebP, favicon.svg e imágenes de catálogo
└── data-base/                   # Dump SQL de referencia y diagrama ER (PostgreSQL)
```

Para detalles de paleta, tipografía, componentes y criterios de accesibilidad, consulta [DESIGN.md](DESIGN.md).

---

## API y endpoints principales

El frontend consume `blank-space-api` (documentación interactiva disponible en `<API_URL>/swagger-ui.html`):

- **Autenticación:** `POST /api/auth/login`, `POST /api/auth/registro`, recuperación de contraseña.
- **Catálogo y destacados:** `GET /api/productos`, `GET /api/productos/destacados`, `GET /api/productos-variantes`, `GET /api/imagenes-producto`.
- **Reseñas:** `GET /api/resenas`, `POST /api/resenas`, `DELETE /api/resenas/{id}`.
- **Taller y pedidos:** `POST /api/diseños`, `POST /api/pedidos`, `POST /api/detalle_pedidos`, `GET /api/pedidos/{id}/detalles`, `PUT /api/pedidos/{id}/estado`.

---

## Despliegue

- **Frontend:** publicado automáticamente en **GitHub Pages** desde la rama principal.
- **Backend:** servicio Docker/Spring Boot en **Render** conectado a **PostgreSQL**.
- **Imágenes:** bucket público `productos` en **Supabase Storage** (con respaldo en `/api/imagenes-producto/{id}/archivo`).

---

## Equipo

| Integrante | GitHub |
| :--- | :--- |
| Camilo Alexander Forero Mancilla | [@Camilo-Forero04](https://github.com/Camilo-Forero04) |
| Isaac Alarcón | [@IzaacAO](https://github.com/IzaacAO) |
| David Marca | [@DeVdMarca](https://github.com/DeVdMarca) |
| Jhonatan Reyes | [@JhonatanReyes276](https://github.com/JhonatanReyes276) |
| Nycol Vanesa Vera Montaño | [@nyckveramon-dotcom](https://github.com/nyckveramon-dotcom) |
