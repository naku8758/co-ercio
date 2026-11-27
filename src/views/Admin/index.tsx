import '../../styles/admin.css'
import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ExternalLink,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageSquare,
  Package,
  ShieldCheck,
  Store,
} from 'lucide-react'
import { api } from '../../lib/backend'
import type { AdminStats, Inquiry, MediaItem, Product } from '../../types'
import { useStore } from '../../context/StoreContext'
import { useToast } from '../../context/ToastContext'
import { LogoMark } from '../../components/ui/Logo'
import { GoogleIcon } from '../../components/ui/GoogleIcon'
import { Overview } from './Overview'
import { Products } from './Products'
import { Media } from './Media'
import { Inquiries } from './Inquiries'
import { Business } from './Business'
import { ProductForm } from './ProductForm'

type Section = 'resumen' | 'productos' | 'medios' | 'consultas' | 'negocio'

const NAV: Array<{ id: Section; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
  { id: 'productos', label: 'Productos', icon: Package },
  { id: 'medios', label: 'Medios', icon: ImageIcon },
  { id: 'consultas', label: 'Consultas', icon: MessageSquare },
  { id: 'negocio', label: 'Negocio', icon: Store },
]

const TITLES: Record<Section, { title: string; subtitle: string }> = {
  resumen: { title: 'Resumen del negocio', subtitle: 'Lo que está pasando en el catálogo hoy.' },
  productos: { title: 'Productos', subtitle: 'Crea, edita, ordena y publica tu catálogo.' },
  medios: { title: 'Biblioteca de medios', subtitle: 'Fotos y videos alojados en Supabase Storage.' },
  consultas: { title: 'Consultas de clientes', subtitle: 'Mensajes enviados desde las fichas de producto.' },
  negocio: { title: 'Datos del negocio', subtitle: 'Identidad, contacto, inicio y banners.' },
}

