import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  GripVertical,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { api } from '../../lib/backend'
import type { Product, ProductInput } from '../../types'
import { useToast } from '../../context/ToastContext'
import { money, normalize } from '../../lib/format'
import { PRODUCT_CSV_HEADERS, csvToProducts, productsToCsv, toCsv } from '../../lib/csv'
import type { CsvProductRow } from '../../lib/csv'
import { Modal } from '../../components/ui/Modal'
import { SmartImage } from '../../components/ui/SmartImage'

interface ProductsProps {
  products: Product[]
  categories: string[]
  loading: boolean
  onNew: () => void
  onEdit: (product: Product) => void
  onRefresh: () => Promise<void>
  onGoMedia: () => void
}

function toInput(product: Product): ProductInput {
  return {
    name: product.name,
    slug: product.slug,
    price: product.price,
    compare_at_price: product.compare_at_price,
    quantity: product.quantity,
    category: product.category,
    description: product.description,
    images: product.images,
    videos: product.videos,
    link: product.link,
    catalog_link: product.catalog_link,
    active: product.active,
    featured: product.featured,
    brand: product.brand,
    sku: product.sku,
  }
}

function InlineNumber({
  value,
  onCommit,
  label,
  step = 1,
  prefix,
}: {
  value: number | null
  onCommit: (next: number | null) => void
  label: string
  step?: number
  prefix?: string
}) {
  const [draft, setDraft] = useState(value === null ? '' : String(value))
  useEffect(() => {
    setDraft(value === null ? '' : String(value))
  }, [value])

  return (
    <span className="adm-inline">
      {prefix && <span aria-hidden="true">{prefix}</span>}
      <input
        className="adm-inline-input"
        type="number"
        min={0}
        step={step}
        value={draft}
        aria-label={label}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          const next = draft.trim() === '' ? null : Number(draft)
          if (next !== value && (next === null || Number.isFinite(next))) onCommit(next)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') (event.target as HTMLInputElement).blur()
        }}
      />
    </span>
  )
}

