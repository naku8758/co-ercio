import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { useSeo } from '../lib/useSeo'

export function NotFound() {
  useSeo({
    title: 'Página no encontrada · Co-Ercio',
    description: 'La página que buscas no existe o cambió de dirección.',
    path: '/404',
  })

  return (
    <div className="not-found">
      <div>
        <div className="code" aria-hidden="true">
          404
        </div>
        <h1>Esta página no está en el catálogo</h1>
        <p>
          Puede que el enlace haya cambiado o que el producto ya no esté disponible. Vuelve al
          catálogo y sigue explorando.
        </p>
        <Link to="/catalogo" className="btn btn-primary">
          <Compass aria-hidden="true" />
          Ir al catálogo
        </Link>
      </div>
    </div>
  )
}
