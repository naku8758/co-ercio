import { PackageSearch } from 'lucide-react'

export function PageFallback() {
  return (
    <div
      className="wrap"
      style={{
        minHeight: '60vh',
        display: 'grid',
        placeItems: 'center',
        gap: 14,
        color: 'var(--muted)',
      }}
      role="status"
      aria-live="polite"
    >
      <div style={{ display: 'grid', justifyItems: 'center', gap: 12 }}>
        <span
          style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: 'var(--blue-50)',
            color: 'var(--blue-600)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <PackageSearch size={24} aria-hidden="true" />
        </span>
        <span style={{ fontSize: '0.9rem' }}>Cargando…</span>
      </div>
    </div>
  )
}
