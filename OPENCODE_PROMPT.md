# PROMPT PARA OPENCODE · Co-Ercio

## ROL Y CONTEXTO
Eres un desarrollador full-stack senior y diseñador creativo. Trabajas sobre el proyecto de esta carpeta: **Co-Ercio**, un catálogo web de productos (marca de la empresa JFG Suministros y SAS, Colombia) que el dueño publicará en el mercado de verdad. Hoy hay un MVP funcional: Vite + JavaScript vanilla + Supabase (Auth con Google, Postgres con RLS, Storage). Lee primero `README.md`, `supabase/schema.sql` y `src/main.js`.

**Objetivo final:** un sitio que se sienta de nivel profesional, con animaciones realistas, fondos en video, transiciones fluidas, cuentas reales y un panel de administración seguro, funcionando 24/7 **sin costo** (solo planes gratuitos).

## REGLAS INNEGOCIABLES
1. Costo cero: Supabase free, Cloudflare Pages (o Netlify/Vercel) free, Cloudinary/Storage dentro de cuotas gratuitas. Antes de añadir cualquier servicio, confirma que su plan gratis alcanza.
2. Seguridad primero: toda regla de admin vive en el servidor (RLS + funciones SQL). Nunca confíes en el cliente. Jamás subas `service_role`, PIN, contraseñas ni `.env` al repo.
3. Idioma de la interfaz: español (Colombia). Moneda COP. WhatsApp con indicativo 57.
4. Móvil primero (la mayoría de clientes entra desde celular), accesible (teclado, contraste, `prefers-reduced-motion`) y rápido (Lighthouse móvil ≥ 90).
5. Al terminar cada fase: ejecuta `npm run build`, corrige errores, haz un commit con mensaje claro y entrega un resumen de qué hiciste y qué verificar manualmente. No avances si la fase anterior falla.
6. Si una decisión cambia el modelo de datos, crea una migración SQL nueva en `supabase/migrations/` en lugar de editar la anterior.

## FASE 0 · Auditoría y arranque
- Instala dependencias, corre el proyecto y revisa el código existente. Lista bugs, riesgos de seguridad y deudas técnicas.
- Reorganiza `src/` en módulos (`api/`, `views/`, `components/`, `lib/`, `styles/`). Si lo justifica, migra a **React + Vite + TypeScript** conservando funcionalidad. Decide y justifica en 5 líneas.
- Añade ESLint, Prettier y un `.editorconfig`. Inicializa git si no existe.

## FASE 1 · Backend sólido (Supabase)
- Revisa y endurece las políticas RLS: el público solo lee productos activos; escribir requiere `is_admin()`.
- Verifica el flujo de administrador: Google + correo en tabla `admins` + PIN verificado por `admin_unlock` (bcrypt, 5 intentos por 15 min, sesión de 2 h). Añade cierre de sesión de admin, y registro de accesos en tabla `admin_log`.
- Crea tablas nuevas con migraciones y RLS: `favorites` (cada usuario ve solo los suyos), `inquiries` (consultas de clientes: usuario, producto, mensaje, fecha; solo admin lee todas), `product_views` (conteo anónimo para métricas), `price_history` (trigger que guarda cada cambio de precio).
- Índices y búsqueda: columna `tsvector` en español sobre nombre, categoría y descripción, con búsqueda tolerante a tildes y errores leves (`pg_trgm`). Expón una función RPC `search_products(q, category, sort, page)`.
- Escribe pruebas SQL (o un script) que demuestren que un usuario normal NO puede insertar, editar ni borrar productos ni leer datos ajenos.

## FASE 2 · Sistema de diseño y dirección artística
- Define identidad visual propia para Co-Ercio (paleta con modo claro/oscuro, tipografías de Google Fonts con fallback, escala de espaciados, radios, sombras, tokens CSS).
- Pregúntame por el logo y colores de la marca; si aún no hay, propón 2 opciones. Prepara el sitio para recibir un logo (SVG) y favicon.
- Componentes base reutilizables: botones, tarjetas, inputs, modales/drawers, toasts, skeletons de carga, badges de "Agotado" y "Nuevo".

