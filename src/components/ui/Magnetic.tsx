import { useRef } from 'react'
import type { PointerEvent, ReactNode } from 'react'

interface MagneticProps {
  children: ReactNode
  strength?: number
  className?: string
}

/** Atracción sutil del botón hacia el cursor. Solo escritorio y sin movimiento reducido. */
export function Magnetic({ children, strength = 0.22, className = '' }: MagneticProps) {
  const ref = useRef<HTMLSpanElement>(null)

  function onMove(event: PointerEvent<HTMLSpanElement>) {
    const node = ref.current
    if (!node) return
    if (
      event.pointerType !== 'mouse' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const rect = node.getBoundingClientRect()
    const x = (event.clientX - (rect.left + rect.width / 2)) * strength
    const y = (event.clientY - (rect.top + rect.height / 2)) * strength
    node.style.transform = `translate3d(${x}px, ${y}px, 0)`
  }

  function reset() {
    const node = ref.current
    if (node) node.style.transform = ''
  }

  return (
    <span
      ref={ref}
      className={className}
      style={{ display: 'inline-flex', transition: 'transform .3s cubic-bezier(.22,1,.36,1)' }}
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      {children}
    </span>
  )
}
