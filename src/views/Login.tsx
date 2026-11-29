import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { Heart, MessageCircle, ShieldCheck } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useSeo } from '../lib/useSeo'
import { LogoMark } from '../components/ui/Logo'
import { Magnetic } from '../components/ui/Magnetic'
import { GoogleIcon } from '../components/ui/GoogleIcon'

export function Login() {
  const { user, signIn, signInWithEmail, settings, isDemo } = useStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useSeo({
    title: `Iniciar sesión · ${settings.name || 'Co-Ercio'}`,
    description: 'Entra con tu correo para guardar favoritos y consultar tus mensajes.',
    path: '/login',
  })

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signInWithEmail(email.trim(), password)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo iniciar sesión.')
    } finally {
      setBusy(false)
    }
  }

  if (user) return <Navigate to="/cuenta" replace />

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ marginBottom: 22 }}>
          <LogoMark size={48} />
        </div>
        <h1>Entra a tu cuenta</h1>
        <p>
          Guarda favoritos, revisa tus consultas y compra con una experiencia más rápida. Entra con
          tu correo y contraseña.
        </p>

        {isDemo ? (
          <button type="button" className="google-btn" onClick={signIn}>
            <GoogleIcon />
            Continuar con Google
          </button>
        ) : (
          <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
            <div className="field">
              <label htmlFor="login-email">Correo electrónico</label>
              <input
                id="login-email"
                className="input"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="login-password">Contraseña</label>
              <input
                id="login-password"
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
              {busy ? 'Entrando…' : 'Entrar'}
            </button>
          </form>
        )}

        {isDemo && (
          <div className="auth-note">
            <strong>Estás en modo demostración.</strong> El botón inicia una sesión de prueba con
            una cuenta de ejemplo. Para entrar al panel de administración usa el PIN{' '}
            <strong>246810</strong>.
          </div>
        )}

        <div className="auth-divider">Qué obtienes</div>

        <ul style={{ display: 'grid', gap: 12, marginBottom: 26 }}>
          <li className="trust-item">
            <Heart aria-hidden="true" />
            <span>
              <strong>Favoritos sincronizados</strong> en tu celular y computador.
            </span>
          </li>
          <li className="trust-item">
            <MessageCircle aria-hidden="true" />
            <span>
              <strong>Historial de consultas</strong> para seguir cada conversación.
            </span>
          </li>
          <li className="trust-item">
            <ShieldCheck aria-hidden="true" />
            <span>
              <strong>Cuenta segura</strong> con sesión protegida.
            </span>
          </li>
        </ul>

        <Magnetic>
          <Link to="/catalogo" className="btn btn-ghost btn-block">
            Seguir explorando sin cuenta
          </Link>
        </Magnetic>

        <p className="field-hint" style={{ marginTop: 16, textAlign: 'center' }}>
          ¿No tienes cuenta? <Link to="/registro" className="text-link">Crea una aquí</Link>
        </p>

        <p className="field-hint" style={{ marginTop: 18, textAlign: 'center' }}>
          Al entrar aceptas que guardemos tu nombre, correo y foto de perfil para tu cuenta.
        </p>
      </div>
    </div>
  )
}
