import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Image as ImageIcon,
  Link2,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  Video,
} from 'lucide-react'
import { api } from '../../lib/backend'
import type { Product, ProductInput } from '../../types'
import { useToast } from '../../context/ToastContext'
import { money, slugify } from '../../lib/format'
import { Modal } from '../../components/ui/Modal'
import { SmartImage } from '../../components/ui/SmartImage'

interface ProductFormProps {
  open: boolean
  product: Product | null
  categories: string[]
  onClose: () => void
  onSaved: () => Promise<void> | void
}

interface Draft {
  name: string
  slug: string
  price: string
  compare: string
  quantity: string
  category: string
  description: string
  images: string[]
  videos: string[]
  link: string
  catalog_link: string
  active: boolean
  featured: boolean
  brand: string
  sku: string
}

const EMPTY: Draft = {
  name: '',
  slug: '',
  price: '',
  compare: '',
  quantity: '',
  category: '',
  description: '',
  images: [],
  videos: [],
  link: '',
  catalog_link: '',
  active: true,
  featured: false,
  brand: '',
  sku: '',
}

function toDraft(product: Product | null): Draft {
  if (!product) return { ...EMPTY }
  return {
    name: product.name,
    slug: product.slug,
    price: product.price === null ? '' : String(product.price),
    compare: product.compare_at_price === null ? '' : String(product.compare_at_price),
    quantity: product.quantity === null ? '' : String(product.quantity),
    category: product.category,
    description: product.description,
    images: [...product.images],
    videos: [...product.videos],
    link: product.link ?? '',
    catalog_link: product.catalog_link ?? '',
    active: product.active,
    featured: product.featured,
    brand: product.brand ?? '',
    sku: product.sku ?? '',
  }
}

function numberOrNull(value: string): number | null {
  const clean = value.replace(/[^\d.-]/g, '')
  if (clean.trim() === '') return null
  const parsed = Number(clean)
  return Number.isFinite(parsed) ? Math.max(0, parsed) : null
}

