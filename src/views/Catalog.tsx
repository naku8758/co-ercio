import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, PackageSearch, Search, SlidersHorizontal, X } from 'lucide-react'
import { api } from '../lib/backend'
import type { Product, SortKey } from '../types'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { useSeo } from '../lib/useSeo'
import { ProductCard } from '../components/product/ProductCard'
import { ProductGridSkeleton } from '../components/ui/Skeletons'
import { Reveal } from '../components/ui/Reveal'
import { CategoryIcon } from '../components/ui/CategoryIcon'

const PAGE_SIZE = 12

const SORT_LABELS: Record<SortKey, string> = {
  recent: 'Más recientes',
  popular: 'Más vistos',
  price_asc: 'Precio: menor a mayor',
  price_desc: 'Precio: mayor a menor',
  name: 'Nombre A–Z',
}

export function Catalog() {
  const { categories, loading: storeLoading } = useStore()
  const { toast } = useToast()
  const [params, setParams] = useSearchParams()
  const [items, setItems] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const q = params.get('q') ?? ''
  const cat = params.get('cat') ?? ''
  const sort = (params.get('sort') as SortKey) || 'recent'
  const min = params.get('min') ?? ''
  const max = params.get('max') ?? ''
  const available = params.get('disp') === '1'

  const [search, setSearch] = useState(q)
  const [minInput, setMinInput] = useState(min)
  const [maxInput, setMaxInput] = useState(max)

  useEffect(() => setSearch(q), [q])
  useEffect(() => setMinInput(min), [min])
  useEffect(() => setMaxInput(max), [max])

  useEffect(() => {
    let alive = true
    setLoading(true)
    api
      .listProducts({
        q,
        category: cat,
        sort,
        page,
        pageSize: PAGE_SIZE,
        minPrice: min ? Number(min) : null,
        maxPrice: max ? Number(max) : null,
        onlyAvailable: available,
      })
      .then((result) => {
        if (!alive) return
        setItems((current) =>
          page === 1
            ? result.items
            : [
                ...current,
                ...result.items.filter((item) => !current.some((existing) => existing.id === item.id)),
              ],
        )
        setTotal(result.total)
      })
      .catch((error) => {
        if (alive) toast(error instanceof Error ? error.message : 'No se pudo cargar el catálogo.', 'error')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [q, cat, sort, min, max, available, page, toast])

  useSeo({
    title: `${cat || 'Catálogo completo'} · Co-Ercio`,
    description: cat
      ? `Productos de ${cat} en Co-Ercio. Precios en COP, disponibilidad actualizada y pedido directo por WhatsApp.`
      : 'Explora el catálogo completo de Co-Ercio: tecnología, hogar, moda, belleza, deportes y más. Filtra por categoría, precio y disponibilidad.',
    image: items[0]?.images[0],
    path: '/catalogo',
  })

  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
    setPage(1)
  }

  function clearAll() {
    setParams(new URLSearchParams(), { replace: true })
    setPage(1)
    setSearch('')
    setMinInput('')
    setMaxInput('')
  }

  function applyPrice(event: FormEvent) {
    event.preventDefault()
    const next = new URLSearchParams(params)
    if (minInput) next.set('min', minInput)
    else next.delete('min')
    if (maxInput) next.set('max', maxInput)
    else next.delete('max')
    setParams(next, { replace: true })
    setPage(1)
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault()
    update('q', search.trim())
  }

  const activeCount = [q, cat, min, max, available ? '1' : ''].filter(Boolean).length

  return (
    <>
      <div className="wrap catalog-head">
        <nav className="breadcrumb" aria-label="Ruta de navegación">
          <Link to="/">Inicio</Link>
          <ArrowRight aria-hidden="true" />
          <span aria-current="page">{cat || 'Catálogo'}</span>
        </nav>
        <h1>{cat || 'Catálogo completo'}</h1>
        <p>
          {cat
            ? `Todo lo que tenemos en ${cat}. Cambia de categoría, filtra por precio o busca por nombre.`
            : 'Explora todos los productos disponibles. Filtra por categoría, precio o disponibilidad y pide por WhatsApp desde cada ficha.'}
        </p>
        <form className="catalog-search" onSubmit={submitSearch} role="search">
          <div className="search-field">
            <Search aria-hidden="true" />
            <input
              className="input"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nombre, categoría o descripción…"
              aria-label="Buscar en el catálogo"
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Buscar
          </button>
        </form>
      </div>

      <div className="wrap" id="categorias">
        <div className="chips" role="group" aria-label="Categorías">
          <button
            type="button"
            className={`chip ${!cat ? 'is-active' : ''}`}
            onClick={() => update('cat', '')}
          >
            Todo
          </button>
          {categories.map((category) => (
            <button
              key={category.name}
              type="button"
              className={`chip ${cat === category.name ? 'is-active' : ''}`}
              onClick={() => update('cat', cat === category.name ? '' : category.name)}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>

      <div className="wrap catalog-layout">
        <aside
          id="filtros"
          className={`filters ${filtersOpen ? 'is-open' : ''}`}
          aria-label="Filtros"
        >
          <div className="filter-group">
            <p className="filter-title">Categoría</p>
            <div className="filter-list">
              <button
                type="button"
                className={`filter-option ${!cat ? 'is-active' : ''}`}
                onClick={() => update('cat', '')}
              >
                <span>Todas</span>
                <span className="n">{categories.reduce((sum, category) => sum + category.count, 0)}</span>
              </button>
              {categories.map((category) => (
                <button
                  key={category.name}
                  type="button"
                  className={`filter-option ${cat === category.name ? 'is-active' : ''}`}
                  onClick={() => update('cat', category.name)}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <CategoryIcon name={category.name} size={15} />
                    {category.name}
                  </span>
                  <span className="n">{category.count}</span>
                </button>
              ))}
            </div>
          </div>

          <form className="filter-group" onSubmit={applyPrice}>
            <p className="filter-title">Rango de precio (COP)</p>
            <div className="price-inputs">
              <input
                className="input"
                type="number"
                min={0}
                step={1000}
                inputMode="numeric"
                value={minInput}
                onChange={(event) => setMinInput(event.target.value)}
                placeholder="Mínimo"
                aria-label="Precio mínimo"
              />
              <input
                className="input"
                type="number"
                min={0}
                step={1000}
                inputMode="numeric"
                value={maxInput}
                onChange={(event) => setMaxInput(event.target.value)}
                placeholder="Máximo"
                aria-label="Precio máximo"
              />
            </div>
            <button type="submit" className="btn btn-soft btn-sm btn-block" style={{ marginTop: 10 }}>
              Aplicar precio
            </button>
          </form>

          <div className="filter-group">
            <p className="filter-title">Disponibilidad</p>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={available}
                onChange={(event) => update('disp', event.target.checked ? '1' : '')}
              />
              Solo disponibles
            </label>
          </div>

          {activeCount > 0 && (
            <button type="button" className="btn btn-ghost btn-sm btn-block" onClick={clearAll}>
              <X aria-hidden="true" />
              Limpiar filtros
            </button>
          )}
        </aside>

        <div>
          <div className="catalog-toolbar">
            <p className="result-count" aria-live="polite">
              {loading && page === 1 ? (
                'Buscando productos…'
              ) : (
                <>
                  <strong>{total}</strong> {total === 1 ? 'producto' : 'productos'}
                  {cat ? ` en ${cat}` : ''}
                </>
              )}
            </p>
            <div className="catalog-tools">
              <button
                type="button"
                className="btn btn-ghost btn-sm filter-toggle"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                aria-controls="filtros"
              >
                <SlidersHorizontal aria-hidden="true" />
                Filtros {activeCount > 0 ? `(${activeCount})` : ''}
              </button>
              <label className="sr-only" htmlFor="sort">
                Ordenar productos
              </label>
              <select
                id="sort"
                className="sort-select"
                value={sort}
                onChange={(event) => update('sort', event.target.value)}
              >
                {Object.entries(SORT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeCount > 0 && (
            <div className="active-filters">
              {q && (
                <span className="filter-pill">
                  “{q}”
                  <button type="button" onClick={() => update('q', '')} aria-label="Quitar búsqueda">
                    <X size={13} aria-hidden="true" />
                  </button>
                </span>
              )}
              {cat && (
                <span className="filter-pill">
                  {cat}
                  <button type="button" onClick={() => update('cat', '')} aria-label="Quitar categoría">
                    <X size={13} aria-hidden="true" />
                  </button>
                </span>
              )}
              {(min || max) && (
                <span className="filter-pill">
                  Precio {min ? `desde ${min}` : ''} {max ? `hasta ${max}` : ''}
                  <button
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(params)
                      next.delete('min')
                      next.delete('max')
                      setParams(next, { replace: true })
                      setPage(1)
                    }}
                    aria-label="Quitar rango de precio"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </span>
              )}
              {available && (
                <span className="filter-pill">
                  Solo disponibles
                  <button
                    type="button"
                    onClick={() => update('disp', '')}
                    aria-label="Quitar filtro de disponibilidad"
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                </span>
              )}
            </div>
          )}

          {loading && page === 1 ? (
            <ProductGridSkeleton count={8} />
          ) : items.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">
                <PackageSearch aria-hidden="true" />
              </span>
              <h2>No encontramos productos con esos filtros</h2>
              <p>
                Prueba con otra palabra, quita el rango de precio o mira todas las categorías. El
                catálogo cambia con frecuencia.
              </p>
              <button type="button" className="btn btn-primary" onClick={clearAll}>
                Ver todo el catálogo
              </button>
            </div>
          ) : (
            <>
              <div className="product-grid">
                {items.map((product, index) => (
                  <Reveal key={product.id} delay={Math.min(index % 4, 3) * 50}>
                    <ProductCard product={product} priority={index < 4} />
                  </Reveal>
                ))}
              </div>
              {items.length < total && (
                <div className="load-more">
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setPage((current) => current + 1)}
                    disabled={loading}
                  >
                    {loading ? 'Cargando…' : `Cargar más (${total - items.length} restantes)`}
                  </button>
                </div>
              )}
            </>
          )}

          {storeLoading && !categories.length && (
            <p className="field-hint" style={{ marginTop: 16 }}>
              Cargando categorías…
            </p>
          )}
        </div>
      </div>
    </>
  )
}
