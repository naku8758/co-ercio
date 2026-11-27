import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Heart, LogIn, PackageSearch } from 'lucide-react'
import { api } from '../lib/backend'
import type { Product } from '../types'
import { useStore } from '../context/StoreContext'
import { useSeo } from '../lib/useSeo'
import { ProductCard } from '../components/product/ProductCard'
import { ProductGridSkeleton } from '../components/ui/Skeletons'
import { Reveal } from '../components/ui/Reveal'

export function Favorites() {
  const { user, signIn, favorites, settings } = useStore()
  const [items, setItems] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setItems([])
      setLoading(false)
      return
    }
    let alive = true
    setLoading(true)
    api
      .listFavorites()
      .then((result) => {
        if (alive) setItems(result)
      })
      .catch(() => {
        if (alive) setItems([])
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [user, favorites])

  useSeo({
    title: `Mis favoritos · ${settings.name || 'Co-Ercio'}`,
    description: 'Los productos que guardaste en Co-Ercio.',
    path: '/favoritos',
  })

  return (
    <div className="wrap" style={{ paddingBlock: 'clamp(32px, 5vw, 56px)' }}>
      <nav className="breadcrumb" aria-label="Ruta de navegación">
        <Link to="/">Inicio</Link>
        <ArrowRight aria-hidden="true" />
        <span aria-current="page">Favoritos</span>
      </nav>

      <div className="section-head" style={{ marginBottom: 24 }}>
        <div>
          <span className="section-kicker">Tu selección</span>
          <h1 className="section-title">Mis favoritos</h1>
          <p className="section-sub">
            Guarda productos para compararlos o volver por ellos después. Solo tú ves esta lista.
          </p>
        </div>
        <span className="badge badge-soft">{items.length} guardados</span>
      </div>

      {!user ? (
        <div className="empty-state">
          <span className="empty-icon">
            <Heart aria-hidden="true" />
          </span>
          <h2>Inicia sesión para guardar favoritos</h2>
          <p>
            Con tu cuenta de Google puedes guardar productos, verlos después y consultar el
            historial de tus mensajes.
          </p>
          <button type="button" className="btn btn-primary" onClick={signIn}>
            <LogIn aria-hidden="true" />
            Continuar con Google
          </button>
        </div>
      ) : loading ? (
        <ProductGridSkeleton count={4} />
      ) : items.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">
            <PackageSearch aria-hidden="true" />
          </span>
          <h2>Todavía no tienes favoritos</h2>
          <p>
            Toca el corazón en cualquier producto y aparecerá aquí. Es la forma más fácil de no
            perder lo que te gustó.
          </p>
          <Link to="/catalogo" className="btn btn-primary">
            Explorar catálogo
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {items.map((product, index) => (
            <Reveal key={product.id} delay={index * 50}>
              <ProductCard product={product} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  )
}
