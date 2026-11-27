import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import {
  ArrowRight,
  Heart,
  LogOut,
  MessageCircle,
  PackageSearch,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react'
import { api } from '../lib/backend'
import type { Inquiry, Product, Profile } from '../types'
import { useStore } from '../context/StoreContext'
import { useToast } from '../context/ToastContext'
import { useSeo } from '../lib/useSeo'
import { formatDate, initials } from '../lib/format'
import { ProductCard } from '../components/product/ProductCard'
import { ProductGridSkeleton } from '../components/ui/Skeletons'
import { Reveal } from '../components/ui/Reveal'

type Tab = 'datos' | 'favoritos' | 'consultas'

export function Account() {
  const { user, signOut, favorites, settings, isDemo } = useStore()
  const { toast } = useToast()
  const [tab, setTab] = useState<Tab>('datos')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [inquiries, setInquiries] = useState<Inquiry[]>([])
  const [favItems, setFavItems] = useState<Product[]>([])
  const [loadingFavorites, setLoadingFavorites] = useState(true)

  useEffect(() => {
    if (!user) return
    let alive = true
    api
      .getProfile()
      .then((data) => {
        if (!alive) return
        setProfile(data)
        setName(data?.name || user.name || '')
        setPhone(data?.phone || '')
      })
      .catch(() => undefined)
    api
      .listMyInquiries()
      .then((data) => {
        if (alive) setInquiries(data)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [user])

  useEffect(() => {
    if (!user) {
      setFavItems([])
      setLoadingFavorites(false)
      return
    }
    let alive = true
    setLoadingFavorites(true)
    api
      .listFavorites()
      .then((data) => {
        if (alive) setFavItems(data)
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoadingFavorites(false)
      })
    return () => {
      alive = false
    }
  }, [user, favorites])

  useSeo({
    title: `Mi cuenta · ${settings.name || 'Co-Ercio'}`,
    description: 'Administra tus datos, favoritos y consultas en Co-Ercio.',
    path: '/cuenta',
  })

  if (!user) return <Navigate to="/login" replace />

  async function saveProfile(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) {
      toast('Escribe tu nombre para guardar.', 'error')
      return
    }
    setSaving(true)
    try {
      const updated = await api.updateProfile({ name: name.trim(), phone: phone.trim() || null })
      setProfile(updated)
      toast('Datos guardados.')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudieron guardar tus datos.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const displayName = profile?.name || user.name || user.email || 'Mi cuenta'
  const avatar = profile?.avatar || user.avatar

  return (
    <div className="wrap">
      <nav className="breadcrumb" aria-label="Ruta de navegación" style={{ paddingTop: 24 }}>
        <Link to="/">Inicio</Link>
        <ArrowRight aria-hidden="true" />
        <span aria-current="page">Mi cuenta</span>
      </nav>

      <div className="account-layout">
        <aside className="account-side">
          <div className="user-card">
            <span className="avatar">
              {avatar ? <img src={avatar} alt="" /> : initials(displayName)}
            </span>
            <div style={{ minWidth: 0 }}>
              <strong>{displayName}</strong>
              <span>{user.email}</span>
            </div>
          </div>

          <nav className="account-nav" aria-label="Secciones de la cuenta">
            <button
              type="button"
              className={tab === 'datos' ? 'is-active' : ''}
              onClick={() => setTab('datos')}
            >
              <User aria-hidden="true" /> Mis datos
            </button>
            <button
              type="button"
              className={tab === 'favoritos' ? 'is-active' : ''}
              onClick={() => setTab('favoritos')}
            >
              <Heart aria-hidden="true" /> Favoritos
              <span className="badge badge-neutral" style={{ marginLeft: 'auto' }}>
                {favorites.length}
              </span>
            </button>
            <button
              type="button"
              className={tab === 'consultas' ? 'is-active' : ''}
              onClick={() => setTab('consultas')}
            >
              <MessageCircle aria-hidden="true" /> Consultas
              <span className="badge badge-neutral" style={{ marginLeft: 'auto' }}>
                {inquiries.length}
              </span>
            </button>
          </nav>

          <button type="button" className="btn btn-ghost btn-block" onClick={signOut}>
            <LogOut aria-hidden="true" />
            Cerrar sesión
          </button>
        </aside>

        <div className="account-main">
          {tab === 'datos' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h1 style={{ fontSize: 'var(--fs-2xl)' }}>Mis datos</h1>
                  <p>Así te saludamos y te contactamos cuando haces una consulta.</p>
                </div>
                <span className="badge badge-success">
                  <ShieldCheck size={12} aria-hidden="true" /> Cuenta verificada
                </span>
              </div>

              <form onSubmit={saveProfile} className="form-grid">
                <div className="field">
                  <label htmlFor="acc-name">Nombre</label>
                  <input
                    id="acc-name"
                    className="input"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="acc-phone">Teléfono (opcional)</label>
                  <input
                    id="acc-phone"
                    className="input"
                    type="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="300 000 0000"
                    autoComplete="tel"
                  />
                </div>
                <div className="field field-full">
                  <label htmlFor="acc-email">Correo</label>
                  <input
                    id="acc-email"
                    className="input"
                    value={user.email ?? ''}
                    readOnly
                    aria-describedby="acc-email-hint"
                  />
                  <span className="field-hint" id="acc-email-hint">
                    El correo viene de tu cuenta de Google y no se puede cambiar desde aquí.
                  </span>
                </div>
                <div className="field-full" style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    <Save aria-hidden="true" />
                    {saving ? 'Guardando…' : 'Guardar cambios'}
                  </button>
                  <Link to="/catalogo" className="btn btn-ghost">
                    Seguir comprando
                  </Link>
                </div>
              </form>

              {isDemo && (
                <div className="auth-note" style={{ marginTop: 20 }}>
                  Estás en modo demostración: estos datos se guardan solo en este navegador. En
                  producción se guardan en la tabla <code>profiles</code> de Supabase.
                </div>
              )}
            </div>
          )}

          {tab === 'favoritos' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Mis favoritos</h2>
                  <p>Productos que guardaste para volver después.</p>
                </div>
                <Link to="/favoritos" className="section-link">
                  Ver página <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
              {loadingFavorites ? (
                <ProductGridSkeleton count={3} />
              ) : favItems.length === 0 ? (
                <div className="empty-state" style={{ padding: 32 }}>
                  <span className="empty-icon">
                    <Heart aria-hidden="true" />
                  </span>
                  <h3>Aún no guardas favoritos</h3>
                  <p>Toca el corazón en un producto para verlo aquí.</p>
                  <Link to="/catalogo" className="btn btn-primary btn-sm">
                    Ver catálogo
                  </Link>
                </div>
              ) : (
                <div className="product-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                  {favItems.map((product, index) => (
                    <Reveal key={product.id} delay={index * 40}>
                      <ProductCard product={product} />
                    </Reveal>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'consultas' && (
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h2>Mis consultas</h2>
                  <p>El historial de mensajes que enviaste desde las fichas de producto.</p>
                </div>
              </div>
              {inquiries.length === 0 ? (
                <div className="empty-state" style={{ padding: 32 }}>
                  <span className="empty-icon">
                    <PackageSearch aria-hidden="true" />
                  </span>
                  <h3>No tienes consultas todavía</h3>
                  <p>
                    Cuando envíes una pregunta desde un producto, quedará registrada aquí con su
                    estado.
                  </p>
                  <Link to="/catalogo" className="btn btn-primary btn-sm">
                    Explorar productos
                  </Link>
                </div>
              ) : (
                <div className="inquiry-list">
                  {inquiries.map((inquiry) => (
                    <article className="inquiry-item" key={inquiry.id}>
                      <div className="inquiry-head">
                        <div>
                          {inquiry.products ? (
                            <Link
                              to={`/producto/${inquiry.products.slug}`}
                              className="text-link"
                            >
                              {inquiry.products.name}
                            </Link>
                          ) : (
                            <strong>Consulta general</strong>
                          )}
                          <p className="field-hint">{formatDate(inquiry.created_at)}</p>
                        </div>
                        <span
                          className={`badge ${
                            inquiry.status === 'nueva' ? 'badge-new' : 'badge-success'
                          }`}
                        >
                          {inquiry.status}
                        </span>
                      </div>
                      <p>{inquiry.message}</p>
                      <p className="field-hint">Respuesta a: {inquiry.contact}</p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
