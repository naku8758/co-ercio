import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Image as ImageIcon, Plus, Save, Trash2, Upload, Video } from 'lucide-react'
import { api } from '../../lib/backend'
import type { Banner, SiteSettings } from '../../types'
import { useToast } from '../../context/ToastContext'

export function Business({
  settings,
  onSaved,
}: {
  settings: SiteSettings
  onSaved: () => Promise<void>
}) {
  const { toast } = useToast()
  const [form, setForm] = useState<SiteSettings>(settings)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<string | null>(null)

  useEffect(() => {
    setForm(settings)
  }, [settings])

  function set<K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function upload(field: 'logo_url' | 'hero_video_url' | 'hero_poster_url', file: File | undefined) {
    if (!file) return
    setUploading(field)
    try {
      const item = await api.uploadMedia(file)
      set(field, item.url)
      toast('Archivo subido. Recuerda guardar los cambios.', 'info')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo subir el archivo.', 'error')
    } finally {
      setUploading(null)
    }
  }

  function updateBanner(index: number, patch: Partial<Banner>) {
    set(
      'banners',
      form.banners.map((banner, position) => (position === index ? { ...banner, ...patch } : banner)),
    )
  }

  function addBanner() {
    if (form.banners.length >= 3) {
      toast('Puedes tener hasta 3 banners activos.', 'info')
      return
    }
    set('banners', [...form.banners, { title: '', text: '', href: '', image: '' }])
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!form.name.trim()) {
      toast('El nombre del negocio es obligatorio.', 'error')
      return
    }
    setSaving(true)
    try {
      await api.updateSettings({
        ...form,
        name: form.name.trim(),
        tagline: form.tagline.trim(),
        about: form.about.trim(),
        whatsapp: form.whatsapp.replace(/[^\d]/g, ''),
        email: form.email.trim(),
        banners: form.banners
          .filter((banner) => banner.title.trim() || banner.text.trim())
          .map((banner) => ({
            ...banner,
            title: banner.title.trim(),
            text: banner.text.trim(),
            href: banner.href.trim(),
            image: banner.image?.trim() || undefined,
          })),
      })
      await onSaved()
      toast('Datos del negocio guardados.')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudieron guardar los cambios.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="adm-stack">
      <section className="adm-card">
        <div className="adm-card-head">
          <div>
            <h2>Identidad</h2>
            <p>Así se muestra la marca en el encabezado, el pie y las pestañas.</p>
          </div>
        </div>
        <div className="adm-form-grid">
          <div className="field">
            <label htmlFor="biz-name">Nombre del negocio</label>
            <input
              id="biz-name"
              className="input"
              value={form.name}
              onChange={(event) => set('name', event.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="biz-tagline">Frase corta</label>
            <input
              id="biz-tagline"
              className="input"
              value={form.tagline}
              onChange={(event) => set('tagline', event.target.value)}
            />
          </div>
          <div className="field field-full">
            <label htmlFor="biz-about">Texto de inicio</label>
            <textarea
              id="biz-about"
              className="textarea"
              value={form.about}
              onChange={(event) => set('about', event.target.value)}
              rows={4}
            />
            <span className="field-hint">
              Aparece en el hero y en el pie. Cuenta qué vendes y cómo comprar en 2 o 3 frases.
            </span>
          </div>
          <div className="field field-full">
            <label htmlFor="biz-logo">Logo (URL de imagen o SVG)</label>
            <div className="adm-url-row">
              <input
                id="biz-logo"
                className="input"
                value={form.logo_url}
                onChange={(event) => set('logo_url', event.target.value)}
                placeholder="https://…/logo.svg"
              />
              <label className="btn btn-ghost btn-sm">
                <Upload aria-hidden="true" />
                {uploading === 'logo_url' ? 'Subiendo…' : 'Subir'}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => void upload('logo_url', event.target.files?.[0])}
                />
              </label>
            </div>
            {form.logo_url ? (
              <div className="adm-logo-preview">
                <img src={form.logo_url} alt="Vista previa del logo" />
                <button
                  type="button"
                  className="text-link"
                  onClick={() => set('logo_url', '')}
                  style={{ background: 'none' }}
                >
                  Quitar logo
                </button>
              </div>
            ) : (
              <span className="field-hint">
                Si lo dejas vacío se usa el monograma de Co-Ercio. Un SVG con fondo transparente
                funciona mejor.
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="adm-card">
        <div className="adm-card-head">
          <div>
            <h2>Contacto</h2>
            <p>Los datos que ve el cliente antes de pedir.</p>
          </div>
        </div>
        <div className="adm-form-grid">
          <div className="field">
            <label htmlFor="biz-wa">WhatsApp</label>
            <input
              id="biz-wa"
              className="input"
              value={form.whatsapp}
              onChange={(event) => set('whatsapp', event.target.value)}
              placeholder="573001234567"
              inputMode="tel"
            />
            <span className="field-hint">Con indicativo 57, sin + ni espacios.</span>
          </div>
          <div className="field">
            <label htmlFor="biz-email">Correo de contacto</label>
            <input
              id="biz-email"
              className="input"
              type="email"
              value={form.email}
              onChange={(event) => set('email', event.target.value)}
              placeholder="hola@co-ercio.example"
            />
          </div>
          <div className="field">
            <label htmlFor="biz-address">Ciudad o zona</label>
            <input
              id="biz-address"
              className="input"
              value={form.address}
              onChange={(event) => set('address', event.target.value)}
              placeholder="Suba, Bogotá"
            />
          </div>
          <div className="field">
            <label htmlFor="biz-hours">Horario de atención</label>
            <input
              id="biz-hours"
              className="input"
              value={form.hours}
              onChange={(event) => set('hours', event.target.value)}
              placeholder="Lun a Sáb · 9:00 a 18:00"
            />
          </div>
          <div className="field field-full">
            <label htmlFor="biz-announcement">Aviso de la barra superior</label>
            <input
              id="biz-announcement"
              className="input"
              value={form.announcement}
              onChange={(event) => set('announcement', event.target.value)}
              placeholder="Atención directa por WhatsApp · Precios en COP"
            />
          </div>
        </div>
      </section>

      <section className="adm-card">
        <div className="adm-card-head">
          <div>
            <h2>Redes y tienda</h2>
            <p>Solo se muestran los enlaces que empiecen por https://.</p>
          </div>
        </div>
        <div className="adm-form-grid">
          {(
            [
              ['facebook', 'Facebook', 'https://facebook.com/…'],
              ['instagram', 'Instagram', 'https://instagram.com/…'],
              ['tiktok', 'TikTok', 'https://tiktok.com/@…'],
              ['store', 'Tienda virtual', 'https://…'],
            ] as Array<[keyof SiteSettings, string, string]>
          ).map(([key, label, placeholder]) => (
            <div className="field" key={key}>
              <label htmlFor={`biz-${key}`}>{label}</label>
              <input
                id={`biz-${key}`}
                className="input"
                value={String(form[key] ?? '')}
                onChange={(event) => set(key, event.target.value as never)}
                placeholder={placeholder}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="adm-card">
        <div className="adm-card-head">
          <div>
            <h2>Video y portada de inicio</h2>
            <p>El video se reproduce en loop, sin sonido y se pausa si el usuario prefiere menos movimiento.</p>
          </div>
        </div>
        <div className="adm-form-grid">
          <div className="field field-full">
            <label htmlFor="biz-video">
              <Video size={14} aria-hidden="true" /> Video de fondo (MP4 o WebM, máx. 25 MB)
            </label>
            <div className="adm-url-row">
              <input
                id="biz-video"
                className="input"
                value={form.hero_video_url}
                onChange={(event) => set('hero_video_url', event.target.value)}
                placeholder="https://…/video.mp4"
              />
              <label className="btn btn-ghost btn-sm">
                <Upload aria-hidden="true" />
                {uploading === 'hero_video_url' ? 'Subiendo…' : 'Subir'}
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  className="sr-only"
                  onChange={(event) => void upload('hero_video_url', event.target.files?.[0])}
                />
              </label>
            </div>
            <span className="field-hint">
              Recomendado: 1920×1080, 8–12 segundos, sin audio, menos de 4 MB para móvil.
            </span>
          </div>
          <div className="field field-full">
            <label htmlFor="biz-poster">
              <ImageIcon size={14} aria-hidden="true" /> Imagen de portada (poster)
            </label>
            <div className="adm-url-row">
              <input
                id="biz-poster"
                className="input"
                value={form.hero_poster_url}
                onChange={(event) => set('hero_poster_url', event.target.value)}
                placeholder="https://…/portada.jpg"
              />
              <label className="btn btn-ghost btn-sm">
                <Upload aria-hidden="true" />
                {uploading === 'hero_poster_url' ? 'Subiendo…' : 'Subir'}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => void upload('hero_poster_url', event.target.files?.[0])}
                />
              </label>
            </div>
            {form.hero_poster_url && (
              <img
                src={form.hero_poster_url}
                alt="Vista previa de la portada"
                style={{ marginTop: 10, maxHeight: 140, borderRadius: 12, objectFit: 'cover' }}
              />
            )}
          </div>
        </div>
      </section>

      <section className="adm-card">
        <div className="adm-card-head">
          <div>
            <h2>Banners de inicio</h2>
            <p>Hasta 3 avisos promocionales debajo del hero.</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={addBanner}>
            <Plus aria-hidden="true" />
            Añadir banner
          </button>
        </div>
        {form.banners.length === 0 ? (
          <p className="adm-empty">No hay banners activos. El inicio se muestra sin promociones.</p>
        ) : (
          <div className="adm-banner-list">
            {form.banners.map((banner, index) => (
              <div className="adm-banner-row" key={index}>
                <div className="adm-form-grid">
                  <div className="field">
                    <label htmlFor={`banner-title-${index}`}>Título</label>
                    <input
                      id={`banner-title-${index}`}
                      className="input"
                      value={banner.title}
                      onChange={(event) => updateBanner(index, { title: event.target.value })}
                      placeholder="Envío coordinado"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor={`banner-href-${index}`}>Enlace</label>
                    <input
                      id={`banner-href-${index}`}
                      className="input"
                      value={banner.href}
                      onChange={(event) => updateBanner(index, { href: event.target.value })}
                      placeholder="/catalogo?cat=Hogar"
                    />
                  </div>
                  <div className="field field-full">
                    <label htmlFor={`banner-text-${index}`}>Texto</label>
                    <input
                      id={`banner-text-${index}`}
                      className="input"
                      value={banner.text}
                      onChange={(event) => updateBanner(index, { text: event.target.value })}
                      placeholder="Pide por WhatsApp y coordinamos la entrega contigo."
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn adm-danger"
                  onClick={() =>
                    set(
                      'banners',
                      form.banners.filter((_, position) => position !== index),
                    )
                  }
                  aria-label="Quitar banner"
                >
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="adm-form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Save aria-hidden="true" />
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  )
}
