# Informe final · Co-Ercio

**Fecha:** 27 de noviembre de 2026  
**Alcance:** fases 0–8 de `OPENCODE_PROMPT.md` · catálogo público, cuentas, favoritos, consultas por WhatsApp y panel de administración.

---

## 1. Resultado

Co-Ercio quedó convertido en una aplicación React 19 + Vite 6 + TypeScript, desplegable en planes gratuitos, con dos modos de operación:

- **Producción:** Supabase gratuito (Postgres + Auth de Google + Storage) y hosting estático en Cloudflare Pages / Netlify / Vercel.
- **Demostración:** sin variables de entorno, con 22 productos de ejemplo y persistencia en `localStorage`. Credenciales: `demo@co-ercio.co`, botón de Google demo y PIN `246810`.

No se usó `service_role`, no hay secretos en el repositorio y toda la autorización administrativa se valida en base de datos.

---

## 2. Arquitectura

```text
src/
  views/            Home, Catálogo, Producto, Favoritos, Cuenta, Login, 404 y /admin/*
  components/       layout, producto y UI reutilizable
  context/          StoreContext (settings, sesión, favoritos, tema) y ToastContext
  lib/              backend (demo/Supabase), formato, CSV, SEO y cliente Supabase
  styles/           tokens, base, componentes, páginas y admin (lazy)
supabase/migrations/ 0001_initial_schema.sql y 0002_search_stats.sql
supabase/tests/     security.sql (verificación con ROLLBACK)
public/             manifiesto PWA, service worker, iconos, robots, sitemap y cabeceras
scripts/            sitemap, backup y generación de iconos
e2e/                flujos Playwright
.github/workflows/  CI: lint, tipos, build, unitarias y E2E
reports/            reportes Lighthouse
```

Decisiones relevantes:

- **Demo primero:** la app detecta variables ausentes o placeholder `TU-PROYECTO` y usa un adaptador local con la misma interfaz que Supabase.
- **Admin seguro:** Google + correo en lista blanca + PIN bcrypt verificado por `public.admin_unlock`. Sesión de 2 horas, 5 intentos y bloqueo de 15 minutos, con auditoría en `admin_log`.
- **RLS completa:** anon solo lee catálogo/configuración y puede enviar consultas; los usuarios solo ven favoritos y consultas propios; las escrituras de administrador pasan por `is_admin()`.
- **Búsqueda insensible a tildes:** `unaccent` + `pg_trgm`, con escape de comodines y paginación.
- **Rendimiento:** fuentes diferidas con `font-display=optional`, animaciones CSS en lugar de Framer Motion en las rutas públicas, contadores instantáneos en móvil, CSS del panel lazy y service worker solo en producción.
- **Accesibilidad:** foco visible, `skip-link`, etiquetas ARIA, `inert` en el menú móvil cerrado, `prefers-reduced-motion` y contraste AA.

---

## 3. Verificación

| Comprobación | Resultado |
| --- | --- |
| `npm run lint` | Sin errores ni advertencias |
| `npm run typecheck` | OK |
| `npm run build` | OK · CSS público 51,40 kB (10,98 kB gzip), CSS admin 22,98 kB, JS principal 328,46 kB (99,37 kB gzip) |
| `npm test` | 17/17 pruebas unitarias |
| `npm run test:e2e` | 5/5 flujos Chromium (portada, filtros, WhatsApp `57`, favoritos, panel demo) |
| `npm audit` | 0 vulnerabilidades |
| Panel demo en navegador | Desbloqueo con PIN, Products → Nuevo producto, fotos y reordenamiento; catálogo 22 → 23 productos; 0 errores de consola |
| Ruta `/no-existe` | 404 con salida correcta; `ErrorBoundary` global añadido |
| PWA | Manifiesto, iconos 192/512, SW con caché acotada y `offline.html` |
| Lighthouse con throttling del equipo | **Rendimiento 95 · Accesibilidad 100 · Buenas prácticas 100 · SEO 100** (`reports/lighthouse-final-provided.json`) |
| Lighthouse estándar simulado | Accesibilidad/BP/SEO 100 (`reports/lighthouse-a11y.json`); rendimiento local 64 (`reports/lighthouse-final-standard.json`) por TBT elevado en una máquina con mucha carga de fondo |

Nota de rendimiento: la corrida estándar de Lighthouse simula CPU 4× más lenta. En este entorno FCP 0,8 s, LCP 3,3 s y CLS 0,085 son aceptables, pero el TBT simulado (1,78 s) penaliza la nota. La misma build con el throttling real del equipo alcanza 95 y TBT 270 ms. Queda documentado para repetir la medición en CI o en un dispositivo limpio antes de publicar.

---

## 4. Puesta en marcha y despliegue

 Instrucciones completas en `README.md`. Resumen:

```bash
npm install
cp .env.example .env   # solo si se usa Supabase real
npm run dev            # http://localhost:5173
npm run build          # dist/
npm run preview        # http://localhost:4173
```

En Supabase: ejecutar `0001_initial_schema.sql`, luego `0002_search_stats.sql` y finalmente `supabase/tests/security.sql` como verificación (termina en `ROLLBACK`). Activar Google en Auth, configurar URLs de redirección y copiar solo la `anon key` a `.env`. Insertar el correo administrador con el hash bcrypt de su PIN. En Cloudflare Pages: build `npm run build`, salida `dist`, Node 20 y las dos variables `VITE_SUPABASE_*`.

---

## 5. Estado y pendientes

- No se creó un proyecto Supabase real ni se ejecutaron las migraciones contra una instancia remota: no hay credenciales en este entorno. Los archivos SQL están listos y el script de verificación valida las RLS antes de tocar datos reales.
- Las fotos de ejemplo vienen de Unsplash. Para producción conviene reemplazarlas por imágenes propias en el bucket `media` y regenerar `sitemap.xml` con `npm run sitemap`.
- El modo sin conexión es básico (navegación, assets y página offline); no sincroniza escrituras pendientes.
- Supabase pausa proyectos gratuitos inactivos: usar la app periódicamente o un ping gratuito.
- El producto QA creado durante la verificación vive solo en `localStorage` del navegador de pruebas; no forma parte del código ni de la semilla.

---

## 6. Historial de commits

- `2908007` · catálogo profesional y panel admin (fases 0–6).
- `chore: elimina archivos heredados`.
- `feat: migraciones y verificacion de seguridad de Supabase`.
- `feat: PWA, SEO, pruebas y CI`.
- `perf: reduce CSS y trabajo del hilo principal`.
- `docs: informe final de fases 0-8`.
