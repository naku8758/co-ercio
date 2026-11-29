import type { User } from '@supabase/supabase-js'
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
} from '../types'
import { isDemo, requireClient } from './supabase'
import { compressImage, fileExtension } from './image'
import { slugify } from './format'
import * as demo from './demo'

const MAX_VIDEO_BYTES = 25 * 1024 * 1024
const MAX_IMAGE_BYTES = 8 * 1024 * 1024

function mapUser(user: User | null | undefined): AuthUser | null {
  if (!user) return null
  const meta = user.user_metadata ?? {}
  return {
    id: user.id,
    email: user.email ?? null,
    name: (meta.full_name as string) || (meta.name as string) || user.email?.split('@')[0] || null,
    avatar: (meta.avatar_url as string) || (meta.picture as string) || null,
  }
}

function fail(message: string): never {
  throw new Error(message)
}

function friendly(error: { message?: string } | null | undefined, fallback: string): never {
  const raw = error?.message ?? ''
  if (/duplicate key/i.test(raw)) fail('Ya existe un registro con ese dato (revisa el slug o el correo).')
  if (/already registered|user already exists|email.*registered/i.test(raw))
    fail('Ya existe una cuenta con ese correo. Inicia sesión o usa otro correo.')
  if (/password.*(?:short|weak|invalid)|weak password/i.test(raw))
    fail('La contraseña debe tener al menos 6 caracteres.')
  if (/invalid.*email|email.*invalid|unable to validate email/i.test(raw))
    fail('Escribe un correo electrónico válido.')
  if (/row-level security|permission denied|violates row-level/i.test(raw))
    fail('Tu sesión no tiene permiso para esta acción. Vuelve a entrar al panel.')
  if (/JWT|token|session/i.test(raw)) fail('Tu sesión expiró. Vuelve a iniciar sesión.')
  fail(raw || fallback)
}

const EMPTY_SETTINGS: SiteSettings = {
  id: 1,
  name: 'Co-Ercio',
  tagline: 'Todo lo que buscas, en un solo catálogo',
  about: '',
  whatsapp: '',
  email: '',
  facebook: '',
  instagram: '',
  tiktok: '',
  store: '',
  address: 'Suba, Bogotá',
  hours: '',
  announcement: '',
  logo_url: '',
  hero_video_url: '',
  hero_poster_url: '',
  banners: [],
}

function sessionId(): string {
  try {
    const key = 'co-ercio-session'
    let value = sessionStorage.getItem(key)
    if (!value) {
      value = crypto.randomUUID()
      sessionStorage.setItem(key, value)
    }
    return value
  } catch {
    return 'anon'
  }
}

