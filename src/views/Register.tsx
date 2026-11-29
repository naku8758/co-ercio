import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { CheckCircle2, Heart, Mail, MessageCircle, ShieldCheck } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { useSeo } from '../lib/useSeo'
import { LogoMark } from '../components/ui/Logo'
import { Magnetic } from '../components/ui/Magnetic'

export function Register() {
  const { user, signUpWithEmail, settings } = useStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [needsConfirmation, setNeedsConfirmation] = useState(false)

  useSeo({
    title: `Crear cuenta · ${settings.name || 'Co-Ercio'}`,
    description: 'Crea tu cuenta para guardar favoritos y revisar tus consultas en Co-Ercio.',
    path: '/registro',
  })

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setBusy(true)
    try {
      const confirmation = await signUpWithEmail(email.trim(), password, name.trim())
      setNeedsConfirmation(confirmation)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudo crear la cuenta.')
    } finally {
      setBusy(false)
    }
  }

  if (user && !needsConfirmation) return <Navigate to="/cuenta" replace />

  if (needsConfirmation) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div style={{ marginBottom: 22 }}>
            <LogoMark size={48} />
          </div>
          <span className="section-kicker">Cuenta creada</span>
          <h1>Revisa tu correo</h1>
          <p>
            Enviamos un enlace de confirmación a <strong>{email.trim()}</strong>. Ábrelo para
            activar tu cuenta y luego entra desde aqui.
          </p>
          <div className="auth-note" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <CheckCircle2 size={18} aria-hidden="true" style={{ flex: 'none' }} />
            <span>
              Si no ves el correo, revisa la carpeta de spam o solicita uno nuevo desde el panel de
              acceso.
            </span>
          </div>
          <Magnetic>
            <Link to="/login" className="btn btn-primary btn-block" style={{ marginTop: 20 }}>
              Ir a iniciar sesión
            </Link>
          </Magnetic>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ marginBottom: 22 }}>
          <LogoMark size={48} />
        </div>
        <span className="section-kicker">Crea tu cuenta</span>
        <h1>Únete a Co-Ercio</h1>
        <p>Guarda tus favoritos y lleva el control de tus consultas desde cualquier dispositivo.</p>

        <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
          <div className="field">
            <label htmlFor="register-name">Nombre</label>
            <input
              id="register-name"
              className="input"
              type="text"
              autoComplete="name"
              placeholder="Tu nombre"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="register-email">Correo electrónico</label>
            <input
              id="register-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="tucorreo@ejemplo.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="register-password">Contraseña</label>
            <input
              id="register-password"
              className="input"
              type="password"
              autoComplete="new-password"
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <span className="field-hint">Mínimo 6 caracteres.</span>
          </div>
          <div className="field">
            <label htmlFor="register-confirm">Confirmar contraseña</label>
            <input
              id="register-confirm"
              className="input"
              type="password"
              autoComplete="new-password"
              minLength={6}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </div>
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
        </form>

        <p className="field-hint" style={{ marginTop: 16, textAlign: 'center' }}>
          ¿Ya tienes cuenta? <Link to="/login" className="text-link">Entra aquí</Link>
        </p>

        <div className="auth-divider">Tu cuenta incluye</div>
        <ul style={{ display: 'grid', gap: 12, marginBottom: 26 }}>
          <li className="trust-item">
            <Heart aria-hidden="true" />
            <span><strong>Favoritos</strong> guardados en la nube.</span>
          </li>
          <li className="trust-item">
            <MessageCircle aria-hidden="true" />
            <span><strong>Consultas</strong> con historial por WhatsApp.</span>
          </li>
          <li className="trust-item">
            <ShieldCheck aria-hidden="true" />
            <span><strong>Sesión protegida</strong> con contraseña.</span>
          </li>
        </ul>

        <div className="auth-note" style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <Mail size={18} aria-hidden="true" style={{ flex: 'none' }} />
          <span>Te enviaremos un correo para confirmar la cuenta. Revisa también tu spam.</span>
        </div>
      </div>
    </div>
  )
}
