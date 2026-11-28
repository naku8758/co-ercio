import type {
  AdminStats,
  AuthUser,
  CategoryCount,
  Inquiry,
  MediaItem,
  Product,
  ProductInput,
  ProductPage,
  ProductQuery,
  Profile,
  SiteSettings,
  SortKey,
} from '../types'
import { normalize, slugify } from './format'

const KEY = 'co-ercio-demo-v1'
const BUS = new EventTarget()

export const DEMO_ADMIN_EMAIL = 'demo@co-ercio.co'
export const DEMO_PIN = '246810'
const DEMO_USER: AuthUser = {
  id: 'demo-user',
  email: DEMO_ADMIN_EMAIL,
  name: 'Visitante Co-Ercio',
  avatar: null,
}

const U = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=75`
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()

function seedProducts(): Product[] {
  const base = {
    compare_at_price: null,
    videos: [],
    link: null,
    catalog_link: null,
    active: true,
    featured: false,
    views: 0,
    quantity: 10,
    brand: null,
    sku: null,
    updated_at: daysAgo(1),
  }
  const rows: Array<Partial<Product> & Pick<Product, 'id' | 'slug' | 'name' | 'category' | 'description' | 'images' | 'price'>> = [
    {
      id: 'p-01',
      slug: 'audifonos-bluetooth-nova',
      name: 'Audífonos Bluetooth Nova',
      category: 'Tecnología',
      price: 189_900,
      compare_at_price: 239_900,
      quantity: 14,
      featured: true,
      brand: 'Nova Audio',
      sku: 'TEC-001',
      description:
        'Audífonos inalámbricos con estuche de carga y hasta 24 horas de reproducción. Aislamiento pasivo, controles táctiles y conexión multipunto para alternar entre celular y computador sin desconectar.',
      images: [U('photo-1505740420928-5e560c06d30e'), U('photo-1484704849700-f032a568e944')],
      created_at: daysAgo(2),
      views: 148,
      sort_order: 1,
    },
    {
      id: 'p-02',
      slug: 'cafetera-de-goteo-bruma',
      name: 'Cafetera de goteo Bruma',
      category: 'Hogar',
      price: 249_900,
      quantity: 7,
      featured: true,
      brand: 'Bruma',
      sku: 'HOG-014',
      description:
        'Cafetera de 1,5 litros con jarra de vidrio templado y filtro permanente lavable. Prepara hasta 12 tazas y mantiene el café caliente en su placa térmica durante 40 minutos.',
      images: [U('photo-1495474472287-4d71bcdd2085'), U('photo-1517668808822-9ebb02f2a0e6')],
      created_at: daysAgo(5),
      views: 96,
      sort_order: 2,
    },
    {
      id: 'p-03',
      slug: 'silla-ergonomica-alto',
      name: 'Silla ergonómica Alto',
      category: 'Oficina',
      price: 649_900,
      compare_at_price: 789_900,
      quantity: 3,
      featured: true,
      brand: 'Alto Forma',
      sku: 'OFI-003',
      description:
        'Silla de trabajo con soporte lumbar ajustable, apoyabrazos 3D y malla transpirable. Su base de cinco puntos y ruedas silenciosas están pensadas para jornadas largas en casa o en oficina.',
      images: [U('photo-1580480055273-228ff5388ef8'), U('photo-1505843513577-22bb7d21e455')],
      created_at: daysAgo(9),
      views: 203,
      sort_order: 3,
    },
    {
      id: 'p-04',
      slug: 'morral-antirrobo-ruta',
      name: 'Morral antirrobo Ruta',
      category: 'Accesorios',
      price: 159_900,
      quantity: 22,
      featured: true,
      brand: 'Ruta',
      sku: 'ACC-021',
      description:
        'Morral de 18 litros con cierres ocultos, bolsillo acolchado para portátil de 15,6 pulgadas y puerto USB de paso. Tela repelente al agua y espaldar ventilado para el día a día.',
      images: [U('photo-1553062407-98eeb64c6a62'), U('photo-1622560480605-d83c853bc5c3')],
      created_at: daysAgo(12),
      views: 174,
      sort_order: 4,
    },
    {
      id: 'p-05',
      slug: 'lampara-de-escritorio-luma',
      name: 'Lámpara de escritorio Luma',
      category: 'Hogar',
      price: 89_900,
      quantity: 18,
      brand: 'Luma',
      sku: 'HOG-022',
      description:
        'Lámpara LED con brazo articulado, tres temperaturas de luz y regulador de intensidad. La base compacta libera espacio en el escritorio y el cuello alcanza cualquier ángulo de lectura.',
      images: [U('photo-1507473885765-e6ed057f782c'), U('photo-1513506003901-1e6a229e2d15')],
      created_at: daysAgo(16),
      views: 61,
      sort_order: 5,
    },
    {
      id: 'p-06',
      slug: 'tenis-urbanos-paso',
      name: 'Tenis urbanos Paso',
      category: 'Moda',
      price: 229_900,
      quantity: 9,
      featured: true,
      brand: 'Paso',
      sku: 'MOD-008',
      description:
        'Tenis de caña baja en lona resistente con suela de caucho y plantilla acolchada. Un básico versátil que combina con jean, pantalón de lino o ropa deportiva.',
      images: [U('photo-1542291026-7eec264c27ff'), U('photo-1600185365483-26d7a4cc7519')],
      created_at: daysAgo(3),
      views: 311,
      sort_order: 6,
    },
    {
      id: 'p-07',
      slug: 'crema-hidratante-calma',
      name: 'Crema hidratante Calma',
      category: 'Belleza',
      price: 79_900,
      quantity: 30,
      brand: 'Calma',
      sku: 'BEL-011',
      description:
        'Hidratante facial de textura ligera con ácido hialurónico y niacinamida. Se absorbe rápido, no deja brillo y funciona bien bajo el protector solar en rutinas de mañana.',
      images: [U('photo-1556228578-8c89e6adf883'), U('photo-1571781926291-c477ebfd024b')],
      created_at: daysAgo(20),
      views: 88,
      sort_order: 7,
    },
    {
      id: 'p-08',
      slug: 'bicicleta-urbana-andar',
      name: 'Bicicleta urbana Andar',
      category: 'Deportes',
      price: 1_290_000,
      compare_at_price: 1_490_000,
      quantity: 2,
      featured: true,
      brand: 'Andar',
      sku: 'DEP-002',
      description:
        'Bicicleta de marco en aluminio con 7 cambios, frenos V-Brake y llantas de 700c. Pensada para trayectos urbanos: liviana, de mantenimiento sencillo y con puntos de anclaje para parrilla.',
      images: [U('photo-1485965120184-e220f721d03e'), U('photo-1571068316344-75bc76f77890')],
      created_at: daysAgo(6),
      views: 267,
      sort_order: 8,
    },
    {
      id: 'p-09',
      slug: 'parlante-portatil-onda',
      name: 'Parlante portátil Onda',
      category: 'Tecnología',
      price: 219_900,
      quantity: 11,
      brand: 'Onda',
      sku: 'TEC-019',
      description:
        'Parlante Bluetooth resistente a salpicaduras con 12 horas de batería y correa de transporte. Su sonido equilibrado llena una habitación y permite emparejar dos unidades en estéreo.',
      images: [U('photo-1608043152269-423dbba4e7e1'), U('photo-1589003077984-894e133dabab')],
      created_at: daysAgo(8),
      views: 132,
      sort_order: 9,
    },
    {
      id: 'p-10',
      slug: 'botella-termica-senda',
      name: 'Botella térmica Senda',
      category: 'Accesorios',
      price: 69_900,
      quantity: 40,
      brand: 'Senda',
      sku: 'ACC-030',
      description:
        'Botella de acero inoxidable de 750 ml que conserva la temperatura durante horas. Tapa de rosca con empaque de silicona, boca ancha para hielo y acabado mate que no resbala.',
      images: [U('photo-1602143407151-7111542de6e8'), U('photo-1523362628745-0c100150b504')],
      created_at: daysAgo(25),
      views: 54,
      sort_order: 10,
    },
    {
      id: 'p-11',
      slug: 'teclado-mecanico-tacto',
      name: 'Teclado mecánico Tacto',
      category: 'Tecnología',
      price: 289_900,
      quantity: 6,
      brand: 'Tacto',
      sku: 'TEC-024',
      description:
        'Teclado mecánico compacto de 75 % con switches lineales y estructura acolchada. Conexión USB-C y Bluetooth, compatible con Windows, macOS y Android; incluye keycaps de repuesto.',
      images: [U('photo-1587829741301-dc798b83add3'), U('photo-1595044426077-d36d9236d54a')],
      created_at: daysAgo(1),
      views: 77,
      sort_order: 11,
    },
    {
      id: 'p-12',
      slug: 'aspiradora-portatil-brisa',
      name: 'Aspiradora portátil Brisa',
      category: 'Hogar',
      price: 399_900,
      quantity: 5,
      brand: 'Brisa',
      sku: 'HOG-031',
      description:
        'Aspiradora inalámbrica de mano con filtro HEPA lavable y boquilla para rincones. Ideal para carro, sofá y escritorio; se carga por USB-C y pesa menos de 1,5 kilos.',
      images: [U('photo-1558317374-067fb5f30001'), U('photo-1581578731548-c64695cc6952')],
      created_at: daysAgo(14),
      views: 45,
      sort_order: 12,
    },
    {
      id: 'p-13',
      slug: 'gafas-de-sol-costa',
      name: 'Gafas de sol Costa',
      category: 'Moda',
      price: 129_900,
      quantity: 15,
      brand: 'Costa',
      sku: 'MOD-017',
      description:
        'Gafas de sol con montura de acetato y lentes polarizadas categoría 3. Protección UV400, bisagras metálicas y estuche rígido incluido para llevarlas sin rayones.',
      images: [U('photo-1511499767150-a48a237f0083'), U('photo-1572635196237-14b3f281503f')],
      created_at: daysAgo(19),
      views: 93,
      sort_order: 13,
    },
    {
      id: 'p-14',
      slug: 'reloj-minimalista-pulso',
      name: 'Reloj minimalista Pulso',
      category: 'Accesorios',
      price: 349_900,
      quantity: 4,
      brand: 'Pulso',
      sku: 'ACC-044',
      description:
        'Reloj análogo de 40 mm con caja de acero, cristal mineral y correa de cuero genuino. Movimiento de cuarzo, resistencia al agua 3 ATM y un diseño limpio que sirve de día o de noche.',
      images: [U('photo-1523275335684-37898b6baf30'), U('photo-1524805444758-089113d48a6d')],
      created_at: daysAgo(30),
      views: 120,
      sort_order: 14,
    },
    {
      id: 'p-15',
      slug: 'set-de-tazas-alba',
      name: 'Set de tazas Alba',
      category: 'Hogar',
      price: 99_900,
      quantity: 12,
      brand: 'Alba',
      sku: 'HOG-040',
      description:
        'Juego de cuatro tazas de cerámica de 300 ml con acabado mate y base que no resbala. Aptas para microondas y lavavajillas; vienen en caja de regalo lista para obsequiar.',
      images: [U('photo-1514228742587-6b1558fcca3d'), U('photo-1495474472287-4d71bcdd2085')],
      created_at: daysAgo(11),
      views: 69,
      sort_order: 15,
    },
    {
      id: 'p-16',
      slug: 'monitor-27-qhd-panorama',
      name: 'Monitor 27" QHD Panorama',
      category: 'Tecnología',
      price: 899_900,
      compare_at_price: 1_049_900,
      quantity: 0,
      brand: 'Panorama',
      sku: 'TEC-032',
      description:
        'Monitor de 27 pulgadas con resolución QHD, panel IPS y 100 Hz de refresco. Base ajustable en altura, altavoces integrados y conexiones HDMI, DisplayPort y USB-C con carga de 65 W.',
      images: [U('photo-1527443224154-c4a3942d3acf'), U('photo-1547082299-de196ea013d6')],
      created_at: daysAgo(40),
      views: 342,
      sort_order: 16,
    },
    {
      id: 'p-17',
      slug: 'tapete-de-yoga-raiz',
      name: 'Tapete de yoga Raíz',
      category: 'Deportes',
      price: 89_900,
      quantity: 21,
      brand: 'Raíz',
      sku: 'DEP-012',
      description:
        'Tapete de 6 mm en caucho natural con superficie antideslizante en ambas caras. Incluye correa de transporte y resiste la práctica diaria sin deformarse.',
      images: [U('photo-1601925260368-ae2f83cf8b7f'), U('photo-1544367567-0f2fcb009e0b')],
      created_at: daysAgo(18),
      views: 58,
      sort_order: 17,
    },
    {
      id: 'p-18',
      slug: 'perfume-brisa-50ml',
      name: 'Perfume Brisa 50 ml',
      category: 'Belleza',
      price: 249_900,
      quantity: 8,
      brand: 'Brisa',
      sku: 'BEL-006',
      description:
        'Fragancia amaderada con salida cítrica y fondo de ámbar suave. Frasco de 50 ml con atomizador; una opción fresca para el día a día que dura varias horas en la piel.',
      images: [U('photo-1541643600914-78b084683601'), U('photo-1594035910387-fea47794261f')],
      created_at: daysAgo(7),
      views: 105,
      sort_order: 18,
    },
    {
      id: 'p-19',
      slug: 'maleta-de-viaje-ruta-40l',
      name: 'Maleta de viaje Ruta 40 L',
      category: 'Accesorios',
      price: 319_900,
      quantity: 1,
      brand: 'Ruta',
      sku: 'ACC-051',
      description:
        'Maleta de cabina de 40 litros en poliéster reforzado, con ruedas de 360°, candado TSA y divisores internos. Cumple medidas de equipaje de mano para vuelos nacionales.',
      images: [U('photo-1548036328-c9fa89d128fa'), U('photo-1553062407-98eeb64c6a62')],
      created_at: daysAgo(4),
      views: 81,
      sort_order: 19,
    },
    {
      id: 'p-20',
      slug: 'set-de-organizadores-orden',
      name: 'Set de organizadores Orden',
      category: 'Oficina',
      price: 119_900,
      quantity: 17,
      brand: 'Orden',
      sku: 'OFI-018',
      description:
        'Tres organizadores apilables para escritorio en metal pintado y madera. Separan documentos, cables y elementos pequeños sin ocupar toda la superficie de trabajo.',
      images: [U('photo-1497215728101-856f4ea42174'), U('photo-1518455027359-f3f8164ba6bd')],
      created_at: daysAgo(22),
      views: 39,
      sort_order: 20,
    },
    {
      id: 'p-21',
      slug: 'camara-instantanea-recuerdo',
      name: 'Cámara instantánea Recuerdo',
      category: 'Tecnología',
      price: 429_900,
      quantity: 6,
      featured: true,
      brand: 'Recuerdo',
      sku: 'TEC-040',
      description:
        'Cámara instantánea con flash automático, espejo para autorretratos y exposición ajustable. Imprime fotos del tamaño de una tarjeta en pocos segundos; incluye un paquete de película.',
      images: [U('photo-1516035069371-29a1b244cc32'), U('photo-1526170375885-4d8ecf77b99f')],
      created_at: daysAgo(1),
      views: 190,
      sort_order: 21,
    },
    {
      id: 'p-22',
      slug: 'sartenes-antiadherentes-fuego',
      name: 'Sartén antiadherente Fuego',
      category: 'Hogar',
      price: 149_900,
      quantity: 10,
      brand: 'Fuego',
      sku: 'HOG-055',
      description:
        'Sartén de 28 cm con recubrimiento antiadherente libre de PFOA y base de inducción. Mango de baquelita que no se calienta y borde vertedor para servir sin regar.',
      images: [U('photo-1590794056226-79ef3a8147e1'), U('photo-1556910103-1c02745aae4d')],
      created_at: daysAgo(10),
      views: 72,
      sort_order: 22,
    },
  ]
  return rows.map((row) => ({
    ...base,
    ...row,
    compare_at_price: row.compare_at_price ?? null,
    images: row.images ?? [],
    quantity: row.quantity ?? 10,
    featured: row.featured ?? false,
    brand: row.brand ?? null,
    sku: row.sku ?? null,
    views: row.views ?? 0,
    sort_order: row.sort_order ?? 99,
    created_at: row.created_at ?? daysAgo(10),
    updated_at: row.updated_at ?? daysAgo(1),
  })) as Product[]
}

const DEFAULT_SETTINGS: SiteSettings = {
  id: 1,
  name: 'Co-Ercio',
  tagline: 'Todo lo que buscas, en un solo catálogo',
  about:
    'Co-Ercio reúne productos de tecnología, hogar, moda y más, elegidos para que comprar sea simple. Revisa el catálogo, guarda tus favoritos y pide por WhatsApp: coordinamos pago y entrega contigo.',
  whatsapp: '573123678704',
  email: 'hola@co-ercio.example',
  facebook: 'https://www.facebook.com/profile.php?id=61595631112034',
  instagram: 'https://instagram.com/coercio',
  tiktok: '',
  store: '',
  address: 'Suba, Bogotá',
  hours: 'Lun a Sáb · 9:00 a 18:00',
  announcement: 'Atención directa por WhatsApp · Precios en COP',
  logo_url: '',
  hero_video_url: '',
  hero_poster_url: '',
  banners: [],
}

function seedInquiries(): Inquiry[] {
  return [
    {
      id: 'inq-1',
      user_id: null,
      product_id: 'p-03',
      name: 'Laura Méndez',
      contact: 'laura@example.com',
      message: '¿La silla tiene garantía y en cuánto tiempo llega a Medellín?',
      status: 'nueva',
      created_at: daysAgo(1),
    },
    {
      id: 'inq-2',
      user_id: null,
      product_id: 'p-08',
      name: 'Andrés Rojas',
      contact: '+57 300 000 0000',
      message: 'Quiero la bicicleta en talla M. ¿Está disponible para recoger?',
      status: 'nueva',
      created_at: daysAgo(2),
    },
    {
      id: 'inq-3',
      user_id: null,
      product_id: 'p-01',
      name: 'Camila Torres',
      contact: 'camila@example.com',
      message: '¿Los audífonos vienen con estuche y cable?',
      status: 'atendida',
      created_at: daysAgo(5),
    },
  ]
}

interface DemoDB {
  version: number
  products: Product[]
  settings: SiteSettings
  favorites: Record<string, string[]>
  inquiries: Inquiry[]
  media: MediaItem[]
  profile: Profile | null
  user: AuthUser | null
  adminUntil: number | null
}

function freshDB(): DemoDB {
  return {
    version: 1,
    products: seedProducts(),
    settings: DEFAULT_SETTINGS,
    favorites: {},
    inquiries: seedInquiries(),
    media: [],
    profile: null,
    user: null,
    adminUntil: null,
  }
}

let cache: DemoDB | null = null

function loadDB(): DemoDB {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDB
      if (parsed.version === 1 && Array.isArray(parsed.products)) {
        cache = { ...freshDB(), ...parsed }
        return cache
      }
    }
  } catch {
    // almacenamiento no disponible: seguimos en memoria
  }
  cache = freshDB()
  return cache
}

function saveDB() {
  if (!cache) return
  try {
    localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    // cuota llena: la demo sigue funcionando en memoria
  }
  BUS.dispatchEvent(new Event('change'))
}

export function resetDemo() {
  cache = freshDB()
  saveDB()
}

export function demoOnChange(cb: () => void): () => void {
  BUS.addEventListener('change', cb)
  return () => BUS.removeEventListener('change', cb)
}

export function demoGetUser(): AuthUser | null {
  return loadDB().user
}

export function demoSignIn(): AuthUser {
  const db = loadDB()
  db.user = DEMO_USER
  db.profile = db.profile ?? {
    id: DEMO_USER.id,
    email: DEMO_USER.email,
    name: DEMO_USER.name,
    avatar: null,
    phone: null,
    created_at: new Date().toISOString(),
  }
  saveDB()
  return DEMO_USER
}

export function demoSignOut() {
  const db = loadDB()
  db.user = null
  db.adminUntil = null
  saveDB()
}

export function demoIsAdmin(): boolean {
  const db = loadDB()
  return (
    db.user?.email?.toLowerCase() === DEMO_ADMIN_EMAIL && (db.adminUntil ?? 0) > Date.now()
  )
}

export function demoUnlock(pin: string): boolean {
  const db = loadDB()
  if (db.user?.email?.toLowerCase() !== DEMO_ADMIN_EMAIL) return false
  if (pin !== DEMO_PIN) return false
  db.adminUntil = Date.now() + 2 * 60 * 60 * 1000
  saveDB()
  return true
}

export function demoAdminLogout() {
  const db = loadDB()
  db.adminUntil = null
  saveDB()
}

export function demoGetSettings(): SiteSettings {
  return loadDB().settings
}

export function demoUpdateSettings(patch: Partial<SiteSettings>): SiteSettings {
  const db = loadDB()
  db.settings = { ...db.settings, ...patch, id: 1 }
  saveDB()
  return db.settings
}

function scoreProduct(product: Product, tokens: string[]): number {
  if (!tokens.length) return 0
  const name = normalize(product.name)
  const category = normalize(product.category)
  const description = normalize(product.description)
  const brand = normalize(product.brand ?? '')
  let score = 0
  for (const token of tokens) {
    const hit = name.startsWith(token)
      ? 6
      : name.includes(` ${token}`)
        ? 5
        : name.includes(token)
          ? 4
          : category.includes(token)
            ? 3
            : brand.includes(token)
              ? 2
              : description.includes(token)
                ? 1
                : 0
    if (!hit) return -1
    score += hit
  }
  return score
}

function sortProducts(items: Product[], sort: SortKey): Product[] {
  const copy = [...items]
  switch (sort) {
    case 'price_asc':
      return copy.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity))
    case 'price_desc':
      return copy.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity))
    case 'name':
      return copy.sort((a, b) => a.name.localeCompare(b.name, 'es'))
    case 'popular':
      return copy.sort((a, b) => b.views - a.views)
    default:
      return copy.sort((a, b) => {
        const order = (a.sort_order ?? 99) - (b.sort_order ?? 99)
        if (order !== 0) return order
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })
  }
}

export function demoListProducts(query: ProductQuery = {}): ProductPage {
  const db = loadDB()
  const {
    q = '',
    category = '',
    sort = 'recent',
    page = 1,
    pageSize = 12,
    minPrice = null,
    maxPrice = null,
    onlyAvailable = false,
  } = query
  const tokens = normalize(q).split(' ').filter(Boolean)
  let items = db.products.filter((product) => product.active)
  if (category) items = items.filter((product) => product.category === category)
  if (onlyAvailable) items = items.filter((product) => (product.quantity ?? 0) > 0)
  if (minPrice !== null && minPrice !== undefined)
    items = items.filter((product) => product.price !== null && product.price >= minPrice)
  if (maxPrice !== null && maxPrice !== undefined)
    items = items.filter((product) => product.price !== null && product.price <= maxPrice)
  if (tokens.length) {
    const scored = items
      .map((product) => ({ product, score: scoreProduct(product, tokens) }))
      .filter((entry) => entry.score >= 0)
      .sort((a, b) => b.score - a.score)
    items = scored.map((entry) => entry.product)
    if (sort === 'recent') {
      // la relevancia manda cuando hay búsqueda
    } else {
      items = sortProducts(items, sort)
    }
  } else {
    items = sortProducts(items, sort)
  }
  const total = items.length
  const start = Math.max(0, (page - 1) * pageSize)
  return { items: items.slice(start, start + pageSize), total }
}

export function demoGetProduct(slugOrId: string): Product | null {
  const db = loadDB()
  return (
    db.products.find((product) => product.slug === slugOrId) ??
    db.products.find((product) => product.id === slugOrId) ??
    null
  )
}

export function demoRelated(product: Product, limit = 4): Product[] {
  const db = loadDB()
  return db.products
    .filter((item) => item.active && item.id !== product.id)
    .sort((a, b) => {
      const sameA = a.category === product.category ? 1 : 0
      const sameB = b.category === product.category ? 1 : 0
      return sameB - sameA || b.views - a.views
    })
    .slice(0, limit)
}

export function demoCategories(): CategoryCount[] {
  const db = loadDB()
  const map = new Map<string, number>()
  for (const product of db.products.filter((item) => item.active && item.category)) {
    map.set(product.category, (map.get(product.category) ?? 0) + 1)
  }
  return [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
}

export function demoTrackView(productId: string) {
  const db = loadDB()
  const product = db.products.find((item) => item.id === productId)
  if (!product) return
  product.views = (product.views ?? 0) + 1
  saveDB()
}

export function demoFavorites(): Product[] {
  const db = loadDB()
  const ids = db.user ? (db.favorites[db.user.id] ?? []) : []
  return db.products.filter((product) => ids.includes(product.id) && product.active)
}

export function demoFavoriteIds(): string[] {
  const db = loadDB()
  return db.user ? (db.favorites[db.user.id] ?? []) : []
}

export function demoToggleFavorite(productId: string): boolean {
  const db = loadDB()
  if (!db.user) throw new Error('Inicia sesión para guardar favoritos.')
  const list = db.favorites[db.user.id] ?? []
  const has = list.includes(productId)
  db.favorites[db.user.id] = has ? list.filter((id) => id !== productId) : [...list, productId]
  saveDB()
  return !has
}

export function demoCreateInquiry(input: {
  product_id: string | null
  name: string
  contact: string
  message: string
}): void {
  const db = loadDB()
  const inquiry: Inquiry = {
    id: crypto.randomUUID(),
    user_id: db.user?.id ?? null,
    product_id: input.product_id,
    name: input.name.trim(),
    contact: input.contact.trim(),
    message: input.message.trim(),
    status: 'nueva',
    created_at: new Date().toISOString(),
  }
  db.inquiries = [inquiry, ...db.inquiries]
  saveDB()
}

export function demoInquiries(): Inquiry[] {
  const db = loadDB()
  return db.inquiries.map((inquiry) => ({
    ...inquiry,
    products: inquiry.product_id
      ? (() => {
          const product = db.products.find((item) => item.id === inquiry.product_id)
          return product ? { name: product.name, slug: product.slug } : null
        })()
      : null,
  }))
}

export function demoMyInquiries(): Inquiry[] {
  const db = loadDB()
  if (!db.user) return []
  return demoInquiries().filter((inquiry) => inquiry.user_id === db.user?.id)
}

export function demoUpdateInquiry(id: string, status: Inquiry['status']) {
  const db = loadDB()
  const inquiry = db.inquiries.find((item) => item.id === id)
  if (inquiry) inquiry.status = status
  saveDB()
}

export function demoAdminProducts(): Product[] {
  return [...loadDB().products].sort((a, b) => (a.sort_order ?? 99) - (b.sort_order ?? 99))
}

export function demoAdminStats(): AdminStats {
  const db = loadDB()
  const products = db.products
  const inquiries = db.inquiries
  return {
    products: products.length,
    active: products.filter((product) => product.active).length,
    out_of_stock: products.filter((product) => (product.quantity ?? 0) <= 0).length,
    low_stock: products.filter(
      (product) => (product.quantity ?? 0) > 0 && (product.quantity ?? 0) <= 3,
    ).length,
    inquiries_new: inquiries.filter((inquiry) => inquiry.status === 'nueva').length,
    inquiries_total: inquiries.length,
    users: db.user ? 1 : 0,
    views: products.reduce((sum, product) => sum + (product.views ?? 0), 0),
    top_products: [...products]
      .sort((a, b) => b.views - a.views)
      .slice(0, 5)
      .map((product) => ({ name: product.name, views: product.views, slug: product.slug })),
    recent_inquiries: demoInquiries().slice(0, 5),
    categories: demoCategories(),
  }
}

export function demoSaveProduct(input: ProductInput, id?: string): Product {
  const db = loadDB()
  if (id) {
    const index = db.products.findIndex((product) => product.id === id)
    if (index < 0) throw new Error('Producto no encontrado')
    const updated: Product = {
      ...db.products[index],
      ...input,
      updated_at: new Date().toISOString(),
    }
    db.products[index] = updated
    saveDB()
    return updated
  }
  const product: Product = {
    ...input,
    id: crypto.randomUUID(),
    views: 0,
    sort_order: Math.max(0, ...db.products.map((item) => item.sort_order ?? 0)) + 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  db.products = [product, ...db.products]
  saveDB()
  return product
}

export function demoDeleteProduct(id: string) {
  const db = loadDB()
  db.products = db.products.filter((product) => product.id !== id)
  for (const userId of Object.keys(db.favorites)) {
    db.favorites[userId] = db.favorites[userId].filter((productId) => productId !== id)
  }
  saveDB()
}

export function demoDuplicateProduct(id: string): Product {
  const db = loadDB()
  const original = db.products.find((product) => product.id === id)
  if (!original) throw new Error('Producto no encontrado')
  const copy: Product = {
    ...original,
    id: crypto.randomUUID(),
    name: `${original.name} (copia)`,
    slug: `${original.slug}-copia-${Math.random().toString(36).slice(2, 6)}`,
    active: false,
    featured: false,
    views: 0,
    sort_order: Math.max(0, ...db.products.map((item) => item.sort_order ?? 0)) + 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  db.products = [...db.products, copy]
  saveDB()
  return copy
}

export function demoReorderProducts(ids: string[]) {
  const db = loadDB()
  ids.forEach((id, index) => {
    const product = db.products.find((item) => item.id === id)
    if (product) product.sort_order = index + 1
  })
  saveDB()
}

export function demoMedia(): MediaItem[] {
  return [...loadDB().media].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
}

export async function demoUpload(file: File): Promise<MediaItem> {
  if (file.size > 4 * 1024 * 1024) throw new Error('En la demo cada archivo debe pesar menos de 4 MB.')
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('No se pudo leer el archivo'))
    reader.readAsDataURL(file)
  })
  const item: MediaItem = {
    name: file.name,
    path: `demo/${crypto.randomUUID()}-${file.name}`,
    url,
    size: file.size,
    created_at: new Date().toISOString(),
    type: file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'other',
  }
  const db = loadDB()
  db.media = [item, ...db.media]
  saveDB()
  return item
}

export function demoDeleteMedia(path: string) {
  const db = loadDB()
  db.media = db.media.filter((item) => item.path !== path)
  saveDB()
}

export function demoProfile(): Profile | null {
  return loadDB().profile
}

export function demoUpdateProfile(patch: Partial<Profile>): Profile {
  const db = loadDB()
  const base: Profile =
    db.profile ?? {
      id: db.user?.id ?? 'demo-user',
      email: db.user?.email ?? null,
      name: db.user?.name ?? null,
      avatar: null,
      phone: null,
    }
  db.profile = { ...base, ...patch, id: base.id }
  saveDB()
  return db.profile
}

export function demoSlugIsFree(slug: string, ignoreId?: string): boolean {
  return !loadDB().products.some((product) => product.slug === slug && product.id !== ignoreId)
}

export function demoMakeSlug(name: string): string {
  const base = slugify(name) || 'producto'
  let candidate = base
  let index = 2
  while (!demoSlugIsFree(candidate)) {
    candidate = `${base}-${index++}`
  }
  return candidate
}
