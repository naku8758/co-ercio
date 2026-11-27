import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  MessageCircle,
  Package,
  PackageSearch,
  Play,
  Send,
  Share2,
  ShieldCheck,
  Truck,
  ZoomIn,
} from 'lucide-react'
import { api } from '../lib/backend'
import type { Product } from '../types'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { useSeo, productJsonLd } from '../lib/useSeo'
import { money, stockInfo, whatsappLink } from '../lib/format'
import { ProductCard } from '../components/product/ProductCard'
import { SmartImage } from '../components/ui/SmartImage'
import { Modal } from '../components/ui/Modal'
import { Reveal } from '../components/ui/Reveal'
import { BlockSkeleton } from '../components/ui/Skeletons'

interface Media {
  type: 'image' | 'video'
  src: string
}

export function ProductView() {
  const { slug = '' } = useParams()
  const { settings, favorites, toggleFavorite, user } = useStore()
  const { toast } = useToast()
  const [product, setProduct] = useState<Product | null>(null)
  const [related, setRelated] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [active, setActive] = useState(0)
  const [lightbox, setLightbox] = useState(false)
  const [inquiryOpen, setInquiryOpen] = useState(false)
  const viewed = useRef<Set<string>>(new Set())
  const touchX = useRef(0)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setProduct(null)
    setRelated([])
    setActive(0)
    api
      .getProduct(slug)
      .then(async (result) => {
        if (!alive) return
        setProduct(result)
        if (result) {
          if (!viewed.current.has(result.id)) {
            viewed.current.add(result.id)
            api.trackView(result.id).catch(() => undefined)
          }
          const items = await api.getRelated(result, 4)
          if (alive) setRelated(items)
        }
      })
      .catch((error) => {
        if (alive)
          toast(error instanceof Error ? error.message : 'No se pudo cargar el producto.', 'error')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [slug, toast])

  const media: Media[] = useMemo(() => {
    if (!product) return []
    return [
      ...product.images.map((src) => ({ type: 'image' as const, src })),
      ...product.videos.map((src) => ({ type: 'video' as const, src })),
    ]
  }, [product])

  const siteUrl = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/$/, '')
  const jsonLd = useMemo(() => (product ? productJsonLd(product, siteUrl) : null), [product, siteUrl])

  useSeo({
    title: product ? `${product.name} · Co-Ercio` : 'Producto · Co-Ercio',
    description: product?.description?.slice(0, 155),
    image: product?.images[0],
    type: 'product',
    path: product ? `/producto/${product.slug}` : '/producto',
    jsonLd,
  })

  useEffect(() => {
    if (!lightbox) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(false)
      if (event.key === 'ArrowRight' && media.length > 1)
        setActive((current) => (current + 1) % media.length)
      if (event.key === 'ArrowLeft' && media.length > 1)
        setActive((current) => (current - 1 + media.length) % media.length)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', onKey)
    }
  }, [lightbox, media.length])

  if (loading) {
    return (
      <div className="wrap" style={{ paddingBlock: 40 }}>
        <div className="product-view">
          <BlockSkeleton height={520} />
          <div style={{ display: 'grid', gap: 14 }}>
            <BlockSkeleton height={20} />
            <BlockSkeleton height={60} />
            <BlockSkeleton height={90} />
            <BlockSkeleton height={54} />
          </div>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="wrap" style={{ paddingBlock: 60 }}>
        <div className="empty-state">
          <span className="empty-icon">
            <PackageSearch aria-hidden="true" />
          </span>
          <h1>Este producto ya no está disponible</h1>
          <p>
            Puede que se haya agotado o que el enlace haya cambiado. Mira el catálogo completo para
            encontrar algo similar.
          </p>
          <Link to="/catalogo" className="btn btn-primary">
            Volver al catálogo
          </Link>
        </div>
      </div>
    )
  }

  const stock = stockInfo(product)
  const isFavorite = favorites.includes(product.id)
  const discount =
    product.compare_at_price && product.price
      ? Math.round((1 - product.price / product.compare_at_price) * 100)
      : 0
  const productUrl = `${siteUrl}/producto/${product.slug}`
  const waMessage = `Hola, me interesa ${product.name}${
    product.price ? ` (${money(product.price)})` : ''
  }. Lo vi en Co-Ercio: ${productUrl}`
  const wa = whatsappLink(settings.whatsapp, waMessage)
  const current = media[active]

  function step(direction: number) {
    if (media.length < 2) return
    setActive((index) => (index + direction + media.length) % media.length)
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(productUrl)
      toast('Enlace copiado al portapapeles.', 'info')
    } catch {
      toast('No se pudo copiar el enlace. Cópialo desde la barra del navegador.', 'error')
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: product!.name, text: product!.name, url: productUrl })
        return
      } catch {
        // el usuario canceló: no hacemos nada
        return
      }
    }
    await copyLink()
  }

  return (
    <>
      <div className="wrap" style={{ paddingTop: 24 }}>
        <nav className="breadcrumb" aria-label="Ruta de navegación">
          <Link to="/">Inicio</Link>
          <ArrowRight aria-hidden="true" />
          <Link to="/catalogo">Catálogo</Link>
          <ArrowRight aria-hidden="true" />
          <Link to={`/catalogo?cat=${encodeURIComponent(product.category)}`}>{product.category}</Link>
          <ArrowRight aria-hidden="true" />
          <span aria-current="page">{product.name}</span>
        </nav>

        <div className="product-view">
          <div className="gallery">
            <motion.div
              className="gallery-main"
              layoutId={`product-image-${product.id}`}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => current?.type === 'image' && setLightbox(true)}
              role={current?.type === 'image' ? 'button' : undefined}
              tabIndex={current?.type === 'image' ? 0 : undefined}
              onKeyDown={(event) => {
                if (current?.type === 'image' && (event.key === 'Enter' || event.key === ' ')) {
                  event.preventDefault()
                  setLightbox(true)
                }
              }}
              aria-label={current?.type === 'image' ? `Ampliar imagen de ${product.name}` : undefined}
            >
              {current?.type === 'image' ? (
                <SmartImage
                  src={current.src}
                  alt={`${product.name} — imagen ${active + 1}`}
                  eager
                  sizes="(max-width: 1100px) 92vw, 55vw"
                />
              ) : current?.type === 'video' ? (
                <video controls preload="metadata" src={current.src} aria-label={`Video de ${product.name}`} />
              ) : (
                <div className="pc-placeholder" style={{ height: '100%' }}>
                  <Package aria-hidden="true" />
                </div>
              )}
              {stock.tone === 'out' && <span className="badge badge-out">Agotado</span>}
              {current?.type === 'image' && (
                <span className="gallery-zoom" aria-hidden="true">
                  <ZoomIn />
                </span>
              )}
            </motion.div>

            {media.length > 1 && (
              <div className="gallery-thumbs">
                {media.map((item, index) => (
                  <button
                    key={`${item.src}-${index}`}
                    type="button"
                    className={`gallery-thumb ${index === active ? 'is-active' : ''} ${
                      item.type === 'video' ? 'video-thumb' : ''
                    }`}
                    onClick={() => setActive(index)}
                    aria-label={`Ver ${item.type === 'video' ? 'video' : `imagen ${index + 1}`}`}
                    aria-pressed={index === active}
                  >
                    {item.type === 'video' ? (
                      <Play aria-hidden="true" />
                    ) : (
                      <SmartImage
                        src={item.src}
                        alt=""
                        sizes="120px"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="buy-panel">
            <span className="product-cat">
              {product.category}
              {product.brand ? ` · ${product.brand}` : ''}
            </span>
            <h1 className="product-title">{product.name}</h1>

            <div className="product-price-row">
              <strong className="product-price">{money(product.price)}</strong>
              {product.compare_at_price && product.compare_at_price > (product.price ?? 0) && (
                <>
                  <span className="product-compare">{money(product.compare_at_price)}</span>
                  <span className="badge discount-badge">Ahorras {discount}%</span>
                </>
              )}
            </div>

            <p className="stock" data-tone={stock.tone}>
              {stock.label}
              {stock.tone === 'low' && ' · pide pronto'}
            </p>

            <p className="product-short">{product.description}</p>

            <div className="buy-actions">
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-lg"
              >
                <MessageCircle aria-hidden="true" />
                {stock.tone === 'out' ? 'Preguntar disponibilidad' : 'Pedir por WhatsApp'}
              </a>
              <button
                type="button"
                className={`icon-btn ${isFavorite ? 'is-on' : ''}`}
                onClick={() => toggleFavorite(product.id)}
                aria-label={
                  isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'
                }
                aria-pressed={isFavorite}
              >
                <Heart aria-hidden="true" fill={isFavorite ? 'currentColor' : 'none'} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setInquiryOpen(true)}
            >
              <Send aria-hidden="true" />
              Enviar una consulta
            </button>

            <div className="trust-list">
              <div className="trust-item">
                <BadgeCheck aria-hidden="true" />
                <div>
                  <strong>Publicado por JFG Suministros y SAS</strong>
                  <br />
                  <span>Catálogo propio, sin intermediarios.</span>
                </div>
              </div>
              <div className="trust-item">
                <MessageCircle aria-hidden="true" />
                <div>
                  <strong>Pago y entrega por coordinar</strong>
                  <br />
                  <span>Te confirmamos todo por WhatsApp antes de pagar.</span>
                </div>
              </div>
              <div className="trust-item">
                <Truck aria-hidden="true" />
                <div>
                  <strong>Disponibilidad actualizada</strong>
                  <br />
                  <span>{stock.tone === 'out' ? 'Escríbenos para revisar reposición.' : 'Stock consultado en el catálogo.'}</span>
                </div>
              </div>
              <div className="trust-item">
                <ShieldCheck aria-hidden="true" />
                <div>
                  <strong>Precio en pesos colombianos</strong>
                  <br />
                  <span>Sin conversiones ni cargos escondidos.</span>
                </div>
              </div>
            </div>

            <div className="share-row">
              <span>Compartir:</span>
              <button type="button" className="icon-btn" onClick={share} aria-label="Compartir producto">
                <Share2 aria-hidden="true" />
              </button>
              <button type="button" className="icon-btn" onClick={copyLink} aria-label="Copiar enlace">
                <Copy aria-hidden="true" />
              </button>
              <a
                className="icon-btn"
                href={`https://wa.me/?text=${encodeURIComponent(`${product.name} — ${productUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Compartir por WhatsApp"
              >
                <MessageCircle aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <section className="product-section">
          <h2>Detalles del producto</h2>
          <p className="prose">{product.description}</p>
          <dl className="specs" style={{ marginTop: 24 }}>
            <div className="spec">
              <dt>Categoría</dt>
              <dd>{product.category}</dd>
            </div>
            <div className="spec">
              <dt>Marca</dt>
              <dd>{product.brand || 'Co-Ercio'}</dd>
            </div>
            <div className="spec">
              <dt>Código</dt>
              <dd>{product.sku || product.id.slice(0, 8).toUpperCase()}</dd>
            </div>
            <div className="spec">
              <dt>Disponibilidad</dt>
              <dd>{stock.label}</dd>
            </div>
          </dl>
        </section>

        {related.length > 0 && (
          <section className="product-section">
            <div className="section-head" style={{ marginBottom: 22 }}>
              <div>
                <span className="section-kicker">También te puede interesar</span>
                <h2 className="section-title" style={{ fontSize: 'var(--fs-2xl)' }}>
                  Productos relacionados
                </h2>
              </div>
              <Link to={`/catalogo?cat=${encodeURIComponent(product.category)}`} className="section-link">
                Ver {product.category} <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="product-grid">
              {related.map((item, index) => (
                <Reveal key={item.id} delay={index * 50}>
                  <ProductCard product={item} />
                </Reveal>
              ))}
            </div>
          </section>
        )}
      </div>

      <InquiryModal
        open={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        product={product}
        defaultName={user?.name ?? ''}
        defaultContact={user?.email ?? ''}
      />

      {lightbox &&
        current?.type === 'image' &&
        createPortal(
          <div
            className="lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`Galería de ${product.name}`}
            onClick={(event) => {
              if (event.target === event.currentTarget) setLightbox(false)
            }}
            onTouchStart={(event) => {
              touchX.current = event.touches[0]?.clientX ?? 0
            }}
            onTouchEnd={(event) => {
              const delta = (event.changedTouches[0]?.clientX ?? 0) - touchX.current
              if (Math.abs(delta) > 50) step(delta < 0 ? 1 : -1)
            }}
          >
            <button
              type="button"
              className="icon-btn lightbox-close"
              onClick={() => setLightbox(false)}
              aria-label="Cerrar galería"
            >
              ×
            </button>
            {media.length > 1 && (
              <button
                type="button"
                className="lightbox-nav lightbox-prev"
                onClick={() => step(-1)}
                aria-label="Imagen anterior"
              >
                <ChevronLeft aria-hidden="true" />
              </button>
            )}
            <img src={current.src} alt={`${product.name} — imagen ${active + 1}`} />
            {media.length > 1 && (
              <button
                type="button"
                className="lightbox-nav lightbox-next"
                onClick={() => step(1)}
                aria-label="Imagen siguiente"
              >
                <ChevronRight aria-hidden="true" />
              </button>
            )}
            <span className="lightbox-count">
              {active + 1} / {media.length}
            </span>
          </div>,
          document.body,
        )}
    </>
  )
}

function InquiryModal({
  open,
  onClose,
  product,
  defaultName,
  defaultContact,
}: {
  open: boolean
  onClose: () => void
  product: Product
  defaultName: string
  defaultContact: string
}) {
  const { toast } = useToast()
  const [name, setName] = useState(defaultName)
  const [contact, setContact] = useState(defaultContact)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setName(defaultName)
    setContact(defaultContact)
    setMessage(`Hola, quiero saber más sobre ${product.name}.`)
    setError('')
  }, [open, defaultName, defaultContact, product.name])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim() || !contact.trim() || !message.trim()) {
      setError('Completa tu nombre, un medio de contacto y el mensaje.')
      return
    }
    setSending(true)
    setError('')
    try {
      await api.createInquiry({
        product_id: product.id,
        name: name.trim(),
        contact: contact.trim(),
        message: message.trim(),
      })
      toast('Consulta enviada. Te responderemos por el medio de contacto que dejaste.')
      onClose()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo enviar la consulta.')
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Enviar una consulta"
      description={`Sobre ${product.name}. Te responderemos directamente.`}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" form="inquiry-form" className="btn btn-primary" disabled={sending}>
            <Send aria-hidden="true" />
            {sending ? 'Enviando…' : 'Enviar consulta'}
          </button>
        </>
      }
    >
      <form id="inquiry-form" onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
        <div className="field">
          <label htmlFor="inq-name">Tu nombre</label>
          <input
            id="inq-name"
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="inq-contact">Correo o WhatsApp</label>
          <input
            id="inq-contact"
            className="input"
            value={contact}
            onChange={(event) => setContact(event.target.value)}
            placeholder="tucorreo@ejemplo.com o 300 000 0000"
            autoComplete="email"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="inq-message">Mensaje</label>
          <textarea
            id="inq-message"
            className="textarea"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={4}
            required
          />
        </div>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <p className="field-hint">
          Tu consulta queda registrada si tienes sesión iniciada. También puedes escribirnos
          directo por WhatsApp.
        </p>
      </form>
    </Modal>
  )
}
