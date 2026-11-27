import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Mail, MessageCircle, MessageSquare, RotateCcw } from 'lucide-react'
import { api } from '../../lib/backend'
import type { Inquiry } from '../../types'
import { useToast } from '../../context/ToastContext'
import { formatDateTime } from '../../lib/format'

type Filter = 'todas' | 'nueva' | 'atendida'

export function Inquiries({
  inquiries,
  onRefresh,
}: {
  inquiries: Inquiry[]
  onRefresh: () => Promise<void>
}) {
  const { toast } = useToast()
  const [filter, setFilter] = useState<Filter>('todas')
  const [busy, setBusy] = useState<string | null>(null)

  const counts = {
    todas: inquiries.length,
    nueva: inquiries.filter((inquiry) => inquiry.status === 'nueva').length,
    atendida: inquiries.filter((inquiry) => inquiry.status === 'atendida').length,
  }

  const shown = inquiries.filter((inquiry) => filter === 'todas' || inquiry.status === filter)

  async function setStatus(inquiry: Inquiry, status: Inquiry['status']) {
    setBusy(inquiry.id)
    try {
      await api.updateInquiry(inquiry.id, status)
      await onRefresh()
      toast(status === 'atendida' ? 'Consulta marcada como atendida.' : 'Consulta reabierta.')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo actualizar la consulta.', 'error')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="adm-stack">
      <div className="tabs" role="tablist" aria-label="Filtrar consultas">
        {(
          [
            ['todas', 'Todas'],
            ['nueva', 'Nuevas'],
            ['atendida', 'Atendidas'],
          ] as Array<[Filter, string]>
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={filter === value}
            className={`tab ${filter === value ? 'is-active' : ''}`}
            onClick={() => setFilter(value)}
          >
            {label} <span className="count">{counts[value]}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="adm-empty">
          <MessageSquare size={30} aria-hidden="true" />
          <h3>No hay consultas en esta vista</h3>
          <p>
            Cuando un cliente envíe una pregunta desde una ficha de producto aparecerá aquí. También
            puedes recibir mensajes directos por WhatsApp.
          </p>
        </div>
      ) : (
        <div className="adm-inquiry-list">
          {shown.map((inquiry) => {
            const isEmail = inquiry.contact.includes('@')
            const phone = inquiry.contact.replace(/\D/g, '')
            return (
              <article className="adm-inquiry" key={inquiry.id}>
                <div className="adm-inquiry-head">
                  <div>
                    <strong>{inquiry.name}</strong>
                    <span className="field-hint">
                      {formatDateTime(inquiry.created_at)} · {inquiry.contact}
                    </span>
                  </div>
                  <span className={`badge ${inquiry.status === 'nueva' ? 'badge-new' : 'badge-success'}`}>
                    {inquiry.status}
                  </span>
                </div>

                {inquiry.products && (
                  <Link
                    to={`/producto/${inquiry.products.slug}`}
                    className="text-link"
                    style={{ fontSize: '0.85rem' }}
                  >
                    Sobre: {inquiry.products.name}
                  </Link>
                )}

                <p className="adm-inquiry-message">{inquiry.message}</p>

                <div className="adm-inquiry-actions">
                  {isEmail ? (
                    <a
                      className="btn btn-ghost btn-sm"
                      href={`mailto:${inquiry.contact}?subject=${encodeURIComponent(
                        `Respuesta de Co-Ercio${inquiry.products ? ` sobre ${inquiry.products.name}` : ''}`,
                      )}`}
                    >
                      <Mail aria-hidden="true" />
                      Responder por correo
                    </a>
                  ) : (
                    <a
                      className="btn btn-ghost btn-sm"
                      href={`https://wa.me/${phone}?text=${encodeURIComponent(
                        `Hola ${inquiry.name}, te escribimos de Co-Ercio por tu consulta.`,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle aria-hidden="true" />
                      Responder por WhatsApp
                    </a>
                  )}
                  {inquiry.status === 'nueva' ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => setStatus(inquiry, 'atendida')}
                      disabled={busy === inquiry.id}
                    >
                      <Check aria-hidden="true" />
                      Marcar atendida
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setStatus(inquiry, 'nueva')}
                      disabled={busy === inquiry.id}
                    >
                      <RotateCcw aria-hidden="true" />
                      Reabrir
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
