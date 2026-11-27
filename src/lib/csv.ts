import type { Product, ProductInput } from '../types'

export function parseCsv(input: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index]
    if (inQuotes) {
      if (char === '"') {
        if (input[index + 1] === '"') {
          cell += '"'
          index += 1
        } else {
          inQuotes = false
        }
      } else {
        cell += char
      }
      continue
    }
    if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(cell)
      cell = ''
    } else if (char === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else if (char !== '\r') {
      cell += char
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((line) => line.some((value) => value.trim() !== ''))
}

function escapeCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value)
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

export function toCsv(rows: unknown[][]): string {
  return rows.map((row) => row.map(escapeCell).join(',')).join('\r\n')
}

export const PRODUCT_CSV_HEADERS = [
  'nombre',
  'slug',
  'precio',
  'precio_comparacion',
  'cantidad',
  'categoria',
  'descripcion',
  'marca',
  'sku',
  'imagenes',
  'link',
  'activo',
  'destacado',
] as const

export function productsToCsv(products: Product[]): string {
  const rows: unknown[][] = [PRODUCT_CSV_HEADERS as unknown as unknown[]]
  for (const product of products) {
    rows.push([
      product.name,
      product.slug,
      product.price ?? '',
      product.compare_at_price ?? '',
      product.quantity ?? '',
      product.category,
      product.description,
      product.brand ?? '',
      product.sku ?? '',
      product.images.join('|'),
      product.link ?? '',
      product.active ? 'si' : 'no',
      product.featured ? 'si' : 'no',
    ])
  }
  return toCsv(rows)
}

const HEADER_MAP: Record<string, string> = {
  nombre: 'name',
  name: 'name',
  slug: 'slug',
  precio: 'price',
  price: 'price',
  precio_comparacion: 'compare_at_price',
  compare_at_price: 'compare_at_price',
  cantidad: 'quantity',
  quantity: 'quantity',
  categoria: 'category',
  category: 'category',
  descripcion: 'description',
  description: 'description',
  marca: 'brand',
  brand: 'brand',
  sku: 'sku',
  imagenes: 'images',
  images: 'images',
  link: 'link',
  activo: 'active',
  active: 'active',
  destacado: 'featured',
  featured: 'featured',
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
}

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === '') return fallback
  return ['si', 'sí', 'true', '1', 'yes', 'x'].includes(value.trim().toLowerCase())
}

function parseNumber(value: string | undefined): number | null {
  if (value === undefined || value.trim() === '') return null
  const cleaned = value.replace(/[^\d.-]/g, '')
  const parsed = Number(cleaned)
  return Number.isFinite(parsed) ? parsed : null
}

export interface CsvProductRow {
  input: ProductInput
  error?: string
}

export function csvToProducts(text: string): CsvProductRow[] {
  const rows = parseCsv(text)
  if (rows.length < 2) return []
  const headers = rows[0].map((header) => HEADER_MAP[normalizeHeader(header)] ?? normalizeHeader(header))
  const results: CsvProductRow[] = []

  for (const row of rows.slice(1)) {
    const record: Record<string, string> = {}
    headers.forEach((header, index) => {
      record[header] = (row[index] ?? '').trim()
    })
    const name = record.name ?? ''
    const images = (record.images ?? '')
      .split('|')
      .map((url) => url.trim())
      .filter(Boolean)
    const input: ProductInput = {
      name,
      slug: record.slug ?? '',
      price: parseNumber(record.price),
      compare_at_price: parseNumber(record.compare_at_price),
      quantity: parseNumber(record.quantity),
      category: record.category || 'General',
      description: record.description ?? '',
      images,
      videos: [],
      link: record.link || null,
      catalog_link: null,
      active: parseBool(record.active, true),
      featured: parseBool(record.featured, false),
      brand: record.brand || null,
      sku: record.sku || null,
    }
    results.push({
      input,
      error: name ? undefined : 'Falta el nombre del producto',
    })
  }
  return results
}
