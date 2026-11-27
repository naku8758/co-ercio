import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_ADMIN_EMAIL, DEMO_PIN, demoAdminLogout, demoAdminStats, demoCategories, demoCreateInquiry, demoFavoriteIds, demoFavorites, demoGetProduct, demoGetUser, demoIsAdmin, demoListProducts, demoMyInquiries, demoSaveProduct, demoSignIn, demoSignOut, demoToggleFavorite, demoUnlock, demoUpdateInquiry, resetDemo } from './demo'
import type { ProductInput } from '../types'

function memoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, String(value))
    },
    removeItem: (key: string) => {
      values.delete(key)
    },
    clear: () => values.clear(),
    key: (index: number) => [...values.keys()][index] ?? null,
    get length() {
      return values.size
    },
  }
}

const storage = memoryStorage()
let uuid = 0

vi.stubGlobal('localStorage', storage)
vi.stubGlobal('crypto', { randomUUID: () => `uuid-de-prueba-${++uuid}` })

beforeEach(() => {
  storage.clear()
  uuid = 0
  resetDemo()
})

afterAll(() => {
  vi.unstubAllGlobals()
})

describe('catálogo de demostración', () => {
  it('lista, busca, filtra y ordena productos', () => {
    const page = demoListProducts()
    expect(page.total).toBe(22)
    expect(page.items).toHaveLength(12)

    const search = demoListProducts({ q: 'audifonos', pageSize: 20 })
    expect(search.items.map((product) => product.slug)).toContain('audifonos-bluetooth-nova')
    expect(search.total).toBeGreaterThan(0)

    const hogar = demoListProducts({ category: 'Hogar', pageSize: 50 })
    expect(hogar.total).toBeGreaterThan(0)
    expect(hogar.items.every((product) => product.category === 'Hogar')).toBe(true)

    const available = demoListProducts({ onlyAvailable: true, pageSize: 50 })
    expect(available.items.every((product) => (product.quantity ?? 0) > 0)).toBe(true)

    const sorted = demoListProducts({ sort: 'price_asc', pageSize: 50 })
    expect(sorted.items[0].price ?? 0).toBeLessThanOrEqual(sorted.items[1].price ?? 0)
    expect(demoGetProduct('audifonos-bluetooth-nova')?.name).toBe('Audífonos Bluetooth Nova')
    expect(demoCategories().map((category) => category.name)).toContain('Tecnología')
  })

  it('exige sesión para guardar favoritos', () => {
    expect(demoFavoriteIds()).toEqual([])
    expect(() => demoToggleFavorite('p-01')).toThrow(/Inicia sesión/)

    demoSignIn()
    expect(demoGetUser()?.email).toBe(DEMO_ADMIN_EMAIL)
    expect(demoToggleFavorite('p-01')).toBe(true)
    expect(demoFavoriteIds()).toContain('p-01')
    expect(demoFavorites().map((product) => product.id)).toEqual(['p-01'])
    expect(demoToggleFavorite('p-01')).toBe(false)
    expect(demoFavoriteIds()).not.toContain('p-01')
  })

  it('registra consultas del usuario y las marca como atendidas', () => {
    demoSignIn()
    expect(demoMyInquiries()).toHaveLength(0)

    demoCreateInquiry({
      product_id: 'p-01',
      name: 'Laura',
      contact: 'laura@ejemplo.com',
      message: '¿Tiene garantía?',
    })
    const mine = demoMyInquiries()
    expect(mine).toHaveLength(1)
    expect(mine[0]).toMatchObject({ name: 'Laura', status: 'nueva', product_id: 'p-01' })

    demoUpdateInquiry(mine[0].id, 'atendida')
    expect(demoMyInquiries()[0].status).toBe('atendida')

    demoSignOut()
    expect(demoMyInquiries()).toHaveLength(0)
  })

  it('protege el panel con el PIN de demostración', () => {
    expect(demoIsAdmin()).toBe(false)
    demoSignIn()
    expect(demoUnlock('000000')).toBe(false)
    expect(demoIsAdmin()).toBe(false)
    expect(demoUnlock(DEMO_PIN)).toBe(true)
    expect(demoIsAdmin()).toBe(true)

    demoAdminLogout()
    expect(demoIsAdmin()).toBe(false)
    expect(demoAdminStats().products).toBe(22)
  })

  it('crea productos y los encuentra en el catálogo', () => {
    demoSignIn()
    expect(demoUnlock(DEMO_PIN)).toBe(true)

    const input: ProductInput = {
      name: 'Producto de prueba',
      slug: 'producto-de-prueba',
      price: 99_900,
      compare_at_price: null,
      quantity: 8,
      category: 'Hogar',
      description: 'Producto creado en una prueba.',
      images: [],
      videos: [],
      link: null,
      catalog_link: null,
      active: true,
      featured: false,
      brand: null,
      sku: null,
    }
    const created = demoSaveProduct(input)
    expect(created.slug).toBe('producto-de-prueba')
    expect(demoGetProduct('producto-de-prueba')?.name).toBe('Producto de prueba')
    expect(demoListProducts({ q: 'producto de prueba' }).total).toBe(1)
  })
})
