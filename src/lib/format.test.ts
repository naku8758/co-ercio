import { describe, expect, it } from 'vitest'
import { money, normalize, slugify, stockInfo, whatsappLink } from './format'

describe('precios en COP', () => {
  it('formatea pesos colombianos sin decimales', () => {
    const formatted = money(189_900)
    expect(formatted).toMatch(/189\.900/)
    expect(formatted).toMatch(/\$|COP/)
    expect(money(0)).toMatch(/0/)
  })

  it('muestra un texto claro cuando no hay precio', () => {
    expect(money(null)).toBe('Precio a consultar')
    expect(money(undefined)).toBe('Precio a consultar')
    expect(money(Number.NaN)).toBe('Precio a consultar')
  })
})

describe('normalización y slugs', () => {
  it('quita tildes, mayúsculas y puntuación', () => {
    expect(normalize('  Café   con   Azúcar! ')).toBe('cafe con azucar')
    expect(normalize(null)).toBe('')
  })

  it('crea slugs limpios y acotados', () => {
    expect(slugify('Sartén antiadherente Fuego!')).toBe('sarten-antiadherente-fuego')
    expect(slugify('---Hola   Mundo---')).toBe('hola-mundo')
    expect(slugify('a'.repeat(80))).toHaveLength(70)
  })
})

describe('enlaces de WhatsApp', () => {
  it('agrega el indicativo 57 a números de 10 dígitos', () => {
    expect(whatsappLink('300 123 4567', 'Hola')).toBe(
      'https://wa.me/573001234567?text=Hola',
    )
  })

  it('no duplica el indicativo cuando ya viene en el número', () => {
    const link = whatsappLink('+57 300 123 4567', 'Hola, me interesa')
    expect(link).toContain('wa.me/573001234567')
    expect(decodeURIComponent(new URL(link).searchParams.get('text') ?? '')).toBe(
      'Hola, me interesa',
    )
  })

  it('admite enlaces sin teléfono configurado', () => {
    expect(whatsappLink(null, 'Hola')).toBe('https://wa.me/?text=Hola')
  })
})

describe('estado de inventario', () => {
  it('clasifica disponibilidad, agotado, stock bajo y sin información', () => {
    expect(stockInfo({ quantity: null })).toEqual({
      label: 'Disponibilidad por confirmar',
      tone: 'unknown',
    })
    expect(stockInfo({ quantity: 0 })).toEqual({ label: 'Agotado', tone: 'out' })
    expect(stockInfo({ quantity: 3 })).toEqual({ label: 'Quedan 3', tone: 'low' })
    expect(stockInfo({ quantity: 4 })).toEqual({ label: 'Disponible', tone: 'ok' })
  })
})