export function ProductForm({ open, product, categories, onClose, onSaved }: ProductFormProps) {
  const { toast } = useToast()
  const formId = useId()
  const imageInput = useRef<HTMLInputElement>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState<Draft>(() => toDraft(product))
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [urlDraft, setUrlDraft] = useState('')
  const [videoUrlDraft, setVideoUrlDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<{ kind: 'image' | 'video'; done: number; total: number } | null>(
    null,
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  useEffect(() => {
    if (!open) return
    setDraft(toDraft(product))
    setSlugTouched(Boolean(product))
    setUrlDraft('')
    setVideoUrlDraft('')
    setErrors({})
    setSaving(false)
    setUploading(null)
    setDragIndex(null)
  }, [open, product])

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      if (!current[key as string]) return current
      const next = { ...current }
      delete next[key as string]
      return next
    })
  }

  function changeName(value: string) {
    setDraft((current) => ({
      ...current,
      name: value,
      slug: slugTouched ? current.slug : slugify(value),
    }))
    setErrors((current) => {
      if (!current.name) return current
      const next = { ...current }
      delete next.name
      return next
    })
  }

  async function uploadFiles(files: FileList | File[], kind: 'image' | 'video') {
    const list = Array.from(files).filter((file) =>
      kind === 'image' ? file.type.startsWith('image/') : file.type.startsWith('video/'),
    )
    if (!list.length) {
      toast(kind === 'image' ? 'Selecciona archivos de imagen.' : 'Selecciona archivos de video.', 'error')
      return
    }
    setUploading({ kind, done: 0, total: list.length })
    let ok = 0
    for (const [index, file] of list.entries()) {
      try {
        const item = await api.uploadMedia(file)
        setDraft((current) =>
          kind === 'image'
            ? { ...current, images: [...current.images, item.url] }
            : { ...current, videos: [...current.videos, item.url] },
        )
        ok += 1
      } catch (error) {
        toast(
          `${file.name}: ${error instanceof Error ? error.message : 'no se pudo subir'}`,
          'error',
        )
      }
      setUploading({ kind, done: index + 1, total: list.length })
    }
    setUploading(null)
    if (ok) toast(`${ok} ${ok === 1 ? 'archivo agregado' : 'archivos agregados'}.`)
  }

  function addUrl(kind: 'image' | 'video') {
    const raw = kind === 'image' ? urlDraft : videoUrlDraft
    const url = raw.trim()
    if (!url) return
    if (!/^https?:\/\//i.test(url)) {
      toast('La URL debe empezar por https://', 'error')
      return
    }
    setDraft((current) =>
      kind === 'image'
        ? { ...current, images: [...current.images, url] }
        : { ...current, videos: [...current.videos, url] },
    )
    if (kind === 'image') setUrlDraft('')
    else setVideoUrlDraft('')
  }

  function removeAt(kind: 'image' | 'video', index: number) {
    setDraft((current) => ({
      ...current,
      [kind === 'image' ? 'images' : 'videos']: (kind === 'image' ? current.images : current.videos).filter(
        (_, position) => position !== index,
      ),
    }))
  }

  function moveImage(from: number, to: number) {
    if (to < 0 || to >= draft.images.length || from === to) return
    setDraft((current) => {
      const next = [...current.images]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      return { ...current, images: next }
    })
  }

  function makePrimary(index: number) {
    if (index === 0) return
    setDraft((current) => {
      const next = [...current.images]
      const [moved] = next.splice(index, 1)
      next.unshift(moved)
      return { ...current, images: next }
    })
    toast('Imagen principal actualizada.', 'info')
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!draft.name.trim()) nextErrors.name = 'Escribe el nombre del producto.'
    if (!draft.category.trim()) nextErrors.category = 'Escribe o elige una categoría.'
    if (draft.price.trim() && numberOrNull(draft.price) === null)
      nextErrors.price = 'El precio debe ser un número.'
    if (draft.quantity.trim() && numberOrNull(draft.quantity) === null)
      nextErrors.quantity = 'La cantidad debe ser un número.'
    if (draft.link.trim() && !/^https?:\/\//i.test(draft.link.trim()))
      nextErrors.link = 'El enlace debe empezar por https://'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      toast('Revisa los campos marcados.', 'error')
      return
    }

    setSaving(true)
    try {
      const slug = draft.slug.trim() || (await api.makeSlug(draft.name))
      const input: ProductInput = {
        name: draft.name.trim(),
        slug: product && slug === product.slug ? product.slug : slug,
        price: numberOrNull(draft.price),
        compare_at_price: numberOrNull(draft.compare),
        quantity: numberOrNull(draft.quantity),
        category: draft.category.trim(),
        description: draft.description.trim(),
        images: draft.images,
        videos: draft.videos,
        link: draft.link.trim() || null,
        catalog_link: draft.catalog_link.trim() || null,
        active: draft.active,
        featured: draft.featured,
        brand: draft.brand.trim() || null,
        sku: draft.sku.trim() || null,
      }
      await api.saveProduct(input, product?.id)
      toast(product ? 'Producto actualizado.' : 'Producto creado y guardado.')
      await onSaved()
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo guardar el producto.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const busy = saving || Boolean(uploading)

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!busy) onClose()
      }}
      title={product ? 'Editar producto' : 'Nuevo producto'}
      description={
        product
          ? 'Los cambios se publican en el catálogo al guardar.'
          : 'Completa los datos básicos; puedes ajustar fotos y orden después.'
      }
      large
      className="adm-product-modal"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={busy}>
            <Save aria-hidden="true" />
            {saving ? 'Guardando…' : product ? 'Guardar cambios' : 'Crear producto'}
          </button>
        </>
      }
    >
      <form id={formId} className="adm-product-form" onSubmit={submit} noValidate>
        <section className="adm-form-section">
          <div className="adm-form-section-head">
            <h3>Información básica</h3>
            <p>Lo que el cliente ve primero en el catálogo y en la ficha.</p>
          </div>
          <div className="adm-form-grid">
            <div className={`field field-full ${errors.name ? 'has-error' : ''}`}>
              <label htmlFor="prod-name">Nombre del producto *</label>
              <input
                id="prod-name"
                className="input"
                value={draft.name}
                onChange={(event) => changeName(event.target.value)}
                placeholder="Ej.: Audífonos inalámbricos con estuche"
                autoFocus
                required
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="field">
              <label htmlFor="prod-slug">Dirección web (slug)</label>
              <input
                id="prod-slug"
                className="input"
                value={draft.slug}
                onChange={(event) => {
                  setSlugTouched(true)
                  set('slug', slugify(event.target.value))
                }}
                placeholder="audifonos-inalambricos"
              />
              <span className="field-hint">/producto/{draft.slug || 'se-genera-al-guardar'}</span>
            </div>

            <div className={`field ${errors.category ? 'has-error' : ''}`}>
              <label htmlFor="prod-category">Categoría *</label>
              <input
                id="prod-category"
                className="input"
                list="prod-categories"
                value={draft.category}
                onChange={(event) => set('category', event.target.value)}
                placeholder="Tecnología, Hogar, Moda…"
                required
              />
              <datalist id="prod-categories">
                {categories.map((category) => (
                  <option value={category} key={category} />
                ))}
              </datalist>
              {errors.category && <span className="field-error">{errors.category}</span>}
            </div>

            <div className="field">
              <label htmlFor="prod-brand">Marca</label>
              <input
                id="prod-brand"
                className="input"
                value={draft.brand}
                onChange={(event) => set('brand', event.target.value)}
                placeholder="Opcional"
              />
            </div>

            <div className="field">
              <label htmlFor="prod-sku">Código / SKU</label>
              <input
                id="prod-sku"
                className="input"
                value={draft.sku}
                onChange={(event) => set('sku', event.target.value)}
                placeholder="Opcional"
              />
            </div>

            <div className={`field field-full ${errors.price ? 'has-error' : ''}`}>
              <label htmlFor="prod-description">Descripción</label>
              <textarea
                id="prod-description"
                className="textarea"
                rows={4}
                value={draft.description}
                onChange={(event) => set('description', event.target.value)}
                placeholder="Materiales, medidas, colores disponibles, garantía…"
                maxLength={4000}
              />
              <span className="field-hint">{draft.description.length}/4000 caracteres.</span>
            </div>
          </div>
        </section>

        <section className="adm-form-section">
          <div className="adm-form-section-head">
            <h3>Precio e inventario</h3>
            <p>Todo en pesos colombianos. Deja la cantidad vacía si confirmas disponibilidad por WhatsApp.</p>
          </div>
          <div className="adm-form-grid adm-form-grid-3">
            <div className={`field ${errors.price ? 'has-error' : ''}`}>
              <label htmlFor="prod-price">Precio (COP)</label>
              <input
                id="prod-price"
                className="input"
                inputMode="numeric"
                value={draft.price}
                onChange={(event) => set('price', event.target.value)}
                placeholder="99900"
              />
              {draft.price && !errors.price && (
                <span className="field-hint">{money(numberOrNull(draft.price))}</span>
              )}
              {errors.price && <span className="field-error">{errors.price}</span>}
            </div>

            <div className="field">
              <label htmlFor="prod-compare">Precio anterior</label>
              <input
                id="prod-compare"
                className="input"
                inputMode="numeric"
                value={draft.compare}
                onChange={(event) => set('compare', event.target.value)}
                placeholder="Opcional"
              />
              <span className="field-hint">Se muestra tachado si es mayor.</span>
            </div>

            <div className={`field ${errors.quantity ? 'has-error' : ''}`}>
              <label htmlFor="prod-quantity">Cantidad disponible</label>
              <input
                id="prod-quantity"
                className="input"
                inputMode="numeric"
                value={draft.quantity}
                onChange={(event) => set('quantity', event.target.value)}
                placeholder="Ej.: 12"
              />
              {errors.quantity ? (
                <span className="field-error">{errors.quantity}</span>
              ) : (
                <span className="field-hint">Vacío = disponibilidad por confirmar.</span>
              )}
            </div>
          </div>
        </section>

        <section className="adm-form-section">
          <div className="adm-form-section-head">
            <h3>Fotos del producto</h3>
            <p>La primera foto es la principal. Arrastra o usa las flechas para reordenar.</p>
          </div>

          <div className="adm-upload-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => imageInput.current?.click()}
              disabled={Boolean(uploading)}
            >
              <Upload aria-hidden="true" />
              Subir fotos
            </button>
            <span className="field-hint">JPG, PNG, WebP o AVIF hasta 8 MB. Se comprimen a WebP.</span>
            <input
              ref={imageInput}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(event) => {
                if (event.target.files) void uploadFiles(event.target.files, 'image')
                event.target.value = ''
              }}
            />
          </div>

          <div className="adm-url-row">
            <div className="search-field" style={{ flex: 1 }}>
              <Link2 aria-hidden="true" />
              <input
                className="input"
                value={urlDraft}
                onChange={(event) => setUrlDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    addUrl('image')
                  }
                }}
                placeholder="Pega una URL de imagen (https://…)"
                aria-label="URL de imagen"
              />
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => addUrl('image')}>
              <Plus aria-hidden="true" />
              Agregar
            </button>
          </div>

          {uploading?.kind === 'image' && (
            <div className="adm-upload-progress">
              <div
                className="adm-progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={uploading.total}
                aria-valuenow={uploading.done}
              >
                <span style={{ width: `${(uploading.done / Math.max(1, uploading.total)) * 100}%` }} />
              </div>
              <span>
                Subiendo {uploading.done} de {uploading.total}…
              </span>
            </div>
          )}

          {draft.images.length === 0 ? (
            <div className="adm-inline-empty">
              <ImageIcon aria-hidden="true" />
              <span>Sin fotos todavía. Un producto con foto convierte mucho mejor.</span>
            </div>
          ) : (
            <ul className="adm-image-grid">
              {draft.images.map((url, index) => (
                <li
                  key={`${url}-${index}`}
                  className={`adm-image-card ${index === 0 ? 'is-primary' : ''} ${
                    dragIndex === index ? 'is-dragging' : ''
                  }`}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null) moveImage(dragIndex, index)
                    setDragIndex(null)
                  }}
                  onDragEnd={() => setDragIndex(null)}
                >
                  <div className="adm-image-preview">
                    <SmartImage src={url} alt="" sizes="160px" />
                    {index === 0 && <span className="badge badge-accent">Principal</span>}
                  </div>
                  <div className="adm-image-actions">
                    <span className="adm-drag" title="Arrastrar para reordenar">
                      <GripVertical aria-hidden="true" />
                    </span>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => makePrimary(index)}
                      aria-label="Usar como imagen principal"
                      title="Usar como principal"
                      disabled={index === 0}
                    >
                      <Star aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => moveImage(index, index - 1)}
                      aria-label="Mover foto a la izquierda"
                      disabled={index === 0}
                    >
                      <ChevronLeft aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => moveImage(index, index + 1)}
                      aria-label="Mover foto a la derecha"
                      disabled={index === draft.images.length - 1}
                    >
                      <ChevronRight aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn adm-danger"
                      onClick={() => removeAt('image', index)}
                      aria-label="Quitar foto"
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="adm-form-section">
          <div className="adm-form-section-head">
            <h3>Video</h3>
            <p>Opcional. Un video corto del producto ayuda a decidir la compra.</p>
          </div>

          <div className="adm-upload-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => videoInput.current?.click()}
              disabled={Boolean(uploading)}
            >
              <Video aria-hidden="true" />
              Subir video
            </button>
            <span className="field-hint">MP4 o WebM hasta 25 MB.</span>
            <input
              ref={videoInput}
              type="file"
              accept="video/mp4,video/webm"
              multiple
              className="sr-only"
              onChange={(event) => {
                if (event.target.files) void uploadFiles(event.target.files, 'video')
                event.target.value = ''
              }}
            />
          </div>

          <div className="adm-url-row">
            <div className="search-field" style={{ flex: 1 }}>
              <Link2 aria-hidden="true" />
              <input
                className="input"
                value={videoUrlDraft}
                onChange={(event) => setVideoUrlDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    addUrl('video')
                  }
                }}
                placeholder="Pega una URL de video (https://…)"
                aria-label="URL de video"
              />
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => addUrl('video')}>
              <Plus aria-hidden="true" />
              Agregar
            </button>
          </div>

          {uploading?.kind === 'video' && (
            <div className="adm-upload-progress">
              <div
                className="adm-progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={uploading.total}
                aria-valuenow={uploading.done}
              >
                <span style={{ width: `${(uploading.done / Math.max(1, uploading.total)) * 100}%` }} />
              </div>
              <span>
                Subiendo {uploading.done} de {uploading.total}…
              </span>
            </div>
          )}

          {draft.videos.length > 0 && (
            <ul className="adm-video-list">
              {draft.videos.map((url, index) => (
                <li key={`${url}-${index}`}>
                  <Video aria-hidden="true" />
                  <a href={url} target="_blank" rel="noopener noreferrer">
                    {url.split('/').pop() || url}
                  </a>
                  <button
                    type="button"
                    className="icon-btn adm-danger"
                    onClick={() => removeAt('video', index)}
                    aria-label="Quitar video"
                  >
                    <Trash2 aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="adm-form-section">
          <div className="adm-form-section-head">
            <h3>Enlaces y publicación</h3>
            <p>Si vendes en otra plataforma, agrega el enlace. El catálogo siempre muestra el botón de WhatsApp.</p>
          </div>
          <div className="adm-form-grid">
            <div className={`field ${errors.link ? 'has-error' : ''}`}>
              <label htmlFor="prod-link">Enlace de compra</label>
              <input
                id="prod-link"
                className="input"
                type="url"
                value={draft.link}
                onChange={(event) => set('link', event.target.value)}
                placeholder="https://tienda.com/producto"
              />
              {errors.link && <span className="field-error">{errors.link}</span>}
            </div>

            <div className="field">
              <label htmlFor="prod-catalog">Catálogo o ficha PDF</label>
              <input
                id="prod-catalog"
                className="input"
                type="url"
                value={draft.catalog_link}
                onChange={(event) => set('catalog_link', event.target.value)}
                placeholder="https://…/ficha.pdf"
              />
            </div>

            <div className="field field-full">
              <div className="adm-switch-row">
                <label className="adm-switch">
                  <input
                    type="checkbox"
                    checked={draft.active}
                    onChange={(event) => set('active', event.target.checked)}
                  />
                  <span className="adm-switch-track" aria-hidden="true" />
                  <span>
                    <strong>Publicado en el catálogo</strong>
                    <small>Si lo desactivas queda como borrador y no se muestra al público.</small>
                  </span>
                </label>
                <label className="adm-switch">
                  <input
                    type="checkbox"
                    checked={draft.featured}
                    onChange={(event) => set('featured', event.target.checked)}
                  />
                  <span className="adm-switch-track" aria-hidden="true" />
                  <span>
                    <strong>Producto destacado</strong>
                    <small>Aparece en la selección de la página de inicio.</small>
                  </span>
                </label>
              </div>
            </div>
          </div>
        </section>
      </form>
    </Modal>
  )
}
