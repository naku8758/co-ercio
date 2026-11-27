import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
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

test('el panel demo valida el PIN y crea un producto desde el modal', async ({ page }) => {
  await page.goto('/admin')

  await expect(page.getByRole('heading', { level: 1, name: 'Panel de administración' })).toBeVisible()
  await expect(page.getByText(/Acceso restringido/)).toBeVisible()
  await page.getByRole('button', { name: 'Continuar con Google' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Confirma tu PIN' })).toBeVisible()
  await page.getByLabel('PIN de administrador').fill('111111')
  await page.getByRole('button', { name: 'Desbloquear panel' }).click()
  await expect(page.getByText(/PIN incorrecto/)).toBeVisible()

  await page.getByLabel('PIN de administrador').fill('246810')
  await page.getByRole('button', { name: 'Desbloquear panel' }).click()

  const nav = page.getByRole('navigation', { name: 'Secciones del panel' })
  await expect(nav).toBeVisible()
  await nav.getByRole('button', { name: 'Productos' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Productos' })).toBeVisible()

  await page.getByRole('button', { name: 'Nuevo producto' }).click()
  const modal = page.getByRole('dialog', { name: 'Nuevo producto' })
  await expect(modal).toBeVisible()
  await modal.getByLabel(/Nombre del producto/).fill('Producto de prueba e2e')
  await modal.getByLabel(/Categoría/).fill('Hogar')
  await modal.getByLabel('Precio (COP)').fill('199900')
  await modal.getByLabel('Cantidad disponible').fill('7')
  await modal.getByRole('button', { name: 'Crear producto' }).click()

  await expect(modal).toBeHidden()
  await expect(page.getByRole('button', { name: 'Producto de prueba e2e', exact: true })).toBeVisible()
})
