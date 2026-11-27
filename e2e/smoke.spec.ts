import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  // Se limpia una sola vez por prueba: así la sesión demo sobrevive a las navigationes.
  await page.addInitScript(() => {
    try {
      if (!sessionStorage.getItem('co-ercio-e2e-listo')) {
        localStorage.clear()
        sessionStorage.setItem('co-ercio-e2e-listo', '1')
      }
    } catch {
      // almacenamiento no disponible: la demo sigue en memoria
    }
  })
})

test('la portada muestra el hero y la banda de categorías', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1, name: /Todo lo que buscas/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Explora por categoría' })).toBeVisible()
  await expect(page.locator('.cat-grid').getByRole('link')).not.toHaveCount(0)
  await expect(page.getByRole('link', { name: /Ver todo/ }).first()).toBeVisible()
})

test('el catálogo busca, filtra y ordena', async ({ page }) => {
  await page.goto('/catalogo')
  await expect(page.getByRole('heading', { level: 1, name: 'Catálogo completo' })).toBeVisible()

  await page.getByLabel('Buscar en el catálogo').fill('audifonos')
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()
  await expect(page).toHaveURL(/q=audifonos/)
  await expect(page.getByRole('link', { name: 'Audífonos Bluetooth Nova', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Quitar búsqueda' }).click()
  await page.getByRole('group', { name: 'Categorías' }).getByRole('button', { name: 'Hogar', exact: true }).click()
  await expect(page).toHaveURL(/cat=Hogar/)
  await expect(page.getByRole('heading', { level: 1, name: 'Hogar' })).toBeVisible()
  await expect(page.getByText(/productos en Hogar/)).toBeVisible()

  await page.getByLabel('Ordenar productos').selectOption('price_asc')
  await expect(page).toHaveURL(/sort=price_asc/)

  await page.getByLabel('Precio mínimo').fill('100000')
  await page.getByLabel('Precio máximo').fill('300000')
  await page.getByRole('button', { name: 'Aplicar precio' }).click()
  await expect(page).toHaveURL(/min=100000/)

  await page.getByLabel('Solo disponibles').check()
  await expect(page).toHaveURL(/disp=1/)
})

test('la ficha de producto abre WhatsApp con el indicativo 57', async ({ page }) => {
  await page.goto('/producto/audifonos-bluetooth-nova')

  await expect(page.getByRole('heading', { level: 1, name: 'Audífonos Bluetooth Nova' })).toBeVisible()
  const whatsapp = page.getByRole('link', { name: /Pedir por WhatsApp/ })
  await expect(whatsapp).toHaveAttribute('href', /^https:\/\/wa\.me\/57\d+/)

  const href = await whatsapp.getAttribute('href')
  expect(href).not.toBeNull()
  const message = new URL(href as string).searchParams.get('text') ?? ''
  expect(decodeURIComponent(message)).toContain('/producto/audifonos-bluetooth-nova')
})

test('los favoritos requieren inicio de sesión y luego guardan productos', async ({ page }) => {
  await page.goto('/favoritos')

  await expect(page.getByRole('heading', { name: 'Inicia sesión para guardar favoritos' })).toBeVisible()
  await page.getByRole('button', { name: 'Continuar con Google' }).click()
  await expect(page.getByText('Todavía no tienes favoritos')).toBeVisible()

  await page.goto('/producto/audifonos-bluetooth-nova')
  await page.getByRole('button', { name: 'Guardar en favoritos' }).click()
  await expect(page.getByRole('button', { name: 'Quitar de favoritos' })).toBeVisible()

  await page.goto('/favoritos')
  await expect(page.getByRole('link', { name: 'Audífonos Bluetooth Nova', exact: true })).toBeVisible()
})