## FASE 3 · Experiencia visual "nivel pro"
- **Hero cinematográfico** con video de fondo en loop (comprimido, `poster`, formato WebM/MP4, sin audio, pausa si el usuario prefiere menos movimiento o en ahorro de datos), con degradado y texto animado.
- **Transiciones entre páginas** fluidas (View Transitions API con fallback, o Framer Motion/GSAP). Nada de saltos bruscos.
- **Scroll suave** (Lenis) y animaciones al hacer scroll (GSAP ScrollTrigger o Motion): revelado escalonado, parallax sutil, contadores, líneas que se dibujan.
- **Tarjetas de producto** con micro-interacciones realistas: inclinación 3D suave al pasar el cursor, brillo que sigue el mouse, zoom con inercia, transición compartida (la imagen "vuela" desde la tarjeta al detalle).
- Galería de producto con lightbox, gestos de deslizar en móvil, zoom con pellizco y reproductor de video integrado.
- Efectos de fondo realistas y ligeros (partículas o gradientes animados con canvas/WebGL, three.js solo si el rendimiento lo permite). Todo con respaldo estático en gama baja y `prefers-reduced-motion`.
- Cursor y botones magnéticos solo en escritorio. Pantalla de carga con identidad de marca.
- Presupuesto de rendimiento: JS inicial < 200 KB gzip, imágenes `webp/avif` responsivas, `loading="lazy"`, videos cargados bajo demanda.

## FASE 4 · Catálogo y conversión
- Página de producto con URL propia (`/producto/:slug`), metadatos Open Graph, datos estructurados `schema.org/Product` y botón compartir.
- Filtros (categoría, rango de precio, disponibilidad), orden (recientes, precio), paginación o scroll infinito, estados vacíos amigables.
- Botón **Pedir por WhatsApp** con mensaje prellenado (nombre, precio, enlace del producto) y registro opcional en `inquiries` si el usuario está logueado.
- Favoritos para usuarios registrados y sección "Mis favoritos".
- Productos relacionados, indicador de stock bajo ("Quedan 3"), badge de "Nuevo".
- SEO: `sitemap.xml`, `robots.txt`, títulos y descripciones por página, `lang="es-CO"`.

## FASE 5 · Cuentas y registro
- Registro/inicio con Google (ya integrado) con pantalla de bienvenida atractiva y perfil (`profiles`): nombre, foto, teléfono opcional.
- Página "Mi cuenta": datos, favoritos, historial de consultas.
- Separar claramente: **cliente** (registrado con Google) y **administrador** (correo autorizado + PIN). El PIN nunca se guarda en el cliente ni en variables de entorno.
- Manejo robusto de sesión: expiración, refresco de token, errores de red, redirecciones correctas en local y producción.

## FASE 6 · Panel de administrador completo
Ruta protegida, con diseño de dashboard, para el dueño (que no es técnico, así que debe ser muy intuitivo):
- **Resumen:** productos activos, agotados, consultas recientes, productos más vistos, usuarios registrados.
- **Productos:** crear/editar/ocultar/borrar; precio, cantidad, categoría, descripción; cambio rápido de precio y cantidad en la propia tabla; duplicar producto; orden manual por arrastre.
- **Medios:** subida múltiple de fotos con arrastrar y soltar, compresión en el navegador antes de subir, reordenar, elegir foto principal; subida de videos con barra de progreso y límite de tamaño; borrar archivos huérfanos del Storage.
- **Importar/exportar** productos por CSV.
- **Consultas:** lista de mensajes de clientes con estado (nueva, atendida).
- **Negocio:** nombre, logo, textos de inicio, WhatsApp, redes, banners.
- Confirmaciones antes de borrar y mensajes de error claros.

## FASE 7 · Calidad, PWA y accesibilidad
- PWA instalable (manifest, iconos, service worker con caché de catálogo y modo sin conexión básico).
- Pruebas: Vitest para lógica y Playwright para flujos clave (ver catálogo, buscar, login mock, panel admin). 
- Accesibilidad AA: foco visible, etiquetas, alt en imágenes, navegación por teclado, `aria-live` en toasts.
- Auditoría Lighthouse y corrección hasta alcanzar 90+ en Rendimiento, Accesibilidad, Buenas prácticas y SEO.
- Manejo global de errores y página 404.

## FASE 8 · Despliegue gratuito y operación
- Guía paso a paso (README) para: crear el proyecto Supabase, configurar Google OAuth, publicar en **Cloudflare Pages** con variables de entorno, configurar dominio propio (opcional) y URLs de redirección.
- GitHub Actions: lint + build + tests en cada push.
- Plan de respaldos gratuito (script para exportar tablas a CSV/JSON) y aviso sobre la pausa de proyectos Supabase inactivos (cómo mantenerlo activo).
- Checklist de seguridad final: RLS en todas las tablas, cabeceras de seguridad (CSP, X-Frame-Options), sin secretos en el repo, límites de subida.

## ENTREGA FINAL
Un reporte con: arquitectura, decisiones, cómo correrlo, cómo desplegarlo, cómo administrar el catálogo, lista de pruebas pasadas y lo que quedó pendiente.

**Empieza ahora por la FASE 0.** Antes de cada fase, dime en 3 líneas qué vas a hacer y espera mi "sigue" solo si tienes dudas importantes; si no, continúa automáticamente.
