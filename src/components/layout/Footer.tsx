import { Link } from 'react-router-dom'
import { Clock, Facebook, Instagram, Mail, MapPin, MessageCircle, Music2 } from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import { Logo } from '../ui/Logo'
import { whatsappLink } from '../../lib/format'

function isHttps(url: string): boolean {
  return /^https:\/\//i.test(url.trim())
}

export function Footer() {
  const { settings, categories, isDemo } = useStore()
  const year = new Date().getFullYear()
  const wa = whatsappLink(
    settings.whatsapp,
    'Hola, quiero información sobre los productos de Co-Ercio.',
  )

  const socials = [
    { href: settings.instagram, label: 'Instagram', Icon: Instagram },
    { href: settings.facebook, label: 'Facebook', Icon: Facebook },
    { href: settings.tiktok, label: 'TikTok', Icon: Music2 },
  ].filter((social) => isHttps(social.href))

  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-top">
          <div className="footer-brand">
            <Logo linked={false} />
            <p>
              {settings.about ||
                'Catálogo de productos de JFG Suministros y SAS. Compra fácil, guarda tus favoritos y coordina todo por WhatsApp.'}
            </p>
            <div className="footer-social">
              {socials.map(({ href, label, Icon }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                  <Icon aria-hidden="true" />
                </a>
              ))}
              {settings.whatsapp && (
                <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                  <MessageCircle aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <div className="footer-col">
            <h3>Catálogo</h3>
            <ul>
              <li>
                <Link to="/catalogo">Todos los productos</Link>
              </li>
              {categories.slice(0, 5).map((category) => (
                <li key={category.name}>
                  <Link to={`/catalogo?cat=${encodeURIComponent(category.name)}`}>
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h3>Tu cuenta</h3>
            <ul>
              <li>
                <Link to="/favoritos">Mis favoritos</Link>
              </li>
              <li>
                <Link to="/cuenta">Mi cuenta</Link>
              </li>
              <li>
                <Link to="/#como-funciona">Cómo comprar</Link>
              </li>
              <li>
                <Link to="/admin">Panel del negocio</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Contacto</h3>
            <ul>
              {settings.whatsapp && (
                <li>
                  <a href={wa} target="_blank" rel="noopener noreferrer">
                    WhatsApp directo
                  </a>
                </li>
              )}
              {settings.email && (
                <li>
                  <a href={`mailto:${settings.email}`}>
                    <Mail size={13} style={{ display: 'inline', marginRight: 6 }} aria-hidden="true" />
                    {settings.email}
                  </a>
                </li>
              )}
              <li>
                <p>
                  <MapPin size={13} style={{ display: 'inline', marginRight: 6 }} aria-hidden="true" />
                  {settings.address || 'Suba, Bogotá'}
                </p>
              </li>
              {settings.hours && (
                <li>
                  <p>
                    <Clock size={13} style={{ display: 'inline', marginRight: 6 }} aria-hidden="true" />
                    {settings.hours}
                  </p>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {year} Co-Ercio · una marca de JFG Suministros y SAS. Hecho en Colombia.
          </span>
          <span className="footer-legal">
            {isDemo && <span>Modo demostración con datos de ejemplo</span>}
            <Link to="/catalogo">Catálogo</Link>
            <a href={wa} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
          </span>
        </div>
      </div>
    </footer>
  )
}
