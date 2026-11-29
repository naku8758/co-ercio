# Co-Ercio · Catálogo y marketplace

Catálogo público en español para Colombia, con cuentas, favoritos, consultas por WhatsApp y panel de administración. Stack: **React 19 + Vite 6 + TypeScript + Supabase**. Todo funciona en planes gratuitos y también en **modo demostración** sin configured Supabase.

---

## 0. Producción actual

- URL pública: <https://co-ercio.netlify.app>
- Proyecto Supabase: `vfhyizswhfltnrdxlsyp`, región `sa-east-1` (plan gratuito).
- Migraciones aplicadas: `0000*` a `0007`. Catálogo inicial con **1 producto** (`Audífonos Bluetooth Nova`); el dueño agrega el resto desde el panel.
- Registro de clientes en `/registro`: nombre, correo y contraseña. Supabase envía un correo de confirmación; después se entra por `/login`.
- Ingreso en producción: **correo y contraseña** en `/login` y `/admin`, seguido del PIN guardado como bcrypt en Supabase. Solo el correo del dueño puede desbloquear el panel.
- Compra: el botón de cada producto abre WhatsApp con el número real y el producto, sin pasarela de pago. Las consultas quedan registradas para el dueño en **Admin → Consultas** y para el cliente en **Mi cuenta → Consultas**.
- El badge “Powered by Netlify” que inyecta el plan gratis se bloquea con el CSP de `public/_headers` y el nonce de `vite.config.ts`.
- Las credenciales del administrador se entregan fuera del repositorio; nunca se suben al repo ni al navegador.

---

## 1. Modo demostración (sin servicios)

Si `VITE_SUPABASE_URL` o `VITE_SUPABASE_ANON_KEY` no están definidos (o contienen `TU-PROYECTO`), la app entra en modo demo:

```bash
npm install
npm run dev
```

- Correo demo: `demo@co-ercio.co` (el botón de Google entra directamente).
- PIN demo: `246810`.
- Los cambios se guardan en `localStorage` del navegador; no affectan a nadie más.

Para producción **no** existe PIN por defecto: debes definir el correo administrador y su PIN en Supabase (sección 3).

---

## 2. Crear Supabase (plan gratuito)

1. Crea un proyecto en <https://supabase.com> y elige la región más cercana (por ejemplo, `South America (São Paulo)`).
2. En **SQL Editor**, ejecuta en orden todos los archivos de `supabase/migrations/` (`0000*`, `0001`, `0002`, `0003`, `0004`, `0005`, `0006` y `0007`). Alternativamente usa `supabase db push --remote`.
3. Ejecuta `supabase/tests/security.sql` como verificación. Es un script de comprobación, **no** una migración: confirma que anon/authenticated no puedan escribir productos, leer ajenos ni llamar funciones de administrador.
4. Opcional: `supabase/seed.sql` contiene datos de ejemplo. La fila de `admins` viene comentada: genera tu hash con:

   ```sql
   select extensions.crypt('TU_PIN_LARGO', extensions.gen_salt('bf', 10));
   ```

   y pega el resultado en `pin_hash`. Nunca subas tu PIN ni un `service_role` al repositorio.
5. **Autenticación**: la app ya incluye ingreso con correo y contraseña, así que Google es opcional. Si quieres activarlo, crea un OAuth Client (tipo *Web application*) en Google Cloud y usa como URI autorizada:

   ```text
   https://TU-REF.supabase.co/auth/v1/callback
   ```

   Pega el Client ID y el Client Secret en Supabase → Authentication → Providers → Google.
6. **Authentication → URL Configuration**: define `Site URL` con tu dominio final y agrega en `Redirect URLs`:

   ```text
   http://localhost:5173/**
   https://TU-DOMINIO.com/**
   https://TU-REF.pages.dev/**
   ```

7. **Settings → API**: copia la URL del proyecto y la `anon key` pública a `.env`:

   ```bash
   cp .env.example .env
   ```

   ```env
   VITE_SUPABASE_URL=https://TU-REF.supabase.co
   VITE_SUPABASE_ANON_KEY=TU_ANON_KEY_PUBLICA
   ```

La `anon key` es pública por diseño; la seguridad real vive en RLS y en funciones `security definer`. La `service_role` **nunca** se usa en el navegador ni se sube al repo.

### Storage

La migración crea el bucket público `media`: lectura pública, escritura solo para correos incluidos en `admins`. Límites recomendados en el panel: imágenes JPG/PNG/WebP/AVIF de hasta 8 MB (comprimidas a WebP en el navegador) y videos MP4/WebM de hasta 25 MB.

