import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { FormEvent } from 'react'
import { ArrowRight, Check, Heart, MessageCircle, Search, Sparkles, Star } from 'lucide-react'
import { api } from '../lib/backend'
import type { Product } from '../types'
import { useStore } from '../context/StoreContext'
import { useSeo } from '../lib/useSeo'
import { whatsappLink } from '../lib/format'
import { ProductCard } from '../components/product/ProductCard'
import { ProductGridSkeleton } from '../components/ui/Skeletons'
import { Reveal } from '../components/ui/Reveal'
import { SmartImage } from '../components/ui/SmartImage'
import { CategoryIcon } from '../components/ui/CategoryIcon'
import { CountUp } from '../components/ui/CountUp'
import { Magnetic } from '../components/ui/Magnetic'

const HERO_FALLBACK = [
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=75',
  'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=700&q=75',
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=75',
]

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(query.matches)
    const listener = () => setReduced(query.matches)
    query.addEventListener('change', listener)
    return () => query.removeEventListener('change', listener)
  }, [])
  return reduced
}

export function Home() {
  const { settings, categories, loading, user, favorites, signIn } = useStore()
  const [products, setProducts] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const reducedMotion = usePrefersReducedMotion()
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  const saveData = Boolean(connection?.saveData)

  useEffect(() => {
    let alive = true
    api
      .listProducts({ pageSize: 16, sort: 'recent' })
      .then((result) => {
        if (!alive) return
        setProducts(result.items)
        setTotal(result.total)
      })
      .catch(() => {
        if (alive) setProducts([])
      })
      .finally(() => {
        if (alive) setLoadingProducts(false)
      })
    return () => {
      alive = false
    }
  }, [])

  useSeo({
    title: `${settings.name || 'Co-Ercio'} · ${settings.tagline || 'Catálogo de productos'}`,
    description:
      settings.about ||
      'Catálogo de productos de JFG Suministros y SAS. Encuentra tecnología, hogar, moda y más, con precios en COP y atención por WhatsApp.',
    image: products[0]?.images[0],
    path: '/',
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    navigate(query.trim() ? `/catalogo?q=${encodeURIComponent(query.trim())}` : '/catalogo')
  }

  const heroImages = [
    products[0]?.images[0],
    products[1]?.images[0],
    products[2]?.images[0],
  ].map((image, index) => image || HERO_FALLBACK[index])

  const featured = products.filter((product) => product.featured).slice(0, 8)
  const showcase = featured.length >= 4 ? featured : products.slice(0, 8)
  const newArrivals = products
    .filter((product) => !showcase.some((item) => item.id === product.id))
    .slice(0, 4)

  const wa = whatsappLink(
    settings.whatsapp,
    'Hola, estoy buscando un producto y no lo encontré en el catálogo. ¿Me ayudan?',
  )

  return (
    <>
      <section className="hero">
        <div className="hero-bg" aria-hidden="true">
          {settings.hero_video_url && !reducedMotion && !saveData ? (
            <video
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              poster={settings.hero_poster_url || heroImages[0]}
            >
              <source src={settings.hero_video_url} />
            </video>
          ) : settings.hero_poster_url ? (
            <img className="hero-poster" src={settings.hero_poster_url} alt="" />
          ) : null}
          <div className="hero-orb hero-orb-a" />
          <div className="hero-orb hero-orb-b" />
          <div className="hero-grid-lines" />
        </div>

        <div className="wrap hero-inner">
          <div className="hero-copy">
            <span className="hero-eyebrow">
              <span className="pulse" aria-hidden="true" />
              JFG Suministros y SAS · Colombia
            </span>
            <h1 className="hero-title">
              Todo lo que buscas,{' '}
              <span className="serif">en un solo lugar</span>.
            </h1>
            <p className="hero-lead">
              {settings.about ||
                'Un catálogo con productos de tecnología, hogar, moda y más. Explora, guarda tus favoritos y pide directo por WhatsApp: coordinamos pago y entrega contigo.'}
            </p>

            <form className="hero-search" role="search" onSubmit={submit}>
              <Search aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="¿Qué estás buscando hoy?"
                aria-label="Buscar en el catálogo"
              />
              <button type="submit" className="btn btn-accent">
                Buscar <span>productos</span>
              </button>
            </form>

            <div className="hero-tags">
              <span>Populares:</span>
              {categories.slice(0, 4).map((category) => (
                <Link
                  key={category.name}
                  to={`/catalogo?cat=${encodeURIComponent(category.name)}`}
                  className="hero-tag"
                >
                  {category.name}
                </Link>
              ))}
            </div>

            <div className="hero-facts">
              <div className="hero-fact">
                <strong>{loading ? '—' : total}</strong>
                <span>productos publicados</span>
              </div>
              <div className="hero-fact">
                <strong>{loading ? '—' : categories.length}</strong>
                <span>categorías</span>
              </div>
              <div className="hero-fact">
                <strong>COP</strong>
                <span>precios claros</span>
              </div>
            </div>

            <div className="hero-mobile-strip" aria-hidden="true">
              {heroImages.slice(0, 2).map((image, index) => (
                <SmartImage
                  key={image}
                  src={image}
                  alt=""
                  eager={index === 0}
                  sizes="33vw"
                />
              ))}
            </div>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-photo hero-photo-a">
              <SmartImage src={heroImages[0]} alt="" eager sizes="(max-width: 1100px) 1px, 30vw" />
            </div>
            <div className="hero-photo hero-photo-b">
              <SmartImage src={heroImages[1]} alt="" sizes="(max-width: 1100px) 1px, 26vw" />
            </div>
            <div className="hero-photo hero-photo-c">
              <SmartImage src={heroImages[2]} alt="" sizes="(max-width: 1100px) 1px, 28vw" />
            </div>
            <div className="hero-badge">
              <strong>1 a 1</strong>
              <span>Atención directa</span>
            </div>
          </div>
        </div>
      </section>

      <div className="cat-band-wrap">
        <div className="wrap">
          <div className="cat-band">
            <div className="cat-band-head">
              <h2>Explora por categoría</h2>
              <Link to="/catalogo" className="section-link">
                Ver todo <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="cat-grid">
              {categories.slice(0, 8).map((category) => (
                <Link
                  key={category.name}
                  to={`/catalogo?cat=${encodeURIComponent(category.name)}`}
                  className="cat-card"
                >
                  <span className="cat-icon">
                    <CategoryIcon name={category.name} />
                  </span>
                  <span className="cat-name">{category.name}</span>
                  <span className="cat-count">{category.count} productos</span>
                </Link>
              ))}
              {!categories.length &&
                Array.from({ length: 8 }).map((_, index) => (
                  <div className="cat-card" key={index} aria-hidden="true">
                    <span className="skeleton" style={{ width: 46, height: 46, borderRadius: 15 }} />
                    <span className="skeleton" style={{ width: 62, height: 10 }} />
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      <section className="section">
        <div className="wrap">
          <Reveal className="section-head">
            <div>
              <span className="section-kicker">Selección Co-Ercio</span>
              <h2 className="section-title">Productos que vale la pena mirar</h2>
              <p className="section-sub">
                Una mezcla de lo más pedido y lo que acaba de entrar al catálogo. Cada ficha tiene
                precio, disponibilidad y un botón directo a WhatsApp.
              </p>
            </div>
            <Link to="/catalogo" className="section-link">
              Ver catálogo completo <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </Reveal>

          {loadingProducts ? (
            <ProductGridSkeleton count={8} />
          ) : (
            <div className="product-grid">
              {showcase.map((product, index) => (
                <Reveal key={product.id} delay={Math.min(index, 4) * 60}>
                  <ProductCard product={product} priority={index < 2} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section-tight" id="como-funciona">
        <div className="wrap">
          <div className="how-grid">
            <Reveal className="how-copy">
              <span className="section-kicker">Así de simple</span>
              <h2 className="section-title">
                Tres pasos entre <span className="serif">ver</span> y{' '}
                <span className="highlight">recibir</span>.
              </h2>
              <p className="section-sub">
                Sin carritos complicados ni pasarelas que no conoces. Eliges, preguntas y coordinas
                con una persona real. Si quieres guardar opciones, crea tu cuenta con Google.
              </p>
              <Magnetic>
                <Link to="/catalogo" className="btn btn-primary">
                  Explorar catálogo <ArrowRight aria-hidden="true" />
                </Link>
              </Magnetic>
            </Reveal>

            <Reveal delay={120}>
              <ol className="steps">
                <li className="step">
                  <span className="step-num" aria-hidden="true">
                    01
                  </span>
                  <div>
                    <h3>Encuentra tu producto</h3>
                    <p>
                      Filtra por categoría, precio o disponibilidad, o busca por nombre. Las fichas
                      muestran fotos, precio en COP y stock real.
                    </p>
                  </div>
                </li>
                <li className="step">
                  <span className="step-num" aria-hidden="true">
                    02
                  </span>
                  <div>
                    <h3>Guarda o pregunta</h3>
                    <p>
                      Inicia sesión con Google para guardar favoritos y consultar tu historial. Si
                      tienes una duda, escríbenos desde la ficha del producto.
                    </p>
                  </div>
                </li>
                <li className="step">
                  <span className="step-num" aria-hidden="true">
                    03
                  </span>
                  <div>
                    <h3>Pide por WhatsApp</h3>
                    <p>
                      Te confirmamos disponibilidad y coordinamos pago y entrega. El mensaje ya
                      lleva el nombre, el precio y el enlace del producto.
                    </p>
                  </div>
                </li>
              </ol>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="wrap">
          <Reveal>
            <div className="stats-band">
              <div className="stat">
                <strong>
                  <CountUp value={total} />
                </strong>
                <span>productos publicados en el catálogo</span>
              </div>
              <div className="stat">
                <strong>
                  <CountUp value={categories.length} />
                </strong>
                <span>categorías para explorar</span>
              </div>
              <div className="stat">
                <strong>COP</strong>
                <span>todos los precios en pesos colombianos</span>
              </div>
              <div className="stat">
                <strong>1 a 1</strong>
                <span>atención directa por WhatsApp</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {newArrivals.length > 0 && (
        <section className="section">
          <div className="wrap">
            <Reveal className="section-head">
              <div>
                <span className="section-kicker">Recién llegados</span>
                <h2 className="section-title">Lo nuevo del catálogo</h2>
                <p className="section-sub">
                  Productos que acaban de entrar. Si algo te gusta, guárdalo antes de que se agote.
                </p>
              </div>
              <Link to="/catalogo?sort=recent" className="section-link">
                Ver novedades <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </Reveal>
            <div className="product-grid">
              {newArrivals.map((product, index) => (
                <Reveal key={product.id} delay={index * 60}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section-tight">
        <div className="wrap">
          <Reveal>
            <div className="cta-band">
              <div>
                <h2>
                  ¿No encuentras lo que buscas? <span className="serif">Pídelo.</span>
                </h2>
                <p>
                  El catálogo crece cada semana. Cuéntanos qué necesitas y te decimos si lo
                  conseguimos, a qué precio y en cuánto tiempo.
                </p>
              </div>
              <div className="cta-actions">
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-accent btn-lg"
                >
                  <MessageCircle aria-hidden="true" />
                  Escribir por WhatsApp
                </a>
                <Link to="/catalogo" className="btn btn-light btn-lg">
                  Ver catálogo
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section-tight">
        <div className="wrap">
          <Reveal>
            <div className="trust-band">
              <div className="trust-cell">
                <Sparkles aria-hidden="true" />
                <div>
                  <strong>Catálogo curado</strong>
                  <span>Cada producto se publica con foto, precio y disponibilidad.</span>
                </div>
              </div>
              <div className="trust-cell">
                <Heart aria-hidden="true" />
                <div>
                  <strong>Favoritos reales</strong>
                  <span>Guarda opciones con tu cuenta y vuelve cuando quieras.</span>
                </div>
              </div>
              <div className="trust-cell">
                <Check aria-hidden="true" />
                <div>
                  <strong>Sin letra pequeña</strong>
                  <span>Precios en COP y coordinación directa antes de pagar.</span>
                </div>
              </div>
              <div className="trust-cell">
                <Star aria-hidden="true" />
                <div>
                  <strong>Atención de persona</strong>
                  <span>Te responde el equipo de JFG Suministros, no un bot.</span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {!user && (
        <section className="section-tight">
          <div className="wrap">
            <Reveal>
              <div className="signup-band">
                <div>
                  <h2>Guarda lo que te gusta</h2>
                  <p>
                    Crea tu cuenta con Google en segundos. Tus favoritos y consultas quedan en un
                    solo lugar.
                  </p>
                </div>
                <div className="signup-actions">
                  <button type="button" className="btn btn-primary" onClick={signIn}>
                    Crear cuenta con Google
                  </button>
                  {favorites.length > 0 && (
                    <Link to="/favoritos" className="btn btn-ghost">
                      Ver favoritos
                    </Link>
                  )}
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}
    </>
  )
}
