import { describe, expect, it } from 'vitest'
import { PRODUCT_CSV_HEADERS, csvToProducts, parseCsv, productsToCsv, toCsv } from './csv'
import type { Product } from '../types'

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p-01',
    slug: 'cafe-especial',
    name: 'Café, "Especial"',
    price: 189_900,
    compare_at_price: null,
    quantity: 5,
    category: 'Hogar',
    description: 'Café molido. Aroma intenso; ideal para la mañana.',
    images: ['https://ejemplo.com/uno.jpg', 'https://ejemplo.com/dos.jpg'],
    videos: [],
    link: null,
    catalog_link: null,
    active: true,
    featured: false,
    brand: 'Bruma',
    sku: 'HOG-001',
    sort_order: 1,
    views: 0,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-02T00:00:00.000Z',
    ...overrides,
  }
}

describe('CSV', () => {
  it('escapa comas, comillas y conserva acentos', () => {
    expect(toCsv([['a,b', 'c"d', 'línea']])).toBe('"a,b","c""d",línea')
    expect(parseCsv('"a,b","c""d",línea')).toEqual([['a,b', 'c"d', 'línea']])
  })

  it('hace una vuelta completa con encabezados en español', () => {
    const product = makeProduct()
    const csv = productsToCsv([product])
    const rows = parseCsv(csv)

    expect(rows[0]).toEqual([...PRODUCT_CSV_HEADERS])
    expect(rows[1][0]).toBe('Café, "Especial"')
    expect(rows[1][4]).toBe('5')
    expect(rows[1][5]).toBe('Hogar')
    expect(rows[1][9]).toBe(product.images.join('|'))

    const converted = csvToProducts(csv)
    expect(converted).toHaveLength(1)
    expect(converted[0].error).toBeUndefined()
    expect(converted[0].input).toMatchObject({
      name: product.name,
      slug: product.slug,
      price: 189_900,
      quantity: 5,
      category: 'Hogar',
      description: product.description,
      brand: 'Bruma',
      sku: 'HOG-001',
      active: true,
      featured: false,
    })
    expect(converted[0].input.images).toEqual(product.images)
  })

  it('valida filas sin nombre y accepta alias con acentos', () => {
    const csv = [
      'nombre,slug,precio,cantidad,categoría,activo,destacado,imagenes',
      'Audífonos Nova,audifonos-nova,189900,3,Tecnología,sí,no,https://ejemplo.com/a.jpg| https://ejemplo.com/b.jpg',
      ',sin-nombre,100,1,Hogar,no,no,',
    ].join('\r\n')

    const rows = csvToProducts(csv)
    expect(rows).toHaveLength(2)
    expect(rows[0].error).toBeUndefined()
    expect(rows[0].input).toMatchObject({
      name: 'Audífonos Nova',
      slug: 'audifonos-nova',
      price: 189_900,
      quantity: 3,
      category: 'Tecnología',
      active: true,
      featured: false,
    })
    expect(rows[0].input.images).toEqual([
      'https://ejemplo.com/a.jpg',
      'https://ejemplo.com/b.jpg',
    ])
    expect(rows[1].error).toBe('Falta el nombre del producto')
    expect(rows[1].input.active).toBe(false)
  })

  it('devuelve una lista vacía si solo hay encabezados', () => {
    expect(csvToProducts(PRODUCT_CSV_HEADERS.join(','))).toEqual([])
  })
})
