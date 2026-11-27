import { useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Copy,
  FileQuestion,
  HardDrive,
  Image as ImageIcon,
  Trash2,
  Upload,
  Video,
} from 'lucide-react'
import { api } from '../../lib/backend'
import type { MediaItem, Product } from '../../types'
import { useToast } from '../../context/ToastContext'
import { formatDate } from '../../lib/format'
import { humanSize } from '../../lib/image'
import { Modal } from '../../components/ui/Modal'

type Filter = 'all' | 'image' | 'video' | 'orphan'

interface MediaProps {
  media: MediaItem[]
  products: Product[]
  onRefresh: () => Promise<void>
}

export function Media({ media, products, onRefresh }: MediaProps) {
  const { toast } = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [pendingDelete, setPendingDelete] = useState<MediaItem | null>(null)
  const [orphanConfirm, setOrphanConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const used = useMemo(() => {
    const set = new Set<string>()
    for (const product of products) {
      for (const url of product.images) set.add(url)
      for (const url of product.videos) set.add(url)
    }
    return set
  }, [products])

  const orphans = media.filter((item) => !used.has(item.url))
  const shown = media.filter((item) => {
    if (filter === 'orphan') return !used.has(item.url)
    if (filter === 'image') return item.type === 'image'
    if (filter === 'video') return item.type === 'video'
    return true
  })
  const totalSize = media.reduce((sum, item) => sum + item.size, 0)

  async function uploadFiles(files: FileList | File[]) {
    const list = Array.from(files)
    if (!list.length) return
    setUploading({ done: 0, total: list.length })
    let ok = 0
    for (const [index, file] of list.entries()) {
      try {
        await api.uploadMedia(file)
        ok += 1
      } catch (error) {
        toast(
          `${file.name}: ${error instanceof Error ? error.message : 'no se pudo subir'}`,
          'error',
        )
      }
      setUploading({ done: index + 1, total: list.length })
    }
    setUploading(null)
    await onRefresh()
    if (ok) toast(`${ok} ${ok === 1 ? 'archivo subido' : 'archivos subidos'}.`)
  }

  async function copyUrl(item: MediaItem) {
    try {
      await navigator.clipboard.writeText(item.url)
      toast('URL copiada. Pégala en el campo de fotos de un producto.', 'info')
    } catch {
      toast('No se pudo copiar la URL.', 'error')
    }
  }

  async function remove() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await api.deleteMedia(pendingDelete.path)
      setPendingDelete(null)
      await onRefresh()
      toast('Archivo borrado.')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo borrar el archivo.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  async function removeOrphans() {
    setDeleting(true)
    try {
      for (const item of orphans) await api.deleteMedia(item.path)
      setOrphanConfirm(false)
      await onRefresh()
      toast(`${orphans.length} archivos huérfanos borrados.`)
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudieron borrar los huérfanos.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="adm-stack">
      <div className="adm-media-summary">
        <div>
          <span className="adm-stat-icon" data-tone="blue">
            <HardDrive aria-hidden="true" />
          </span>
          <div>
            <strong>{media.length} archivos</strong>
            <span>{humanSize(totalSize)} en Storage</span>
          </div>
        </div>
        <div>
          <span className="adm-stat-icon" data-tone="amber">
            <FileQuestion aria-hidden="true" />
          </span>
          <div>
            <strong>{orphans.length} sin usar</strong>
            <span>No aparecen en ningún producto</span>
          </div>
        </div>
        {orphans.length > 0 && (
          <button
            type="button"
            className="btn btn-danger-soft btn-sm"
            onClick={() => setOrphanConfirm(true)}
          >
            <Trash2 aria-hidden="true" />
            Borrar huérfanos
          </button>
        )}
      </div>

      <div
        className={`adm-dropzone ${dragOver ? 'is-over' : ''}`}
        onDragOver={(event) => {
          event.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragOver(false)
          void uploadFiles(event.dataTransfer.files)
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        aria-label="Subir fotos o videos"
      >
        <span className="adm-drop-icon">
          <Upload aria-hidden="true" />
        </span>
        <strong>Arrastra fotos o videos aquí</strong>
        <span>o haz clic para elegirlos. Las imágenes se comprimen a WebP antes de subir.</span>
        <span className="field-hint">Imágenes hasta 8 MB · Videos hasta 25 MB</span>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,video/*"
          className="sr-only"
          onChange={(event) => {
            if (event.target.files) void uploadFiles(event.target.files)
            event.target.value = ''
          }}
          aria-label="Seleccionar archivos"
        />
      </div>

      {uploading && (
        <div className="adm-upload-progress">
          <div className="adm-progress" role="progressbar" aria-valuemin={0} aria-valuemax={uploading.total} aria-valuenow={uploading.done}>
            <span style={{ width: `${(uploading.done / Math.max(1, uploading.total)) * 100}%` }} />
          </div>
          <span>
            Subiendo {uploading.done} de {uploading.total}…
          </span>
        </div>
      )}

      <div className="adm-toolbar">
        <div className="chips" style={{ margin: 0 }}>
          {(
            [
              ['all', 'Todos'],
              ['image', 'Imágenes'],
              ['video', 'Videos'],
              ['orphan', 'Sin usar'],
            ] as Array<[Filter, string]>
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`chip ${filter === value ? 'is-active' : ''}`}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="adm-empty">
          <ImageIcon size={30} aria-hidden="true" />
          <h3>No hay archivos en esta vista</h3>
          <p>Sube fotos o videos para usarlos en las fichas de producto.</p>
        </div>
      ) : (
        <div className="adm-media-grid">
          {shown.map((item) => {
            const orphan = !used.has(item.url)
            return (
              <article className="adm-media-card" key={item.path}>
                <div className="adm-media-preview">
                  {item.type === 'image' ? (
                    <img src={item.url} alt={item.name} loading="lazy" />
                  ) : item.type === 'video' ? (
                    <video src={item.url} muted playsInline preload="metadata" />
                  ) : (
                    <FileQuestion aria-hidden="true" />
                  )}
                  {orphan && (
                    <span className="badge badge-low" style={{ position: 'absolute', top: 8, left: 8 }}>
                      Sin usar
                    </span>
                  )}
                </div>
                <div className="adm-media-body">
                  <strong title={item.name}>{item.name}</strong>
                  <span>
                    {item.type === 'image' ? (
                      <ImageIcon size={12} aria-hidden="true" />
                    ) : (
                      <Video size={12} aria-hidden="true" />
                    )}
                    {humanSize(item.size)}
                    {item.created_at ? ` · ${formatDate(item.created_at)}` : ''}
                  </span>
                  <div className="adm-media-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => copyUrl(item)}
                      aria-label={`Copiar URL de ${item.name}`}
                    >
                      <Copy aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-btn adm-danger"
                      onClick={() => setPendingDelete(item)}
                      aria-label={`Borrar ${item.name}`}
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <p className="field-hint">
        El bucket <code>media</code> es público para lectura (las fotos se muestran en el catálogo)
        pero solo un administrador puede subir o borrar. Las URLs se pueden pegar en el formulario
        de producto.
      </p>

      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Borrar archivo"
        description="Si está en uso, el producto mostrará la imagen de respaldo."
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setPendingDelete(null)}>
              Cancelar
            </button>
            <button type="button" className="btn btn-danger" onClick={remove} disabled={deleting}>
              <Trash2 aria-hidden="true" />
              {deleting ? 'Borrando…' : 'Borrar archivo'}
            </button>
          </>
        }
      >
        <p>
          ¿Borrar <strong>{pendingDelete?.name}</strong>? Esta acción libera espacio en Storage y no
          se puede deshacer.
        </p>
      </Modal>

      <Modal
        open={orphanConfirm}
        onClose={() => setOrphanConfirm(false)}
        title="Borrar archivos huérfanos"
        description="Archivos que no están referenciados por ningún producto."
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setOrphanConfirm(false)}>
              Cancelar
            </button>
            <button type="button" className="btn btn-danger" onClick={removeOrphans} disabled={deleting}>
              {deleting ? 'Borrando…' : `Borrar ${orphans.length} archivos`}
            </button>
          </>
        }
      >
        <p style={{ display: 'flex', gap: 10 }}>
          <AlertTriangle size={20} aria-hidden="true" style={{ flex: 'none', color: 'var(--warning)' }} />
          <span>
            Se borrarán {orphans.length} archivos que no aparecen en ningún producto. Revisa que no
            los estés usando en banners o en otro sitio antes de continuar.
          </span>
        </p>
      </Modal>
    </div>
  )
}