export function Products({
  products,
  categories,
  loading,
  onNew,
  onEdit,
  onRefresh,
  onGoMedia,
}: ProductsProps) {
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [deleting, setDeleting] = useState<Product | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [importRows, setImportRows] = useState<CsvProductRow[] | null>(null)
  const [importBusy, setImportBusy] = useState(false)
  const [importProgress, setImportProgress] = useState({ done: 0, total: 0 })
  const fileRef = useRef<HTMLInputElement>(null)

  const filtered = products.filter((product) => {
    if (!search.trim()) return true
    const term = normalize(search)
    return (
      normalize(product.name).includes(term) ||
      normalize(product.category).includes(term) ||
      normalize(product.sku ?? '').includes(term) ||
      normalize(product.brand ?? '').includes(term)
    )
  })

  async function commit(product: Product, patch: Partial<ProductInput>, message?: string) {
    setBusy(product.id)
    try {
      await api.saveProduct({ ...toInput(product), ...patch }, product.id)
      await onRefresh()
      if (message) toast(message)
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo guardar.', 'error')
    } finally {
      setBusy(null)
    }
  }

  async function duplicate(product: Product) {
    setBusy(product.id)
    try {
      await api.duplicateProduct(product.id)
      await onRefresh()
      toast('Producto duplicado como borrador oculto.')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo duplicar.', 'error')
    } finally {
      setBusy(null)
    }
  }

  async function remove() {
    if (!deleting) return
    setBusy(deleting.id)
    try {
      await api.deleteProduct(deleting.id)
      setDeleting(null)
      await onRefresh()
      toast('Producto borrado.')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo borrar.', 'error')
    } finally {
      setBusy(null)
    }
  }

  async function reorder(next: Product[]) {
    try {
      await api.reorderProducts(next.map((product) => product.id))
      await onRefresh()
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo guardar el orden.', 'error')
    }
  }

  function move(id: string, direction: -1 | 1) {
    const index = products.findIndex((product) => product.id === id)
    const target = index + direction
    if (index < 0 || target < 0 || target >= products.length) return
    const next = [...products]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    void reorder(next)
  }

  function drop(targetId: string) {
    if (!dragId || dragId === targetId) return
    const from = products.findIndex((product) => product.id === dragId)
    const to = products.findIndex((product) => product.id === targetId)
    if (from < 0 || to < 0) return
    const next = [...products]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    setDragId(null)
    void reorder(next)
  }

  function exportCsv() {
    const csv = productsToCsv(products)
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `co-ercio-productos-${new Date().toISOString().slice(0, 10)}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    toast('Catálogo exportado a CSV.')
  }

  function downloadTemplate() {
    const csv = toCsv([
      PRODUCT_CSV_HEADERS as unknown as unknown[],
      [
        'Ejemplo de producto',
        'ejemplo-de-producto',
        '99900',
        '129900',
        '10',
        'Hogar',
        'Descripción del producto.',
        'Marca',
        'SKU-001',
        'https://ejemplo.com/foto1.jpg|https://ejemplo.com/foto2.jpg',
        '',
        'si',
        'no',
      ],
    ])
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'plantilla-productos-co-ercio.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  async function pickFile(file: File | undefined) {
    if (!file) return
    if (!/\.csv$/i.test(file.name)) {
      toast('Selecciona un archivo .csv', 'error')
      return
    }
    const text = await file.text()
    const rows = csvToProducts(text)
    if (!rows.length) {
      toast('El archivo no tiene filas de productos.', 'error')
      return
    }
    setImportRows(rows)
  }

  async function runImport() {
    if (!importRows) return
    const valid = importRows.filter((row) => !row.error)
    if (!valid.length) {
      toast('Ninguna fila es válida. Revisa que la columna nombre esté completa.', 'error')
      return
    }
    setImportBusy(true)
    setImportProgress({ done: 0, total: valid.length })
    let ok = 0
    for (const [index, row] of valid.entries()) {
      try {
        const slug = row.input.slug || (await api.makeSlug(row.input.name))
        await api.saveProduct({ ...row.input, slug })
        ok += 1
      } catch {
        // seguimos con la siguiente fila; el resumen informa cuántas entraron
      }
      setImportProgress({ done: index + 1, total: valid.length })
    }
    setImportBusy(false)
    setImportRows(null)
    await onRefresh()
    toast(
      ok === valid.length
        ? `${ok} productos importados.`
        : `${ok} de ${valid.length} productos importados. Revisa los que fallaron.`,
      ok === valid.length ? 'success' : 'error',
    )
  }

  return (
    <div className="adm-stack">
      <div className="adm-toolbar">
        <div className="search-field" style={{ maxWidth: 320, flex: 1 }}>
          <Search aria-hidden="true" />
          <input
            className="input"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre, SKU, marca…"
            aria-label="Buscar productos en el panel"
          />
        </div>
        <div className="adm-toolbar-actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={exportCsv}>
            <Download aria-hidden="true" />
            Exportar
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => fileRef.current?.click()}
          >
            <Upload aria-hidden="true" />
            Importar CSV
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={downloadTemplate}>
            <FileSpreadsheet aria-hidden="true" />
            Plantilla
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onNew}>
            <Plus aria-hidden="true" />
            Nuevo producto
          </button>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        onChange={(event) => {
          void pickFile(event.target.files?.[0])
          event.target.value = ''
        }}
        aria-label="Importar productos desde CSV"
      />

      <div className="adm-card adm-card-flush">
        <div className="adm-card-head" style={{ padding: '18px 20px 0' }}>
          <div>
            <h2>
              {filtered.length} {filtered.length === 1 ? 'producto' : 'productos'}
              {search ? ' encontrados' : ' en el catálogo'}
            </h2>
            <p>Arrastra las filas para ordenar. Los cambios de precio y stock se guardan al salir del campo.</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onGoMedia}>
            Biblioteca de medios
          </button>
        </div>

        {loading && !products.length ? (
          <div style={{ padding: 20, display: 'grid', gap: 10 }}>
            {Array.from({ length: 5 }).map((_, index) => (
              <div className="skeleton" key={index} style={{ height: 62, borderRadius: 12 }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="adm-empty" style={{ padding: 48 }}>
            <Package size={30} aria-hidden="true" />
            <h3>No hay productos que coincidan</h3>
            <p>Prueba otra búsqueda o crea el primer producto del catálogo.</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onNew}>
              <Plus aria-hidden="true" />
              Crear producto
            </button>
          </div>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th scope="col" aria-label="Orden" />
                  <th scope="col">Producto</th>
                  <th scope="col">Precio</th>
                  <th scope="col">Stock</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Vistas</th>
                  <th scope="col" style={{ textAlign: 'right' }}>
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => (
                  <tr
                    key={product.id}
                    draggable
                    onDragStart={() => setDragId(product.id)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => drop(product.id)}
                    onDragEnd={() => setDragId(null)}
                    className={busy === product.id ? 'is-busy' : ''}
                  >
                    <td>
                      <span className="adm-drag" title="Arrastrar para ordenar">
                        <GripVertical aria-hidden="true" />
                      </span>
                    </td>
                    <td>
                      <div className="adm-product-cell">
                        <div className="adm-thumb">
                          {product.images[0] ? (
                            <SmartImage
                              src={product.images[0]}
                              alt=""
                              sizes="48px"
                            />
                          ) : (
                            <Package size={18} aria-hidden="true" />
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <button
                            type="button"
                            className="adm-product-name"
                            onClick={() => onEdit(product)}
                          >
                            {product.name}
                          </button>
                          <span className="adm-product-meta">
                            {product.category}
                            {product.sku ? ` · ${product.sku}` : ''}
                            {product.featured ? ' · destacado' : ''}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <InlineNumber
                        value={product.price}
                        step={1000}
                        label={`Precio de ${product.name}`}
                        onCommit={(next) => commit(product, { price: next })}
                      />
                    </td>
                    <td>
                      <InlineNumber
                        value={product.quantity}
                        label={`Cantidad de ${product.name}`}
                        onCommit={(next) => commit(product, { quantity: next })}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`adm-toggle ${product.active ? 'is-on' : ''}`}
                        onClick={() =>
                          commit(
                            product,
                            { active: !product.active },
                            product.active ? 'Producto oculto del catálogo.' : 'Producto publicado.',
                          )
                        }
                        aria-pressed={product.active}
                        aria-label={product.active ? 'Ocultar producto' : 'Publicar producto'}
                      >
                        {product.active ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
                        {product.active ? 'Visible' : 'Oculto'}
                      </button>
                    </td>
                    <td>
                      <span className="adm-views">{product.views}</span>
                    </td>
                    <td>
                      <div className="adm-row-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => move(product.id, -1)}
                          aria-label={`Subir ${product.name}`}
                          disabled={products[0]?.id === product.id}
                        >
                          <ChevronUp aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => move(product.id, 1)}
                          aria-label={`Bajar ${product.name}`}
                          disabled={products[products.length - 1]?.id === product.id}
                        >
                          <ChevronDown aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => onEdit(product)}
                          aria-label={`Editar ${product.name}`}
                        >
                          <Pencil aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => duplicate(product)}
                          aria-label={`Duplicar ${product.name}`}
                        >
                          <Copy aria-hidden="true" />
                        </button>
                        <a
                          className="icon-btn"
                          href={`/producto/${product.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Ver ${product.name} en el sitio`}
                        >
                          <ExternalLink aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          className="icon-btn adm-danger"
                          onClick={() => setDeleting(product)}
                          aria-label={`Borrar ${product.name}`}
                        >
                          <Trash2 aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="field-hint">
        {categories.length} categorías en uso: {categories.join(' · ')}.
      </p>

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Borrar producto"
        description="Esta acción no se puede deshacer."
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleting(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={remove}
              disabled={busy === deleting?.id}
            >
              <Trash2 aria-hidden="true" />
              {busy === deleting?.id ? 'Borrando…' : 'Sí, borrar'}
            </button>
          </>
        }
      >
        <p>
          ¿Seguro que quieres borrar <strong>{deleting?.name}</strong>? También se quitará de los
          favoritos de los clientes y de las consultas relacionadas.
        </p>
        {deleting?.images.length ? (
          <p className="field-hint" style={{ marginTop: 10 }}>
            Las fotos seguirán en la biblioteca de medios; puedes borrarlas después desde allí.
          </p>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(importRows)}
        onClose={() => (importBusy ? undefined : setImportRows(null))}
        title="Importar productos"
        description="Revisa el resumen antes de confirmar."
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setImportRows(null)}
              disabled={importBusy}
            >
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={runImport} disabled={importBusy}>
              {importBusy
                ? `Importando ${importProgress.done}/${importProgress.total}…`
                : `Importar ${importRows?.filter((row) => !row.error).length ?? 0} productos`}
            </button>
          </>
        }
      >
        {importRows && (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="adm-import-summary">
              <div>
                <strong>{importRows.filter((row) => !row.error).length}</strong>
                <span>listos para importar</span>
              </div>
              <div>
                <strong>{importRows.filter((row) => row.error).length}</strong>
                <span>con errores</span>
              </div>
            </div>
            {importBusy && (
              <div className="adm-progress" role="progressbar" aria-valuemin={0} aria-valuemax={importProgress.total} aria-valuenow={importProgress.done}>
                <span style={{ width: `${(importProgress.done / Math.max(1, importProgress.total)) * 100}%` }} />
              </div>
            )}
            <ul className="adm-import-list">
              {importRows.slice(0, 12).map((row, index) => (
                <li key={index} className={row.error ? 'is-error' : ''}>
                  <span>{row.input.name || '(sin nombre)'}</span>
                  {row.error ? (
                    <span className="field-error">
                      <AlertTriangle size={12} aria-hidden="true" /> {row.error}
                    </span>
                  ) : (
                    <span className="field-hint">{money(row.input.price)}</span>
                  )}
                </li>
              ))}
            </ul>
            {importRows.length > 12 && (
              <p className="field-hint">Y {importRows.length - 12} filas más.</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
