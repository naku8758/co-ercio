import { Link } from 'react-router-dom'
import { useStore } from '../../context/StoreContext'

export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    <span className="brand-mark" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none" role="presentation">
        <path
          d="M8.5 12.4h15l-1.3 12.1a3.2 3.2 0 0 1-3.2 2.9h-6a3.2 3.2 0 0 1-3.2-2.9L8.5 12.4Z"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M12.3 12.4V9.9a3.7 3.7 0 0 1 7.4 0v2.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="16" cy="19.2" r="2.4" fill="#FFD166" />
      </svg>
    </span>
  )
}

export function Logo({ linked = true }: { linked?: boolean }) {
  const { settings } = useStore()
  const content = (
    <>
      {settings.logo_url ? (
        <img
          src={settings.logo_url}
          alt=""
          className="brand-mark"
          style={{ objectFit: 'cover', padding: 0, background: 'transparent' }}
        />
      ) : (
        <LogoMark />
      )}
      <span className="brand-word">
        <strong>{settings.name || 'Co-Ercio'}</strong>
        <span>JFG Suministros</span>
      </span>
    </>
  )
  if (!linked) return <span className="brand">{content}</span>
  return (
    <Link to="/" className="brand" aria-label={`${settings.name || 'Co-Ercio'}, ir al inicio`}>
      {content}
    </Link>
  )
}