export default function Admin() {
  const {
    user,
    admin,
    settings,
    isDemo,
    signIn,
    signInWithEmail,
    unlockAdmin,
    lockAdmin,
    signOut,
    refreshSettings,
    refreshCategories,
  } = useStore()
  const { toast } = useToast()
  const [section, setSection] = useState<Section>('resumen')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [inquiries, setInquiries] = useState<Inquiry[]>([])
  const [media, setMedia] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)

  const refresh = useCallback(async () => {
    const [statsResult, productsResult, inquiriesResult, mediaResult] = await Promise.allSettled([
      api.adminStats(),
      api.adminListProducts(),
      api.listInquiries(),
      api.listMedia(),
    ])
    if (statsResult.status === 'fulfilled') setStats(statsResult.value)
    if (productsResult.status === 'fulfilled') setProducts(productsResult.value)
    if (inquiriesResult.status === 'fulfilled') setInquiries(inquiriesResult.value)
    if (mediaResult.status === 'fulfilled') setMedia(mediaResult.value)
    if (
      statsResult.status === 'rejected' &&
      productsResult.status === 'rejected' &&
      inquiriesResult.status === 'rejected'
    ) {
      toast(
        statsResult.reason instanceof Error
          ? statsResult.reason.message
          : 'No se pudo cargar el panel. Vuelve a entrar.',
        'error',
      )
    }
  }, [toast])

  useEffect(() => {
    if (!admin) return
    let alive = true
    setLoading(true)
    refresh().finally(() => {
      if (alive) setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [admin, refresh])

  if (!user) {
    return (
      <AdminLogin isDemo={isDemo} onSignIn={signIn} onSignInEmail={signInWithEmail} />
    )
  }

  if (!admin) {
    return <AdminPin isDemo={isDemo} email={user.email} onUnlock={unlockAdmin} onSignOut={signOut} />
  }

  const categories = [...new Set(products.map((product) => product.category).filter(Boolean))].sort(
    (a, b) => a.localeCompare(b, 'es'),
  )

  async function handleSaved() {
    setFormOpen(false)
    setEditing(null)
    await refresh()
    await refreshSettings()
    await refreshCategories()
  }

  const title = TITLES[section]

  return (
    <div className="adm-shell">
      <aside className="adm-sidebar">
        <Link to="/" className="adm-brand" aria-label="Co-Ercio, ir al sitio">
          <LogoMark size={36} />
          <span>
            <strong>{settings.name || 'Co-Ercio'}</strong>
            <small>Panel del negocio</small>
          </span>
        </Link>

        <nav className="adm-nav" aria-label="Secciones del panel">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`adm-nav-item ${section === id ? 'is-active' : ''}`}
              onClick={() => setSection(id)}
              aria-current={section === id ? 'page' : undefined}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
              {id === 'consultas' && (stats?.inquiries_new ?? 0) > 0 && (
                <span className="adm-nav-count">{stats?.inquiries_new}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="adm-sidebar-foot">
          <div className="adm-session">
            <ShieldCheck aria-hidden="true" />
            <div>
              <strong>Sesión protegida</strong>
              <span>PIN válido por 2 horas</span>
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm btn-block" onClick={lockAdmin}>
            <Lock aria-hidden="true" />
            Bloquear panel
          </button>
          <button type="button" className="btn btn-ghost btn-sm btn-block" onClick={signOut}>
            <LogOut aria-hidden="true" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div>
            <span className="adm-kicker">Administración</span>
            <h1>{title.title}</h1>
            <p>{title.subtitle}</p>
          </div>
          <div className="adm-topbar-actions">
            {isDemo && <span className="badge badge-new">Demo</span>}
            <Link to="/" className="btn btn-ghost btn-sm">
              <ExternalLink aria-hidden="true" />
              Ver sitio
            </Link>
          </div>
        </header>

        <div className="adm-content">
          {isDemo && (
            <div className="adm-demo-note">
              <strong>Modo demostración.</strong> Los cambios se guardan en este navegador. Para
              producción, ejecuta las migraciones de <code>supabase/migrations</code>.
            </div>
          )}

          {section === 'resumen' && (
            <Overview
              stats={stats}
              loading={loading}
              onGo={setSection}
              inquiries={inquiries}
              products={products}
            />
          )}
          {section === 'productos' && (
            <Products
              products={products}
              categories={categories}
              loading={loading}
              onNew={() => {
                setEditing(null)
                setFormOpen(true)
              }}
              onEdit={(product) => {
                setEditing(product)
                setFormOpen(true)
              }}
              onRefresh={refresh}
              onGoMedia={() => setSection('medios')}
            />
          )}
          {section === 'medios' && (
            <Media media={media} products={products} onRefresh={refresh} />
          )}
          {section === 'consultas' && (
            <Inquiries inquiries={inquiries} onRefresh={refresh} />
          )}
          {section === 'negocio' && (
            <Business
              settings={settings}
              onSaved={async () => {
                await refreshSettings()
                await refresh()
              }}
            />
          )}
        </div>
      </div>

      <ProductForm
        open={formOpen}
        product={editing}
        categories={categories}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        onSaved={handleSaved}
      />
    </div>
  )
}

function AdminLogin({
  isDemo,
  onSignIn,
  onSignInEmail,
}: {
  isDemo: boolean
  onSignIn: () => Promise<void>
  onSignInEmail: (email: string, password: string) => Promise<void>
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onSignInEmail(email.trim(), password)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo iniciar sesión.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="adm-gate">
      <div className="adm-gate-card">
        <LogoMark size={50} />
        <span className="section-kicker" style={{ marginTop: 18 }}>
          Acceso restringido
        </span>
        <h1>Panel de administración</h1>
        <p>
          Esta zona es solo para el equipo de JFG Suministros. Entra con tu correo autorizado y
          luego confirma con el PIN.
        </p>
        {isDemo ? (
          <>
            <button type="button" className="google-btn" onClick={onSignIn}>
              <GoogleIcon />
              Continuar con Google
            </button>
            <div className="auth-note">
              <strong>Demostración:</strong> este botón entra con la cuenta de ejemplo. El PIN del
              panel es <strong>246810</strong>.
            </div>
          </>
        ) : (
          <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
            <div className="field">
              <label htmlFor="admin-email">Correo electrónico</label>
              <input
                id="admin-email"
                className="input"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="admin-password">Contraseña</label>
              <input
                id="admin-password"
                className="input"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? 'Entrando…' : 'Entrar al panel'}
            </button>
          </form>
        )}
        <Link to="/" className="text-link" style={{ display: 'inline-block', marginTop: 20 }}>
          Volver al catálogo
        </Link>
      </div>
    </div>
  )
}

function AdminPin({
  isDemo,
  email,
  onUnlock,
  onSignOut,
}: {
  isDemo: boolean
  email: string | null
  onUnlock: (pin: string) => Promise<boolean>
  onSignOut: () => Promise<void>
}) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!pin.trim()) {
      setError('Escribe el PIN de administrador.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const ok = await onUnlock(pin)
      if (!ok) {
        setError('PIN incorrecto o cuenta sin permiso. Revisa e intenta de nuevo.')
        setPin('')
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo verificar el PIN.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="adm-gate">
      <div className="adm-gate-card">
        <span className="adm-pin-icon">
          <KeyRound aria-hidden="true" />
        </span>
        <h1>Confirma tu PIN</h1>
        <p>
          Sesión iniciada como <strong>{email}</strong>. Escribe el PIN de administrador para
          desbloquear el panel durante 2 horas.
        </p>
        <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
          <div className="field">
            <label htmlFor="admin-pin">PIN de administrador</label>
            <input
              id="admin-pin"
              className="input adm-pin-input"
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={pin}
              onChange={(event) => setPin(event.target.value)}
              autoFocus
              required
            />
          </div>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Verificando…' : 'Desbloquear panel'}
          </button>
        </form>
        {isDemo && (
          <div className="auth-note">
            Demo: usa el PIN <strong>246810</strong>. En producción el PIN se guarda con bcrypt en
            Supabase y nunca viaja al navegador.
          </div>
        )}
        <button
          type="button"
          className="text-link"
          onClick={onSignOut}
          style={{ marginTop: 18, background: 'none' }}
        >
          Usar otra cuenta
        </button>
      </div>
    </div>
  )
}