---

## 3. Ejecutar localmente

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # tsc -b + vite build -> dist/
npm run preview        # sirve dist/ en http://localhost:4173
npm run lint
npm test               # Vitest (lógica pura, sin red)
npm run test:e2e       # Playwright (flujos demo, Chromium)
npm run sitemap        # regenera public/sitemap.xml con productos activos
npm run backup         # exporta JSON de tablas permitidas por RLS
```

---

## 4. Publicar gratis en Cloudflare Pages

1. Sube el repo a GitHub (el repo no debe incluir `.env`; `.gitignore` ya lo excluye).
2. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
3. Build settings:
   - Framework preset: `Vite`
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Node version: `20`
4. Environment variables (Production y Preview): `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
5. Dominio: en **Custom domains** agrega el tuyo y actualiza `Site URL` y `Redirect URLs` en Supabase y Google Cloud.
6. `public/_headers` ya incluye CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` y HSTS en Cloudflare Pages/Netlify.

También funciona en Netlify/Vercel gratis con el mismo comando y directorio de salida.

---

## 5. Administrar el catálogo

- Entra a `/admin` con Google y escribe el PIN. La sesión administrativa dura **2 horas**; tras 5 PIN fallidos hay bloqueo de **15 minutos**. Todo se valida en Supabase, nunca en el cliente.
- **Resumen:** métricas, consultas recientes, top productos, usuarios y visitas.
- **Productos:** crear, editar, duplicar, ocultar, borrar, cambiar precio/stock en la tabla, ordenar con arrastre e importar/exportar CSV.
- **Medios:** subida múltiple, compresión, reordenamiento, foto principal, video con progreso y borrado de huérfanos.
- **Consultas:** bandeja de mensajes con estado `nueva` / `atendida`.
- **Negocio:** nombre, logo, textos, WhatsApp (indicativo `57`), redes, banners y video del hero (se respeta `prefers-reduced-motion` y `save-data`).

---

## 6. Respaldo y operación

```bash
npm run backup
```

Genera `backups/YYYY-MM-DD...json` con lo que RLS permite leer con la anon key. Para un respaldo **completo**, usa el botón de exportación SQL del dashboard de Supabase o un script local con `service_role` ejecutado **fuera del repo y fuera del navegador**. Imprime además las instrucciones de exportación manual.

Supabase pausa proyectos gratuitos inactivos después de un tiempo: entra al dashboard y usa la app al menos cada pocas semanas, o configura un ping del plan gratuito de Cloudflare Workers/Uptime (sin costo dentro de cuotas). Verifica también que el bucket `media` se mantenga dentro de la cuota gratuita.

---

## 7. Checklist de seguridad

- [x] RLS habilitada en todas las tablas; escrituras de admin solo vía correo en `admins`.
- [x] PIN con bcrypt en servidor (`admin_unlock`), intentos y bloqueo en base de datos, sin PIN en el bundle.
- [x] Sin `service_role`, contraseñas ni `.env` en el repositorio.
- [x] Cabeceras de seguridad en `public/_headers`.
- [x] Límites de tamaño y tipo en imágenes/videos; compresión antes de subir.
- [x] Sanitización de entradas en búsqueda y CSV; enlaces `rel="noopener noreferrer"` y `wa.me/57…`.
- [x] Service worker solo en producción; caché acotado y fallback offline.

---

## 8. Calidad

- Build y lint sin errores (`npm run build`, `npm run lint`).
- Pruebas unitarias y E2E en `npm test` / `npm run test:e2e`.
- Accesibilidad: foco visible, etiquetas, `aria-live`, navegación por teclado, `prefers-reduced-motion`, contraste AA.
- Objetivo Lighthouse móvil: ≥ 90 en Rendimiento, Accesibilidad, Buenas prácticas y SEO. Ver el reporte final `INFORME.md` para los resultados medidos.

---

## Arquitectura

```text
src/
  views/          Home, Catálogo, Producto, Cuenta, Favoritos, Login y /admin/*
  components/     layout, producto y UI reutilizable
  context/        StoreContext (settings, sesión, favoritos, tema) y ToastContext
  lib/            backend (demo/Supabase), format, csv, SEO, supabase client
  styles/         tokens base, componentes, páginas y admin
supabase/
  migrations/     esquema, RLS, funciones y búsqueda/estadísticas
  tests/          script de verificación de seguridad
public/           manifiesto PWA, SW, iconos, robots, sitemap, headers
scripts/          sitemap y backup (Node sin dependencias)
e2e/              flujos Playwright
```
