# Sistema de Diseño y Arquitectura Frontend — Blank Space

Guía viva del sistema visual, componentes y arquitectura del frontend de **Blank Space** (tienda de prendas personalizables con Taller 2D y panel de administración).

---

## 1. Principios y Dirección Visual

**Concepto:** **«Rompe el lienzo»**. La experiencia evoca la mesa de trabajo de un estudio creativo —expresiva, editorial y táctil—, manteniendo flujos de compra y administración claros y directos.

- **Stack:** HTML5 semántico, CSS modular nativo, Bootstrap 5.3.8, Bootstrap Icons 1.11.3 y JavaScript ES Modules. Sin frameworks ni pasos de compilación (*deploy* directo en GitHub Pages / servidor estático).
- **Equilibrio entre expresión y claridad:**
  - **Zonas expresivas (`Inicio` y `Nosotros`):** rejilla asimétrica, recortes rotados entre `-6°` y `6°`, contrastes fuertes de escala y desfases verticales.
  - **Zonas operativas (`Catálogo`, `Taller 2D`, `Carrito`, `Acceso`, `Admin` y `Pedidos`):** superficies blancas limpias, alineación estricta y lectura rápida.
- **Legibilidad primero:** los párrafos, formularios y tablas nunca se rotan ni se superponen. En móvil (`360px`) se pasa a una columna conservando identidad y reduciendo superposiciones.

---

## 2. Fundamentos Visuales (`CSS/tokens.css`)

### Paleta de color y contraste (WCAG 2.2 AA)

| Token | Hex | Uso principal | Regla de contraste |
| :--- | :--- | :--- | :--- |
| `--soft-linen` | `#e8e2d5` | Lienzo base y fondos de sección | Texto en `#22252a` (`11.8:1`) |
| `--shadow-gray` | `#22252a` | Tinta principal, navbar, footer, bordes y sombras | Texto `#ffffff` o `#e8e2d5` sobre oscuro |
| `--white` | `#ffffff` | Superficies de tarjetas, tablas, inputs y modales | Texto `#22252a` (`15.1:1`) |
| `--tomato` | `#ff6b4a` | Acento exclusivo para acciones principales y señales activas | Siempre con texto `#22252a` (nunca texto blanco) |
| `--tomato-fill` | `#c73e1d` | Badges, botones/estados oscuros de alerta | Texto `#ffffff` (`5.05:1` AA) |
| `--tomato-ink` | `#b33618` | Precios, estados *Cancelado*/*Bajo*/*Agotado* y enlaces activos | Sobre `#ffffff` (`6.0:1`) y `#e8e2d5` (`5.0:1`) |
| `--glaucous` / `--glaucous-pill` | `#7284a8` / `#8fa2c4` | Uso estrictamente decorativo (cintas, sombras de acento, etiquetas) | Texto `#22252a` sobre `--glaucous-pill` |
| `--status-success` | `#146c43` | Confirmaciones de éxito en toasts y alertas | Texto `#ffffff` (`6.3:1` AA) |

### Tipografía
- **Títulos (`--font-title`):** `Space Grotesk` (700). En hero: `clamp(3.5rem, 12vw, 10rem)` con interlineado `0.9` y tracking ajustado (`-0.03em` / `-0.04em`).
- **Cuerpo (`--font-text`):** `Inter` (400–600), mínimo `16px` en cuerpo y `14px` en navegación, badges y metadatos.

### Geometría, sombras y ritmo
- **Esquinas:** `0px` en bloques, tarjetas, tablas, inputs y modales; `999px` en botones y píldoras de estado.
- **Bordes:** `2px solid #22252a` en contenedores estructurales; `1.5px` en badges y celdas internas de matriz/tabla.
- **Sombras duras:** `8px 8px 0 #22252a` en escritorio (`>= 768px`) y `4px 4px 0 #22252a` en móvil.
- **Espaciado:** múltiplos de `8px`; ritmo entre bloques de `96px` en escritorio y `64px` en móvil.
- **Jerarquía de acción:** un solo botón principal tomate (`#ff6b4a`) por pantalla o modal; acciones secundarias delineadas en `#22252a` o lino.
- **Identidad de marca y favicon (`IMG/favicon.svg`):** bloque cuadrado blanco `0px` con marco `#22252a`, monograma geométrico **BS** alineado a grilla (`64×64`) y sombra dura desplazada `#ff6b4a`, coherente con el bloque rotado `-4°` del navbar.

