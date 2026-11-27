import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, useMotionValue, useSpring } from 'framer-motion'
import { Eye, Heart, ShoppingBag } from 'lucide-react'
import type { Product } from '../../types'
import { money, isNew, stockInfo, whatsappLink } from '../../lib/format'
import { useStore } from '../../context/StoreContext'
import { SmartImage } from '../ui/SmartImage'
import { Modal } from '../ui/Modal'

interface ProductCardProps {
  product: Product
  priority?: boolean
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { favorites, toggleFavorite, settings, user, signIn } = useStore()
  const [quickOpen, setQuickOpen] = useState(false)
  const navigate = useNavigate()
  const cardRef = useRef<HTMLElement>(null)
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const rotateX = useSpring(rx, { stiffness: 180, damping: 22 })
  const rotateY = useSpring(ry, { stiffness: 180, damping: 22 })

  const isFavorite = favorites.includes(product.id)
  const stock = stockInfo(product)
  const discount =
    product.compare_at_price && product.price
      ? Math.round((1 - product.price / product.compare_at_price) * 100)
      : 0

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const node = cardRef.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height
    rx.set((0.5 - py) * 5)
    ry.set((px - 0.5) * 6)
    node.style.setProperty('--mx', `${px * 100}%`)
    node.style.setProperty('--my', `${py * 100}%`)
  }

  function reset() {
    rx.set(0)
    ry.set(0)
  }

  const href = `/producto/${product.slug || product.id}`
  const waMessage = `Hola, me interesa ${product.name}${
    product.price ? ` (${money(product.price)})` : ''
  }. Lo vi en Co-Ercio: ${window.location.origin}${href}`

  return (
    <>
      <motion.article
        ref={cardRef}
        className="product-card"
        style={{ rotateX, rotateY, transformPerspective: 900 }}
        onPointerMove={onPointerMove}
        onPointerLeave={reset}
      >
        <motion.div
          className="pc-media"
          layoutId={`product-image-${product.id}`}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <Link to={href} aria-label={`Ver ${product.name}`}>
            {product.images[0] ? (
              <SmartImage
                src={product.images[0]}
                alt={product.name}
                eager={priority}
                sizes="(max-width: 680px) 50vw, (max-width: 1100px) 33vw, 25vw"
              />
            ) : (
              <div className="pc-placeholder">
                <ShoppingBag aria-hidden="true" />
              </div>
            )}
          </Link>
        </motion.div>

        <div className="pc-badges">
          {isNew(product.created_at) && <span className="badge badge-new">Nuevo</span>}
          {stock.tone === 'out' && <span className="badge badge-out">Agotado</span>}
          {discount > 0 && stock.tone !== 'out' && (
            <span className="badge badge-success">-{discount}%</span>
          )}
        </div>

        <button
          type="button"
          className={`pc-fav ${isFavorite ? 'is-on' : ''}`}
          onClick={() => (user ? toggleFavorite(product.id) : signIn())}
          aria-label={
            isFavorite ? `Quitar ${product.name} de favoritos` : `Guardar ${product.name} en favoritos`
          }
          aria-pressed={isFavorite}
        >
          <Heart aria-hidden="true" fill={isFavorite ? 'currentColor' : 'none'} />
        </button>

        <button type="button" className="pc-quick" onClick={() => setQuickOpen(true)}>
          <Eye aria-hidden="true" />
          Vista rápida
        </button>

        <div className="pc-body">
          <span className="pc-cat">{product.category}</span>
          <Link to={href} className="pc-name">
            {product.name}
          </Link>
          <div className="pc-foot">
            <div className="pc-price">
              <strong>{money(product.price)}</strong>
              {product.compare_at_price && product.compare_at_price > (product.price ?? 0) && (
                <span className="pc-compare">{money(product.compare_at_price)}</span>
              )}
            </div>
            <span className="pc-stock" data-tone={stock.tone}>
              {stock.tone === 'out' ? 'Agotado' : stock.tone === 'low' ? stock.label : 'Disponible'}
            </span>
          </div>
        </div>
      </motion.article>

      <Modal
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        title={product.name}
        description={product.category}
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setQuickOpen(false)
                navigate(href)
              }}
            >
              Ver ficha completa
            </button>
            <a
              className="btn btn-primary"
              href={whatsappLink(settings.whatsapp, waMessage)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Pedir por WhatsApp
            </a>
          </>
        }
      >
        <div className="quick-view">
          {product.images[0] && (
            <SmartImage
              src={product.images[0]}
              alt={product.name}
              sizes="(max-width: 680px) 90vw, 480px"
            />
          )}
          <div>
            <div className="product-price-row">
              <strong className="product-price">{money(product.price)}</strong>
              {product.compare_at_price && (
                <span className="product-compare">{money(product.compare_at_price)}</span>
              )}
            </div>
            <p className="product-short">{product.description}</p>
            <p className="stock" data-tone={stock.tone} style={{ marginTop: 12 }}>
              {stock.label}
            </p>
          </div>
        </div>
      </Modal>
    </>
  )
}
