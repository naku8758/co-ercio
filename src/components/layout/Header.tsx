import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Heart,
  LayoutDashboard,
  Menu,
  MessageCircle,
  Moon,
  Search,
  Sun,
  User,
  X,
} from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import { Logo } from '../ui/Logo'
import { whatsappLink } from '../../lib/format'
import { CategoryIcon } from '../ui/CategoryIcon'

export function Header() {
  const { settings, user, favorites, admin, theme, toggleTheme, isDemo, categories } = useStore()
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!menuOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  function submit(event: FormEvent) {
    event.preventDefault()
    const term = query.trim()
    navigate(term ? `/catalogo?q=${encodeURIComponent(term)}` : '/catalogo')
    setMenuOpen(false)
  }

  const accountHref = user ? '/cuenta' : '/login'
  const waHref = whatsappLink(
    settings.whatsapp,
    'Hola, quiero recibir información del catálogo de Co-Ercio.',
  )

  return (
    <>
      <div className="topbar">
        <div className="wrap topbar-inner">
          <span className="dot" aria-hidden="true" />
          <span>
            <strong>{settings.announcement || 'Atención directa por WhatsApp'}</strong>
            <span className="hide-mobile"> · Precios en COP</span>
          </span>
          <span className="hide-mobile" aria-hidden="true">
            ·
          </span>
          <a href={waHref} target="_blank" rel="noopener noreferrer" className="hide-mobile">
            Escríbenos
          </a>
        </div>
      </div>

      <header className="site-header">
        <div className="wrap header-inner">
          <Logo />

          <nav className="main-nav" aria-label="Navegación principal">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
            >
              Inicio
            </NavLink>
            <NavLink
              to="/catalogo"
              className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
            >
              Catálogo
            </NavLink>
            <Link to="/catalogo#categorias" className="nav-link">
              Categorías
            </Link>
            <Link to="/#como-funciona" className="nav-link">
              Cómo funciona
            </Link>
          </nav>

          <form className="header-search" role="search" onSubmit={submit}>
            <div className="search-field">
              <Search aria-hidden="true" />
              <input
                className="input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar productos…"
                aria-label="Buscar productos"
              />
            </div>
          </form>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'}
            >
              {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </button>

            <Link
              to="/favoritos"
              className="icon-btn"
              aria-label={`Favoritos${favorites.length ? `, ${favorites.length} guardados` : ''}`}
            >
              <Heart aria-hidden="true" />
              {favorites.length > 0 && (
                <span className="count-dot" aria-hidden="true">
                  {favorites.length > 9 ? '9+' : favorites.length}
                </span>
              )}
            </Link>

            {admin && (
              <Link to="/admin" className="icon-btn" aria-label="Panel de administración">
                <LayoutDashboard aria-hidden="true" />
              </Link>
            )}

            <Link to={accountHref} className="icon-btn" aria-label={user ? 'Mi cuenta' : 'Iniciar sesión'}>
              <User aria-hidden="true" />
            </Link>

            <button
              type="button"
              className="icon-btn menu-toggle"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menú"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              <Menu aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div
        className={`drawer-backdrop ${menuOpen ? 'is-open' : ''}`}
        onClick={() => setMenuOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={`mobile-menu ${menuOpen ? 'is-open' : ''}`}
        id="mobile-menu"
        aria-label="Menú móvil"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        <div className="mobile-menu-head">
          <Logo />
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMenuOpen(false)}
            aria-label="Cerrar menú"
          >
            <X aria-hidden="true" />
          </button>
        </div>

        <form role="search" onSubmit={submit}>
          <div className="search-field">
            <Search aria-hidden="true" />
            <input
              className="input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar productos…"
              aria-label="Buscar productos"
            />
          </div>
        </form>

        <nav className="mobile-links" aria-label="Enlaces">
          <Link to="/catalogo">
            Catálogo completo <span aria-hidden="true">→</span>
          </Link>
          <Link to="/favoritos">
            Mis favoritos <Heart size={16} aria-hidden="true" />
          </Link>
          <Link to={accountHref}>
            {user ? 'Mi cuenta' : 'Iniciar sesión'} <User size={16} aria-hidden="true" />
          </Link>
          {admin && (
            <Link to="/admin">
              Panel de administración <LayoutDashboard size={16} aria-hidden="true" />
            </Link>
          )}
        </nav>

        <div>
          <p className="filter-title">Categorías</p>
          <div className="mobile-cats">
            {categories.map((category) => (
              <Link
                key={category.name}
                to={`/catalogo?cat=${encodeURIComponent(category.name)}`}
                className="chip"
              >
                <CategoryIcon name={category.name} size={14} />
                <span style={{ marginLeft: 6 }}>{category.name}</span>
              </Link>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 'auto', display: 'grid', gap: 10 }}>
          <button type="button" className="btn btn-ghost btn-block" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            {theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          </button>
          <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn btn-accent btn-block">
            <MessageCircle aria-hidden="true" />
            Escribir por WhatsApp
          </a>
          {isDemo && (
            <p className="field-hint" style={{ textAlign: 'center' }}>
              Modo demostración · datos de ejemplo
            </p>
          )}
        </div>
      </aside>
    </>
  )
}
