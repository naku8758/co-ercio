export type SortKey = 'recent' | 'price_asc' | 'price_desc' | 'name' | 'popular'

export interface Product {
  id: string
  slug: string
  name: string
  price: number | null
  compare_at_price: number | null
  quantity: number | null
  category: string
  description: string
  images: string[]
  videos: string[]
  link: string | null
  catalog_link: string | null
  active: boolean
  featured: boolean
  brand: string | null
  sku: string | null
  sort_order: number
  views: number
  created_at: string
  updated_at: string
}

export interface Banner {
  title: string
  text: string
  href: string
  image?: string
}

export interface SiteSettings {
  id: number
  name: string
  tagline: string
  about: string
  whatsapp: string
  email: string
  facebook: string
  instagram: string
  tiktok: string
  store: string
  address: string
  hours: string
  announcement: string
  logo_url: string
  hero_video_url: string
  hero_poster_url: string
  banners: Banner[]
}

export interface Profile {
  id: string
  email: string | null
  name: string | null
  avatar: string | null
  phone: string | null
  created_at?: string
}

export interface AuthUser {
  id: string
  email: string | null
  name: string | null
  avatar: string | null
}

export interface Inquiry {
  id: string
  user_id: string | null
  product_id: string | null
  name: string
  contact: string
  message: string
  status: 'nueva' | 'atendida'
  created_at: string
  products?: Pick<Product, 'name' | 'slug'> | null
}

export interface CategoryCount {
  name: string
  count: number
}

export interface ProductQuery {
  q?: string
  category?: string
  sort?: SortKey
  page?: number
  pageSize?: number
  minPrice?: number | null
  maxPrice?: number | null
  onlyAvailable?: boolean
}

export interface ProductPage {
  items: Product[]
  total: number
}

export interface ProductInput {
  name: string
  slug: string
  price: number | null
  compare_at_price: number | null
  quantity: number | null
  category: string
  description: string
  images: string[]
  videos: string[]
  link: string | null
  catalog_link: string | null
  active: boolean
  featured: boolean
  brand: string | null
  sku: string | null
}

export interface MediaItem {
  name: string
  path: string
  url: string
  size: number
  created_at: string | null
  type: 'image' | 'video' | 'other'
}

export interface AdminStats {
  products: number
  active: number
  out_of_stock: number
  low_stock: number
  inquiries_new: number
  inquiries_total: number
  users: number
  views: number
  top_products: Array<{ name: string; views: number; slug: string }>
  recent_inquiries: Inquiry[]
  categories: CategoryCount[]
}
