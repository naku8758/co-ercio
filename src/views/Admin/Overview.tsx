import {
  AlertTriangle,
  ArrowRight,
  Eye,
  Image as ImageIcon,
  MessageSquare,
  Package,
  Plus,
  Settings,
  TrendingUp,
  Users,
} from 'lucide-react'
import type { AdminStats, Inquiry, Product } from '../../types'
import { CountUp } from '../../components/ui/CountUp'
import { formatDate, formatDateTime, money } from '../../lib/format'

interface OverviewProps {
  stats: AdminStats | null
  loading: boolean
  inquiries: Inquiry[]
  products: Product[]
  onGo: (section: 'productos' | 'medios' | 'consultas' | 'negocio') => void
}

export function Overview({ stats, loading, inquiries, products, onGo }: OverviewProps) {
  if (loading && !stats) {
    return (
      <div className="adm-stats">
        {Array.from({ length: 6 }).map((_, index) => (
          <div className="skeleton" key={index} style={{ height: 116, borderRadius: 18 }} />
        ))}
      </div>
    )
  }

  const top = (stats?.top_products ?? [])
    .slice()
    .sort((a, b) => b.views - a.views)
    .slice(0, 5)
  const maxViews = Math.max(1, ...top.map((item) => item.views))
  const recent = (stats?.recent_inquiries ?? inquiries).slice(0, 4)
  const lowStock = products
    .filter((product) => product.active && (product.quantity ?? 0) <= 3)
    .sort((a, b) => (a.quantity ?? 0) - (b.quantity ?? 0))
    .slice(0, 5)

  const cards = [
    {
      label: 'Productos activos',
      value: stats?.active ?? 0,
      hint: `${stats?.products ?? 0} en total`,
      icon: Package,
      tone: 'blue',
    },
    {
      label: 'Agotados',
      value: stats?.out_of_stock ?? 0,
      hint: 'Revisa reposición',
      icon: AlertTriangle,
      tone: 'red',
    },
    {
      label: 'Stock bajo',
      value: stats?.low_stock ?? 0,
      hint: '3 unidades o menos',
      icon: TrendingUp,
      tone: 'amber',
    },
    {
      label: 'Consultas nuevas',
      value: stats?.inquiries_new ?? 0,
      hint: `${stats?.inquiries_total ?? 0} en total`,
      icon: MessageSquare,
      tone: 'green',
    },
    {
      label: 'Usuarios registrados',
      value: stats?.users ?? 0,
      hint: 'Cuentas con Google',
      icon: Users,
      tone: 'blue',
    },
    {
      label: 'Vistas acumuladas',
      value: stats?.views ?? 0,
      hint: 'En fichas de producto',
      icon: Eye,
      tone: 'neutral',
    },
  ]

  return (
    <div className="adm-stack">
      <div className="adm-stats">
        {cards.map(({ label, value, hint, icon: Icon, tone }) => (
          <article className="adm-stat" key={label} data-tone={tone}>
            <span className="adm-stat-icon">
              <Icon aria-hidden="true" />
            </span>
            <div>
              <span className="adm-stat-label">{label}</span>
              <strong>
                <CountUp value={value} />
              </strong>
              <span className="adm-stat-hint">{hint}</span>
            </div>
          </article>
        ))}
      </div>

      <div className="adm-grid-2">
        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2>Productos más vistos</h2>
              <p>Conteo anónimo de visitas a cada ficha.</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onGo('productos')}>
              Ver productos <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
          {top.length === 0 ? (
            <p className="adm-empty">Todavía no hay vistas registradas.</p>
          ) : (
            <div className="adm-bars">
              {top.map((item) => (
                <div className="adm-bar-row" key={item.slug}>
                  <span className="adm-bar-name">{item.name}</span>
                  <div className="adm-bar-track">
                    <span
                      className="adm-bar-fill"
                      style={{ width: `${Math.max(4, (item.views / maxViews) * 100)}%` }}
                    />
                  </div>
                  <span className="adm-bar-value">{item.views}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2>Consultas recientes</h2>
              <p>Mensajes que llegan desde el catálogo.</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onGo('consultas')}>
              Ver todas <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
          {recent.length === 0 ? (
            <p className="adm-empty">No hay consultas por ahora.</p>
          ) : (
            <ul className="adm-recent">
              {recent.map((inquiry) => (
                <li key={inquiry.id}>
                  <div>
                    <strong>{inquiry.name}</strong>
                    <span>{inquiry.products?.name || 'Consulta general'}</span>
                  </div>
                  <div className="adm-recent-meta">
                    <span className={`badge ${inquiry.status === 'nueva' ? 'badge-new' : 'badge-success'}`}>
                      {inquiry.status}
                    </span>
                    <span className="field-hint">{formatDate(inquiry.created_at)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="adm-grid-2">
        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2>Alertas de inventario</h2>
              <p>Productos activos con 3 unidades o menos.</p>
            </div>
          </div>
          {lowStock.length === 0 ? (
            <p className="adm-empty">Todo el inventario está por encima de 3 unidades.</p>
          ) : (
            <ul className="adm-alert-list">
              {lowStock.map((product) => (
                <li key={product.id}>
                  <div>
                    <strong>{product.name}</strong>
                    <span>{product.category}</span>
                  </div>
                  <span className={`badge ${(product.quantity ?? 0) <= 0 ? 'badge-danger' : 'badge-low'}`}>
                    {(product.quantity ?? 0) <= 0 ? 'Agotado' : `${product.quantity} unidades`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2>Acciones rápidas</h2>
              <p>Lo que más se usa en el día a día.</p>
            </div>
          </div>
          <div className="adm-quick">
            <button type="button" className="adm-quick-item" onClick={() => onGo('productos')}>
              <span className="adm-stat-icon" data-tone="blue">
                <Plus aria-hidden="true" />
              </span>
              <div>
                <strong>Agregar producto</strong>
                <span>Nombre, precio, fotos y stock.</span>
              </div>
              <ArrowRight aria-hidden="true" />
            </button>
            <button type="button" className="adm-quick-item" onClick={() => onGo('medios')}>
              <span className="adm-stat-icon" data-tone="amber">
                <ImageIcon aria-hidden="true" />
              </span>
              <div>
                <strong>Subir fotos</strong>
                <span>Se comprimen antes de subir.</span>
              </div>
              <ArrowRight aria-hidden="true" />
            </button>
            <button type="button" className="adm-quick-item" onClick={() => onGo('negocio')}>
              <span className="adm-stat-icon" data-tone="green">
                <Settings aria-hidden="true" />
              </span>
              <div>
                <strong>Editar el negocio</strong>
                <span>WhatsApp, redes, logo y banners.</span>
              </div>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
          <div className="adm-mini-summary">
            <div>
              <span>Valor del catálogo activo</span>
              <strong>
                {money(
                  products
                    .filter((product) => product.active)
                    .reduce((sum, product) => sum + (product.price ?? 0), 0),
                )}
              </strong>
            </div>
            <div>
              <span>Última actualización</span>
              <strong>
                {products[0]?.updated_at ? formatDateTime(products[0].updated_at) : '—'}
              </strong>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