export const api = {
  demo: isDemo,

  // ——— Sesión ————————————————————————————————————————————————
  async getSession(): Promise<AuthUser | null> {
    if (isDemo) return demo.demoGetUser()
    const { data } = await requireClient().auth.getSession()
    return mapUser(data.session?.user)
  },

  onAuthChange(callback: () => void): () => void {
    if (isDemo) return demo.demoOnChange(callback)
    const { data } = requireClient().auth.onAuthStateChange(() => callback())
    return () => data.subscription.unsubscribe()
  },

  async signInWithGoogle(): Promise<void> {
    if (isDemo) {
      demo.demoSignIn()
      return
    }
    const { error } = await requireClient().auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/cuenta`,
        queryParams: { prompt: 'select_account' },
      },
    })
    if (error) friendly(error, 'No se pudo abrir el inicio de sesión con Google.')
  },

  async signInWithPassword(email: string, password: string): Promise<void> {
    if (isDemo) {
      demo.demoSignIn()
      return
    }
    const { error } = await requireClient().auth.signInWithPassword({ email, password })
    if (error) friendly(error, 'Correo o contraseña incorrectos.')
  },

  /** Crea una cuenta. Devuelve true cuando Supabase pide confirmar el correo. */
  async signUpWithPassword(
    email: string,
    password: string,
    name: string,
  ): Promise<boolean> {
    if (isDemo) {
      demo.demoSignIn()
      return false
    }
    const { data, error } = await requireClient().auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: `${window.location.origin}/cuenta`,
      },
    })
    if (error) friendly(error, 'No se pudo crear la cuenta. Intenta de nuevo.')
    return !data.session
  },

  async signOut(): Promise<void> {
    if (isDemo) {
      demo.demoSignOut()
      return
    }
    const { error } = await requireClient().auth.signOut()
    if (error) friendly(error, 'No se pudo cerrar la sesión.')
  },

  async isAdmin(): Promise<boolean> {
    if (isDemo) return demo.demoIsAdmin()
    const { data, error } = await requireClient().rpc('is_admin')
    if (error) return false
    return Boolean(data)
  },

  async adminUnlock(pin: string): Promise<boolean> {
    if (isDemo) return demo.demoUnlock(pin)
    const { data, error } = await requireClient().rpc('admin_unlock', { pin })
    if (error) friendly(error, 'No se pudo verificar el PIN.')
    return Boolean(data)
  },

  async adminLogout(): Promise<void> {
    if (isDemo) {
      demo.demoAdminLogout()
      return
    }
    const { error } = await requireClient().rpc('admin_logout')
    if (error) friendly(error, 'No se pudo cerrar el panel.')
  },

  // ——— Negocio ————————————————————————————————————————————————
  async getSettings(): Promise<SiteSettings> {
    if (isDemo) return demo.demoGetSettings()
    const { data, error } = await requireClient()
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
    if (error) friendly(error, 'No se pudo cargar la información del negocio.')
    return { ...EMPTY_SETTINGS, ...(data ?? {}) } as SiteSettings
  },

  async updateSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
    if (isDemo) return demo.demoUpdateSettings(patch)
    const { data, error } = await requireClient()
      .from('site_settings')
      .update(patch)
      .eq('id', 1)
      .select()
      .single()
    if (error) friendly(error, 'No se pudieron guardar los datos del negocio.')
    return data as SiteSettings
  },

  // ——— Catálogo ————————————————————————————————————————————————
  async listProducts(query: ProductQuery = {}): Promise<ProductPage> {
    if (isDemo) return demo.demoListProducts(query)
    const client = requireClient()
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
    const { data, error } = await client.rpc('search_products', {
      q,
      category: category || null,
      sort,
      page,
      page_size: pageSize,
      min_price: minPrice,
      max_price: maxPrice,
      only_available: onlyAvailable,
    })
    if (!error && data) {
      const payload = data as { items: Product[]; total: number }
      return { items: payload.items ?? [], total: Number(payload.total ?? 0) }
    }

    // Respaldo si las migraciones de búsqueda aún no se ejecutaron.
    let builder = client
      .from('products')
      .select('*', { count: 'exact' })
      .eq('active', true)
    if (category) builder = builder.eq('category', category)
    if (onlyAvailable) builder = builder.gt('quantity', 0)
    if (minPrice !== null) builder = builder.gte('price', minPrice)
    if (maxPrice !== null) builder = builder.lte('price', maxPrice)
    if (q.trim()) {
      const term = q.replace(/[,()%]/g, ' ').trim()
      builder = builder.or(`name.ilike.%${term}%,category.ilike.%${term}%,description.ilike.%${term}%`)
    }
    const order =
      sort === 'price_asc'
        ? { column: 'price', ascending: true }
        : sort === 'price_desc'
          ? { column: 'price', ascending: false }
          : sort === 'name'
            ? { column: 'name', ascending: true }
            : sort === 'popular'
              ? { column: 'views', ascending: false }
              : { column: 'sort_order', ascending: true }
    const from = (page - 1) * pageSize
    const { data: rows, error: listError, count } = await builder
      .order(order.column, { ascending: order.ascending, nullsFirst: false })
      .range(from, from + pageSize - 1)
    if (listError) friendly(listError, 'No se pudo cargar el catálogo.')
    return { items: (rows ?? []) as Product[], total: count ?? rows?.length ?? 0 }
  },

  async getProduct(slugOrId: string): Promise<Product | null> {
    if (isDemo) return demo.demoGetProduct(slugOrId)
    const client = requireClient()
    const bySlug = await client.from('products').select('*').eq('slug', slugOrId).maybeSingle()
    if (bySlug.data) return bySlug.data as Product
    if (/^[0-9a-f-]{36}$/i.test(slugOrId)) {
      const byId = await client.from('products').select('*').eq('id', slugOrId).maybeSingle()
      if (byId.data) return byId.data as Product
    }
    return null
  },

  async getRelated(product: Product, limit = 4): Promise<Product[]> {
    if (isDemo) return demo.demoRelated(product, limit)
    const client = requireClient()
    const { data, error } = await client
      .from('products')
      .select('*')
      .eq('active', true)
      .eq('category', product.category)
      .neq('id', product.id)
      .order('views', { ascending: false })
      .limit(limit)
    if (error) return []
    const items = (data ?? []) as Product[]
    if (items.length >= limit) return items
    const { data: extra } = await client
      .from('products')
      .select('*')
      .eq('active', true)
      .neq('id', product.id)
      .order('sort_order', { ascending: true })
      .limit(limit * 2)
    const seen = new Set(items.map((item) => item.id))
    for (const item of (extra ?? []) as Product[]) {
      if (items.length >= limit) break
      if (!seen.has(item.id)) {
        items.push(item)
        seen.add(item.id)
      }
    }
    return items
  },

  async getCategories(): Promise<CategoryCount[]> {
    if (isDemo) return demo.demoCategories()
    const client = requireClient()
    const { data, error } = await client.rpc('product_categories')
    if (!error && Array.isArray(data)) return data as CategoryCount[]
    const { data: rows } = await client.from('products').select('category').eq('active', true)
    const map = new Map<string, number>()
    for (const row of rows ?? []) {
      const name = (row as { category: string | null }).category
      if (name) map.set(name, (map.get(name) ?? 0) + 1)
    }
    return [...map.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'))
  },

  async trackView(productId: string): Promise<void> {
    if (isDemo) {
      demo.demoTrackView(productId)
      return
    }
    await requireClient().rpc('track_product_view', {
      p_product: productId,
      p_session: sessionId(),
    })
  },

  // ——— Favoritos ————————————————————————————————————————————————
  async getFavoriteIds(): Promise<string[]> {
    if (isDemo) return demo.demoFavoriteIds()
    const client = requireClient()
    const { data: session } = await client.auth.getSession()
    const user = session.session?.user
    if (!user) return []
    const { data, error } = await client
      .from('favorites')
      .select('product_id')
      .eq('user_id', user.id)
    if (error) return []
    return (data ?? []).map((row) => (row as { product_id: string }).product_id)
  },

  async listFavorites(): Promise<Product[]> {
    if (isDemo) return demo.demoFavorites()
    const client = requireClient()
    const { data: session } = await client.auth.getSession()
    const user = session.session?.user
    if (!user) return []
    const { data, error } = await client
      .from('favorites')
      .select('products(*)')
      .eq('user_id', user.id)
    if (error) friendly(error, 'No se pudieron cargar tus favoritos.')
    return (data ?? [])
      .map((row) => (row as unknown as { products: Product | null }).products)
      .filter((product): product is Product => Boolean(product?.active))
  },

  async toggleFavorite(productId: string): Promise<boolean> {
    if (isDemo) return demo.demoToggleFavorite(productId)
    const client = requireClient()
    const { data: session } = await client.auth.getSession()
    const user = session.session?.user
    if (!user) fail('Inicia sesión para guardar favoritos.')
    const { data: existing } = await client
      .from('favorites')
      .select('product_id')
      .eq('user_id', user.id)
      .eq('product_id', productId)
      .maybeSingle()
    if (existing) {
      const { error } = await client
        .from('favorites')
        .delete()
        .eq('user_id', user.id)
        .eq('product_id', productId)
      if (error) friendly(error, 'No se pudo quitar el favorito.')
      return false
    }
    const { error } = await client.from('favorites').insert({ user_id: user.id, product_id: productId })
    if (error) friendly(error, 'No se pudo guardar el favorito.')
    return true
  },

  // ——— Consultas ————————————————————————————————————————————————
  async createInquiry(input: {
    product_id: string | null
    name: string
    contact: string
    message: string
  }): Promise<void> {
    if (isDemo) {
      demo.demoCreateInquiry(input)
      return
    }
    const client = requireClient()
    const { data: session } = await client.auth.getSession()
    const { error } = await client.from('inquiries').insert({
      ...input,
      user_id: session.session?.user.id ?? null,
    })
    if (error) friendly(error, 'No se pudo enviar la consulta.')
  },

  async listInquiries(): Promise<Inquiry[]> {
    if (isDemo) return demo.demoInquiries()
    const { data, error } = await requireClient()
      .from('inquiries')
      .select('*, products(name, slug)')
      .order('created_at', { ascending: false })
    if (error) friendly(error, 'No se pudieron cargar las consultas.')
    return (data ?? []) as Inquiry[]
  },

  async listMyInquiries(): Promise<Inquiry[]> {
    if (isDemo) return demo.demoMyInquiries()
    const client = requireClient()
    const { data: session } = await client.auth.getSession()
    const user = session.session?.user
    if (!user) return []
    const { data, error } = await client
      .from('inquiries')
      .select('*, products(name, slug)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
    if (error) return []
    return (data ?? []) as Inquiry[]
  },

  async updateInquiry(id: string, status: Inquiry['status']): Promise<void> {
    if (isDemo) {
      demo.demoUpdateInquiry(id, status)
      return
    }
    const { error } = await requireClient().from('inquiries').update({ status }).eq('id', id)
    if (error) friendly(error, 'No se pudo actualizar la consulta.')
  },

  // ——— Administración ————————————————————————————————————————————————
  async adminStats(): Promise<AdminStats> {
    if (isDemo) return demo.demoAdminStats()
    const client = requireClient()
    const { data, error } = await client.rpc('admin_stats')
    if (!error && data) return data as AdminStats
    const [productsRes, inquiriesRes, profilesRes] = await Promise.all([
      client.from('products').select('*'),
      client.from('inquiries').select('*, products(name, slug)').order('created_at', { ascending: false }),
      client.from('profiles').select('id', { count: 'exact', head: true }),
    ])
    const products = (productsRes.data ?? []) as Product[]
    const inquiries = (inquiriesRes.data ?? []) as Inquiry[]
    return {
      products: products.length,
      active: products.filter((product) => product.active).length,
      out_of_stock: products.filter((product) => (product.quantity ?? 0) <= 0).length,
      low_stock: products.filter(
        (product) => (product.quantity ?? 0) > 0 && (product.quantity ?? 0) <= 3,
      ).length,
      inquiries_new: inquiries.filter((inquiry) => inquiry.status === 'nueva').length,
      inquiries_total: inquiries.length,
      users: profilesRes.count ?? 0,
      views: products.reduce((sum, product) => sum + (product.views ?? 0), 0),
      top_products: [...products]
        .sort((a, b) => (b.views ?? 0) - (a.views ?? 0))
        .slice(0, 5)
        .map((product) => ({ name: product.name, views: product.views ?? 0, slug: product.slug })),
      recent_inquiries: inquiries.slice(0, 5),
      categories: await api.getCategories(),
    }
  },

  async adminListProducts(): Promise<Product[]> {
    if (isDemo) return demo.demoAdminProducts()
    const { data, error } = await requireClient()
      .from('products')
      .select('*')
      .order('sort_order', { ascending: true })
    if (error) friendly(error, 'No se pudieron cargar los productos.')
    return (data ?? []) as Product[]
  },

  async saveProduct(input: ProductInput, id?: string): Promise<Product> {
    if (isDemo) return demo.demoSaveProduct(input, id)
    const client = requireClient()
    if (id) {
      const { data, error } = await client.from('products').update(input).eq('id', id).select().single()
      if (error) friendly(error, 'No se pudo guardar el producto.')
      return data as Product
    }
    const { data, error } = await client.from('products').insert(input).select().single()
    if (error) friendly(error, 'No se pudo crear el producto.')
    return data as Product
  },

  async deleteProduct(id: string): Promise<void> {
    if (isDemo) {
      demo.demoDeleteProduct(id)
      return
    }
    const { error } = await requireClient().from('products').delete().eq('id', id)
    if (error) friendly(error, 'No se pudo borrar el producto.')
  },

  async duplicateProduct(id: string): Promise<Product> {
    if (isDemo) return demo.demoDuplicateProduct(id)
    const client = requireClient()
    const { data: original, error } = await client.from('products').select('*').eq('id', id).single()
    if (error || !original) friendly(error, 'No se encontró el producto.')
    const source = original as Product
    const copy = {
      name: `${source.name} (copia)`,
      slug: `${source.slug}-copia-${Math.random().toString(36).slice(2, 6)}`,
      price: source.price,
      compare_at_price: source.compare_at_price,
      quantity: source.quantity,
      category: source.category,
      description: source.description,
      images: source.images,
      videos: source.videos,
      link: source.link,
      catalog_link: source.catalog_link,
      active: false,
      featured: false,
      brand: source.brand,
      sku: null,
    }
    const { data, error: insertError } = await client.from('products').insert(copy).select().single()
    if (insertError) friendly(insertError, 'No se pudo duplicar el producto.')
    return data as Product
  },

  async reorderProducts(ids: string[]): Promise<void> {
    if (isDemo) {
      demo.demoReorderProducts(ids)
      return
    }
    const client = requireClient()
    const results = await Promise.all(
      ids.map((id, index) =>
        client.from('products').update({ sort_order: index + 1 }).eq('id', id),
      ),
    )
    const failed = results.find((result) => result.error)
    if (failed?.error) friendly(failed.error, 'No se pudo guardar el orden.')
  },

  async makeSlug(name: string): Promise<string> {
    const base = slugify(name) || 'producto'
    if (isDemo) return demo.demoMakeSlug(name)
    const client = requireClient()
    let candidate = base
    let index = 2
    for (;;) {
      const { data } = await client.from('products').select('id').eq('slug', candidate).maybeSingle()
      if (!data) return candidate
      candidate = `${base}-${index++}`
    }
  },

  // ——— Medios ————————————————————————————————————————————————
  async listMedia(): Promise<MediaItem[]> {
    if (isDemo) return demo.demoMedia()
    const client = requireClient()
    const { data, error } = await client.storage.from('media').list('products', {
      limit: 200,
      sortBy: { column: 'created_at', order: 'desc' },
    })
    if (error) friendly(error, 'No se pudo cargar la biblioteca de medios.')
    return (data ?? [])
      .filter((file) => file.name && !file.name.startsWith('.'))
      .map((file) => {
        const path = `products/${file.name}`
        const ext = fileExtension(file.name)
        return {
          name: file.name,
          path,
          url: client.storage.from('media').getPublicUrl(path).data.publicUrl,
          size: Number(file.metadata?.size ?? 0),
          created_at: file.created_at ?? null,
          type: ['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif'].includes(ext)
            ? 'image'
            : ['mp4', 'webm', 'mov'].includes(ext)
              ? 'video'
              : 'other',
        } satisfies MediaItem
      })
  },

  async uploadMedia(file: File): Promise<MediaItem> {
    if (isDemo) return demo.demoUpload(file)
    const client = requireClient()
    const isVideo = file.type.startsWith('video/')
    if (isVideo && file.size > MAX_VIDEO_BYTES)
      fail('El video supera 25 MB. Comprímelo antes de subirlo.')
    if (!isVideo && file.size > MAX_IMAGE_BYTES) fail('La imagen supera 8 MB.')
    const prepared = isVideo ? file : await compressImage(file)
    const ext = fileExtension(prepared.name) || (isVideo ? 'mp4' : 'webp')
    const path = `products/${crypto.randomUUID()}.${ext}`
    const { error } = await client.storage.from('media').upload(path, prepared, {
      cacheControl: '31536000',
      upsert: false,
      contentType: prepared.type,
    })
    if (error) friendly(error, 'No se pudo subir el archivo.')
    return {
      name: prepared.name,
      path,
      url: client.storage.from('media').getPublicUrl(path).data.publicUrl,
      size: prepared.size,
      created_at: new Date().toISOString(),
      type: isVideo ? 'video' : 'image',
    }
  },

  async deleteMedia(path: string): Promise<void> {
    if (isDemo) {
      demo.demoDeleteMedia(path)
      return
    }
    const { error } = await requireClient().storage.from('media').remove([path])
    if (error) friendly(error, 'No se pudo borrar el archivo.')
  },

  // ——— Perfil ————————————————————————————————————————————————
  async getProfile(): Promise<Profile | null> {
    if (isDemo) return demo.demoProfile()
    const client = requireClient()
    const { data: session } = await client.auth.getSession()
    const user = session.session?.user
    if (!user) return null
    const { data } = await client.from('profiles').select('*').eq('id', user.id).maybeSingle()
    return (data as Profile | null) ?? null
  },

  async updateProfile(patch: Partial<Profile>): Promise<Profile> {
    if (isDemo) return demo.demoUpdateProfile(patch)
    const client = requireClient()
    const { data: session } = await client.auth.getSession()
    const user = session.session?.user
    if (!user) fail('Inicia sesión para actualizar tu perfil.')
    const { data, error } = await client
      .from('profiles')
      .update(patch)
      .eq('id', user.id)
      .select()
      .single()
    if (error) friendly(error, 'No se pudo guardar tu perfil.')
    return data as Profile
  },
}

export type Api = typeof api
