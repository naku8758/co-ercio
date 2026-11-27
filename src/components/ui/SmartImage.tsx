import { useEffect, useRef, useState } from 'react'
import { srcSet } from '../../lib/format'

interface SmartImageProps {
  src: string
  alt: string
  className?: string
  sizes?: string
  eager?: boolean
  width?: number
  height?: number
}

const FALLBACK =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#eef1f6"/><g fill="none" stroke="#9db0c4" stroke-width="10" stroke-linejoin="round"><path d="M120 160h160l-14 150a34 34 0 0 1-34 30h-64a34 34 0 0 1-34-30l-14-150Z"/><path d="M158 160v-30a42 42 0 0 1 84 0v30" stroke-linecap="round"/></g></svg>`,
  )

export function SmartImage({
  src,
  alt,
  className,
  sizes = '(max-width: 680px) 50vw, (max-width: 1100px) 33vw, 25vw',
  eager = false,
  width,
  height,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false)
  const ref = useRef<HTMLImageElement>(null)

  useEffect(() => {
    setFailed(false)
  }, [src])

  return (
    <img
      ref={ref}
      src={failed || !src ? FALLBACK : src}
      srcSet={failed ? undefined : srcSet(src)}
      sizes={sizes}
      alt={alt}
      className={className}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={eager ? 'high' : 'auto'}
      onError={() => setFailed(true)}
    />
  )
}