---

## 3. Arquitectura Desacoplada

### CSS en 3 capas (`CSS/`)
Cada página HTML carga exclusivamente `tokens.css` → `base.css` → `componentes.css` → su hoja de vista en `CSS/paginas/`, evitando colisiones de cascada y CSS innecesario.

```text
CSS/
├── tokens.css              # Variables globales (color, tipografía, swatches)
├── base.css                # Reset, tipografía, navbar, footer, botones/bloques base, reduced-motion
├── componentes.css         # Encabezados internos, alertas/toasts, chips de talla/color, badges de estado
└── paginas/
    ├── inicio.css          # Hero collage, cinta diagonal, cómo funciona, destacados, reseñas, cierre
    ├── catalogo.css        # Panel de filtros, grid de productos, offcanvas "Mi lista"
    ├── taller.css          # Mesa de diseño 2D, controles de arte, vista previa
    ├── carrito.css         # Artículos del carrito, resumen sticky y formulario de envío
    ├── nosotros.css        # Hero editorial, carrusel, pilares asimétricos, muro de equipo, CTA
    ├── contacto.css        # Datos de estudio y formulario de contacto
    ├── login.css           # Escenario de grilla técnica, cortina 3D desktop y pestañas móvil
    └── admin.css           # Tabla clara, columna Stock, modales de producto/variantes y pedidos
```

### JavaScript modular (`JS/`)
- **Núcleo compartido:** `config.js`, `api.js`, `sesion.js`, `formato.js`, `ui.js`, `contacto.js`, `pedidosAdmin.js`.
- **Controladores por vista (`JS/paginas/`):** `inicio.js`, `catalogo.js`, `taller.js`, `carrito.js`, `login.js`, y sub-módulos `admin/` (`apiAdmin.js`, `tablaAdmin.js`, `modalProducto.js`, `utilidades.js`).
- **Imágenes (`IMG/`):** activos del frontend optimizados en **WebP** con `width`, `height` y `loading="lazy"` fuera del hero. Las fotos de producto en producción se alojan en **Supabase Storage** (bucket `productos`), con respaldo de carga binaria en el backend (`/api/imagenes-producto/subir` y `/api/imagenes-producto/{id}/archivo`).

---

## 4. Componentes Compartidos

### Navegación global (`.navbar-bs`)
- Presente en las 9 vistas con orden fijo: **Inicio**, **Catálogo**, **Taller 2D**, **Nosotros**, **Contacto** (`>= 14px`).
- Página activa marcada con subrayado tomate grueso tipo cinta (`::after`).
- Sesión gestionada por `JS/ui.js` conservando `id="quien"`, `id="salir"` y `data-ver`: acceso único delineado **Panel admin** para `ADMIN`, botón **Salir** delineado en lino (sin rojo) y carrito `44×44px` con contador tomate siempre visible en móvil y tablet (`navbar-expand-lg`).

### Sistema unificado de alertas (`JS/ui.js` + `CSS/componentes.css`)
Reemplaza todos los `alert()` nativos del navegador mediante un enfoque híbrido:
- **Toasts flotantes (`avisar(mensaje, tipo)`):** auto-crean `#avisos.avisos-bs`, admiten `exito`, `error` e `info` con borde `2px`, franja lateral interna `6px`, ícono de Bootstrap Icons, botón cerrar `44×44px`, pausa al pasar el cursor y `role="alert"`/`role="status"`. `guardarAvisoPendiente()` preserva notificaciones tras redirecciones (p. ej. al iniciar sesión).
- **Banners inline (`.alerta-inline`):** usados dentro de formularios (`#alertaLogin`, `#alertaRegistro`, `#alertaRecuperar`, `#alerta-resena`) para que los errores de validación no desaparezcan automáticamente mientras el usuario corrige sus datos.

