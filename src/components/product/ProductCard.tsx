import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
    node.style.setProperty('--rx', `${(0.5 - py) * 5}deg`)
    node.style.setProperty('--ry', `${(px - 0.5) * 6}deg`)
    node.style.setProperty('--mx', `${px * 100}%`)
    node.style.setProperty('--my', `${py * 100}%`)
  }

  function reset() {
    const node = cardRef.current
    if (!node) return
    node.style.setProperty('--rx', '0deg')
    node.style.setProperty('--ry', '0deg')
  }

  const href = `/producto/${product.slug || product.id}`
  const waMessage = `Hola, me interesa ${product.name}${
    product.price ? ` (${money(product.price)})` : ''
  }. Lo vi en Co-Ercio: ${window.location.origin}${href}`

  return (
    <>
      <article
        ref={cardRef}
        className="product-card"
        onPointerMove={onPointerMove}
        onPointerLeave={reset}
      >
        <div className="pc-media">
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
        </div>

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
      </article>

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
