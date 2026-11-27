import { chromium } from 'playwright'
import { resolve } from 'node:path'

const BASE = process.env.GUIDE_BASE_URL || 'http://127.0.0.1:4174'
const REPO = 'https://github.com/naku8758/co-ercio'
const OUT = resolve('GUIA_CO_ERCIO.pdf')

const browser = await chromium.launch({ headless: true })
const shots = {}

async function capture(page, path, selector, name, waitMs = 900) {
  await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector(selector, { timeout: 20000 })
  await page.waitForTimeout(waitMs)
  shots[name] = (await page.screenshot({ type: 'png' })).toString('base64')
}

try {
  const desktop = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    locale: 'es-CO',
    colorScheme: 'light',
  })
  const page = await desktop.newPage()

  await capture(page, '/', '.hero', 'home')
  await capture(page, '/catalogo', 'h1', 'catalog')
  await capture(page, '/producto/audifonos-bluetooth-nova', '.product-view', 'product')

  await page.goto(`${BASE}/admin`, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Continuar con Google' }).click()
  await page.getByLabel('PIN de administrador').fill('246810')
  await page.getByRole('button', { name: 'Desbloquear panel' }).click()
  const nav = page.getByRole('navigation', { name: 'Secciones del panel' })
  await nav.waitFor({ timeout: 20000 })
  await nav.getByRole('button', { name: 'Productos' }).click()
  await page.getByRole('heading', { level: 1, name: 'Productos' }).waitFor({ timeout: 20000 })
  await page.waitForTimeout(700)
  shots.admin = (await page.screenshot({ type: 'png' })).toString('base64')

  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'es-CO',
    colorScheme: 'light',
    isMobile: true,
    hasTouch: true,
  })
  const mobilePage = await mobile.newPage()
  await capture(mobilePage, '/', '.hero', 'mobile', 900)

  const figure = (key, caption) => `
    <figure>
      <img src="data:image/png;base64,${shots[key]}" alt="${caption}" />
      <figcaption>${caption}</figcaption>
    </figure>`

  const html = `<!doctype html>
<html lang="es-CO">
<head>
<meta charset="utf-8" />
<title>Guía de uso · Co-Ercio</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #12233b;
    font: 10.5pt/1.55 Arial, Helvetica, sans-serif;
  }
  h1, h2, h3 { color: #06152b; line-height: 1.2; margin: 0 0 3mm; }
  h1 { font-size: 27pt; letter-spacing: -0.6pt; }
  h2 {
    font-size: 15pt;
    margin-top: 9mm;
    padding-bottom: 2mm;
    border-bottom: 2px solid #ffd166;
  }
  h3 { font-size: 11.5pt; margin-top: 5mm; }
  p { margin: 0 0 3mm; }
  ul, ol { margin: 0 0 3mm; padding-left: 6mm; }
  li { margin-bottom: 1.5mm; }
  small, .muted { color: #52657d; }
  code {
    background: #eef2f7;
    border-radius: 3px;
    padding: 0.5mm 1.5mm;
    font-size: 9pt;
  }
  .cover {
    min-height: 250mm;
    display: flex;
    flex-direction: column;
    justify-content: center;
    page-break-after: always;
  }
  .mark {
    width: 22mm; height: 22mm;
    border-radius: 6mm;
    background: #1d4ed8;
    color: white;
    display: grid; place-items: center;
    font: 800 17pt/1 Arial, sans-serif;
    margin-bottom: 8mm;
  }
  .mark span { color: #ffd166; }
  .kicker {
    color: #1d4ed8;
    font-weight: 700;
    letter-spacing: 2px;
    text-transform: uppercase;
    font-size: 9pt;
    margin-bottom: 3mm;
  }
  .lead { font-size: 12pt; color: #43566f; max-width: 155mm; }
  .meta {
    margin-top: 12mm;
    padding-top: 5mm;
    border-top: 1px solid #d9e1ec;
    font-size: 9pt;
    color: #52657d;
  }
  .card {
    background: #f6f8fb;
    border: 1px solid #dce4ef;
    border-left: 4px solid #1d4ed8;
    border-radius: 3mm;
    padding: 4mm 5mm;
    margin: 4mm 0;
  }
  table { width: 100%; border-collapse: collapse; margin: 3mm 0 5mm; }
  th, td { text-align: left; padding: 2.2mm 3mm; border-bottom: 1px solid #dce4ef; }
  th { color: #06152b; background: #f0f4f9; font-size: 9pt; }
  figure {
    margin: 4mm 0 7mm;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  figure img {
    width: 100%;
    display: block;
    border: 1px solid #ccd7e5;
    border-radius: 2mm;
  }
  figcaption {
    margin-top: 2mm;
    color: #52657d;
    font-size: 8.5pt;
  }
  .small-shot { width: 72mm; margin-left: auto; margin-right: auto; }
  .footer {
    margin-top: 10mm;
    padding-top: 4mm;
    border-top: 1px solid #d9e1ec;
    font-size: 8.5pt;
    color: #52657d;
  }
  .two { display: flex; gap: 5mm; }
  .two > div { flex: 1; }
</style>
</head>
<body>
  <section class="cover">
    <div class="mark">C<span>.</span></div>
    <div class="kicker">JFG Suministros y SAS · Colombia</div>
    <h1>Co-Ercio</h1>
    <p class="lead">Guía práctica de funcionamiento del catálogo público y del panel de administración.</p>
    <div class="meta">
      <strong>Version:</strong> MVP profesional · 27 de noviembre de 2026<br />
      <strong>Repositorio:</strong> ${REPO}<br />
      <strong>Formato:</strong> documentación generada desde la aplicación real.
    </div>
  </section>

  <h2>1. Qué es Co-Ercio</h2>
  <p>
    Es un catálogo en español para Colombia que muestra productos con precios en COP y permite pedir
    directamente por WhatsApp. Funciona en móvil y escritorio, puede instalarse como PWA y tiene un
    panel privado para administrar el catálogo sin conocimientos técnicos.
  </p>
  <div class="card">
    <strong>En una frase:</strong> el cliente explora y consulta; el dueño publica, edita y responde desde un panel protegido.
  </div>
  <ul>
    <li><strong>Público:</strong> inicio, catálogo, fichas de producto, favoritos y cuenta.</li>
    <li><strong>Privado:</strong> resumen, productos, medios, consultas y datos del negocio.</li>
    <li><strong>Datos:</strong> Supabase gratuito en producción; almacenamiento local en modo demo.</li>
    <li><strong>Idioma y moneda:</strong> español de Colombia, COP e indicativo WhatsApp <code>57</code>.</li>
  </ul>

  <h2>2. Cómo se usa la página pública</h2>
  <h3>2.1 Inicio</h3>
  <p>
    La portada resume la propuesta de valor, ofrece un buscador principal y muestra las categorías
    más usadas. El buscador lleva al catálogo con el término ya aplicado.
  </p>
  ${figure('home', 'Portada: hero, buscador y acceso a categorías.')}

  <h3>2.2 Catálogo y filtros</h3>
  <p>
    En <code>/catalogo</code> se puede buscar por nombre, categoría o descripción; filtrar por
    categoría, rango de precio y disponibilidad; y ordenar por recientes, precio, nombre o
    popularidad. La URL conserva los filtros para poder compartirla.
  </p>
  ${figure('catalog', 'Catálogo: búsqueda, categorías, precio y orden.')}

  <h3>2.3 Ficha de producto y WhatsApp</h3>
  <p>
    Cada ficha muestra galería, precio, precio anterior cuando aplica, disponibilidad y una acción
    directa de pedido. El enlace de WhatsApp incluye el indicativo <code>57</code> y un mensaje con
    el nombre y la URL del producto, para que el dueño reciba el contexto completo.
  </p>
  ${figure('product', 'Ficha de producto con galería, stock y pedido por WhatsApp.')}

  <h3>2.4 Cuenta, favoritos y consultas</h3>
  <p>
    El ingreso con Google habilita favoritos, consultas y la cuenta. Los favoritos requieren sesión;
    las consultas se envían con nombre, contacto y mensaje, y quedan en la bandeja del panel.
  </p>
  ${figure('mobile', 'Vista móvil: navegación compacta y catálogo adaptable.', 'small-shot')}

  <h2>3. Cómo se usa el panel de administración</h2>
  <p>
    La ruta es <code>/admin</code>. El acceso exige Google, correo autorizado y PIN de 2 horas.
    Tras cinco PIN incorrectos hay bloqueo de 15 minutos; todo se valida en Supabase.
  </p>
  <table>
    <tr><th>Sección</th><th>Qué permite hacer</th></tr>
    <tr><td>Resumen</td><td>Productos activos, agotados, consultas nuevas, visitas y usuarios.</td></tr>
    <tr><td>Productos</td><td>Crear, editar, duplicar, ocultar, borrar, ordenar, importar y exportar CSV; cambio rápido de precio y stock.</td></tr>
    <tr><td>Medios</td><td>Subir fotos y videos, comprimir imágenes, reordenar, elegir portada y borrar huérfanos.</td></tr>
    <tr><td>Consultas</td><td>Ver mensajes de clientes y marcarlos como atendidos.</td></tr>
    <tr><td>Negocio</td><td>Nombre, logo, textos, WhatsApp, redes, banners y video del hero.</td></tr>
  </table>
  ${figure('admin', 'Panel: lista de productos y acciones rápidas.')}

  <h2>4. Modo demostración</h2>
  <p>
    Sin variables de entorno la aplicación entra en modo demo. Los cambios se guardan solo en el
    navegador y no afectan a otras personas. Es ideal para probar antes de conectar Supabase.
  </p>
  <table>
    <tr><th>Dato</th><th>Valor</th></tr>
    <tr><td>Correo demo</td><td><code>demo@co-ercio.co</code></td></tr>
    <tr><td>Ingreso</td><td>Botón “Continuar con Google”</td></tr>
    <tr><td>PIN del panel</td><td><code>246810</code></td></tr>
    <tr><td>Productos iniciales</td><td>22 de ejemplo</td></tr>
  </table>

  <h2>5. Publicación y operación</h2>
  <div class="two">
    <div>
      <h3>Supabase</h3>
      <ol>
        <li>Crear proyecto gratuito.</li>
        <li>Ejecutar <code>0001_initial_schema.sql</code> y <code>0002_search_stats.sql</code>.</li>
        <li>Verificar con <code>supabase/tests/security.sql</code>.</li>
        <li>Activar Google y copiar la anon key a <code>.env</code>.</li>
        <li>Insertar el correo admin con el hash bcrypt del PIN.</li>
      </ol>
    </div>
    <div>
      <h3>Hosting</h3>
      <ol>
        <li>Conectar el repo a Cloudflare Pages.</li>
        <li>Build: <code>npm run build</code>; salida: <code>dist</code>.</li>
        <li>Node 20 y variables <code>VITE_SUPABASE_*</code>.</li>
        <li>Configurar dominio y URLs de retorno.</li>
        <li>Regenerar <code>sitemap.xml</code> tras cambios de catálogo.</li>
      </ol>
    </div>
  </div>

  <h2>6. Seguridad y calidad</h2>
  <ul>
    <li>RLS en todas las tablas; anon nunca escribe catálogo ni lee tablas administrativas.</li>
    <li>PIN con bcrypt en servidor, sin PIN ni service_role en el navegador ni en el repositorio.</li>
    <li>Cabeceras de seguridad, CSP, HSTS, artefactos PWA y service worker solo en producción.</li>
    <li>Pruebas: 17 unitarias y 5 de extremo a extremo; Lighthouse 95/100/100/100 con throttling real.</li>
    <li>Detalle completo y mediciones en <code>INFORME.md</code> y <code>README.md</code>.</li>
  </ul>

  <div class="footer">
    Co-Ercio · Guía de uso generada el 27/11/2026 · Repositorio: ${REPO}
  </div>
</body>
</html>`

  const pdfPage = await browser.newPage()
  await pdfPage.setContent(html, { waitUntil: 'load' })
  await pdfPage.pdf({
    path: OUT,
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
  })

  console.log(`PDF generado: ${OUT}`)
} finally {
  await browser.close()
}
