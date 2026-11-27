import type { Product } from '../types'

export const COP = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

export const NUM = new Intl.NumberFormat('es-CO')

export function money(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return 'Precio a consultar'
  return COP.format(Number(value)).replace(/\s/g, ' ')
}

export function normalize(text: string | null | undefined): string {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function slugify(text: string): string {
  return normalize(text)
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 70)
}

export function whatsappLink(phone: string | null | undefined, message: string): string {
  const digits = String(phone ?? '').replace(/\D/g, '')
  const withCountry = digits.length === 10 ? `57${digits}` : digits
  return `https://wa.me/${withCountry}?text=${encodeURIComponent(message)}`
}

export type StockTone = 'ok' | 'low' | 'out' | 'unknown'

export function stockInfo(product: Pick<Product, 'quantity'>): { label: string; tone: StockTone } {
  if (product.quantity === null || product.quantity === undefined)
    return { label: 'Disponibilidad por confirmar', tone: 'unknown' }
  if (product.quantity <= 0) return { label: 'Agotado', tone: 'out' }
  if (product.quantity <= 3)
    return { label: `Quedan ${product.quantity}`, tone: 'low' }
  return { label: 'Disponible', tone: 'ok' }
}

export function isNew(createdAt: string, days = 21): boolean {
  const created = new Date(createdAt).getTime()
  if (Number.isNaN(created)) return false
  return Date.now() - created < days * 86_400_000
}

export function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    date,
  )
}

export function formatDateTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function initials(name: string | null | undefined): string {
  return String(name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

/** Cambia el ancho de una URL de Unsplash sin perder el resto de parámetros. */
export function imageAt(url: string, width: number): string {
  if (!url) return url
  if (url.includes('images.unsplash.com')) {
    return url.replace(/([?&])w=\d+/, `$1w=${width}`)
  }
  return url
}

export function srcSet(url: string, widths = [400, 640, 900, 1200]): string {
  if (!url || !url.includes('images.unsplash.com')) return ''
  return widths.map((w) => `${imageAt(url, w)} ${w}w`).join(', ')
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