### Chips de talla, muestras de color y estados de pedido
- **Selectores compartidos:** `.chip-talla`, `.chip-texto`, `.circulo` y `.color-*` viven en `CSS/componentes.css` para compartirse entre **Catálogo** y **Taller 2D**.
- **Etiquetas de estado de pedido (`.badge.estado-pedido`):** píldoras (`999px`, borde `1.5px`, `14px`, ícono Bootstrap Icons vía `::before`):
  - **Pendiente:** blanco, borde `#22252a`, reloj + punto tomate `#ff6b4a` (indica acción requerida).
  - **Pagado:** lino `#e8e2d5`, billete.
  - **Enviado:** azul suave `#b9c5dd`, camión.
  - **Entregado:** `#22252a`, texto blanco, check.
  - **Cancelado:** blanco, borde y texto `#b33618`, equis.

---

## 5. Vistas del Sitio

| Vista | Enfoque de diseño y funcionalidades clave |
| :--- | :--- |
| **Inicio** (`index.html`) | 1) **Hero collage** con estampado original SVG (*CREA SIN MOLDE*) sobre camiseta rotada `-6°`, etiqueta **Taller 2D** en la manga y CTAs directos. 2) **Cinta diagonal** continua (pausa al hover y en `reduced-motion`). 3) **Cómo funciona** en zigzag con párrafos rectos. 4) **Destacados** (layout asimétrico aprobado 1+2, alimentado por `GET /api/productos/destacados`). 5) **Reseñas** en carrusel interactivo conectado a `GET/POST /api/resenas` + modal para clientes con sesión. 6) **Cierre** a 2 columnas. |
| **Catálogo** (`HTML/catalogo.html`) | Panel de filtros blanco, chips de talla y color, tarjetas de producto en grilla (`1` columna en `360px`) y offcanvas **Mi lista**. |
| **Taller 2D** (`HTML/taller.html`) | Lienzo interactivo arriba y controles debajo en móvil; selectores de talla/color, carga de arte (PNG/JPG/WEBP), estilos (*Estampado* / *Bordado*) y barra de estado inline (`#mensajeEstado`). |
| **Carrito** (`HTML/vista-carrito.html`) | Tarjetas dinámicas unificadas, resumen `sticky` acotado a `>= 992px` para evitar solapes con el footer en móvil, y toasts de validación. |
| **Nosotros** (`HTML/sobre-nosotros.html`) | Hero editorial con carrusel, pilares asimétricos y sección **El equipo**: retratos `4:5` del mismo tamaño (`310×388px` en escritorio), rotados y desfasados, con las dos tarjetas inferiores en formato horizontal y retratos enderezados. |
| **Contacto** (`HTML/contacto.html`) | Tarjetas de datos de estudio + formulario con validación inline y acción única en tomate. |
| **Acceso** (`HTML/login.html`) | Fondo de grilla técnica sobre lino, cortina 3D en escritorio (pestañas en móvil), recuperación de contraseña en 2 pasos y alertas inline. |
| **Panel Admin** (`HTML/Admin/admin.html`) | Tabla clara (`#ffffff`, texto `#22252a`, bordes finos), columna **Stock** con total + píldora *Disponible* / *Bajo* (`<= 5`) / *Agotado* (`0`) + enlace compacto **Ver tallas** (`44px`), modal de variantes con **matriz color × talla**, y modal **Crear/Editar producto** en 2 columnas con matriz editable y total en vivo. |
| **Gestión de Pedidos** (`HTML/vistasPedidos.html`) | Buscador, filtro por estado, píldoras de estado unificadas y modal de detalle que muestra las prendas pedidas y la vista previa + descarga del diseño personalizado (`GET /api/pedidos/{id}/detalles`). |

---

## 6. Estándares de Calidad y Mantenimiento

- **Contratos protegidos:** al editar HTML o CSS, conservar siempre los `id`, `name`, atributos `data-*` y clases consultadas por JS (`#quien`, `#salir`, `data-ver`, `#miTabla`, `#modalProducto`, `#modalVariantes`, `.input-stock-variante`, etc.).
- **Sección protegida:** el diseño visual de **Destacados** en `index.html` está aprobado; sus datos pueden actualizarse dinámicamente sin alterar su estructura ni estilos.
- **Verificación obligatoria antes de publicar:**
  - Probar en `360px`, `768px` y `1440px` garantizando `scrollWidth <= innerWidth` (cero scroll horizontal de página).
  - Confirmar contraste AA, foco visible (`:focus-visible`), áreas interactivas `>= 44×44px` y soporte completo de `@media (prefers-reduced-motion: reduce)`.
  - Validar sintaxis JS (`node --check`) y consola libre de errores propios.
