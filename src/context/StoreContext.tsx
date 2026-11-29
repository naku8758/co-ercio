/* eslint-disable react-refresh/only-export-components -- el provider y su hook viven juntos a propósito */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import type { AuthUser, CategoryCount, SiteSettings } from '../types'
import { api } from '../lib/backend'
import { useToast } from './ToastContext'

type Theme = 'light' | 'dark'

const EMPTY_SETTINGS: SiteSettings = {
  id: 1,
  name: 'Co-Ercio',
  tagline: 'Todo lo que buscas, en un solo catálogo',
  about: '',
  whatsapp: '',
  email: '',
  facebook: '',
  instagram: '',
  tiktok: '',
  store: '',
  address: 'Suba, Bogotá',
  hours: '',
  announcement: '',
  logo_url: '',
  hero_video_url: '',
  hero_poster_url: '',
  banners: [],
}

interface StoreContextValue {
  settings: SiteSettings
  loading: boolean
  user: AuthUser | null
  admin: boolean
  favorites: string[]
  categories: CategoryCount[]
  theme: Theme
  isDemo: boolean
  toggleTheme: () => void
  signIn: () => Promise<void>
  signInWithEmail: (email: string, password: string) => Promise<void>
  signUpWithEmail: (email: string, password: string, name: string) => Promise<boolean>
  signOut: () => Promise<void>
  unlockAdmin: (pin: string) => Promise<boolean>
  lockAdmin: () => Promise<void>
  toggleFavorite: (productId: string) => Promise<void>
  refreshFavorites: () => Promise<void>
  refreshSettings: () => Promise<void>
  refreshCategories: () => Promise<void>
}

const StoreContext = createContext<StoreContextValue | null>(null)

function initialTheme(): Theme {
  try {
    const stored = localStorage.getItem('co-ercio-theme')
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // sin almacenamiento
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast()
  const [settings, setSettings] = useState<SiteSettings>(EMPTY_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<AuthUser | null>(null)
  const [admin, setAdmin] = useState(false)
  const [favorites, setFavorites] = useState<string[]>([])
  const [categories, setCategories] = useState<CategoryCount[]>([])
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const bootstrapped = useRef(false)

  const applyTheme = useCallback((next: Theme) => {
    document.documentElement.dataset.theme = next
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', next === 'dark' ? '#060f1c' : '#0a2242')
    try {
      localStorage.setItem('co-ercio-theme', next)
    } catch {
      // sin almacenamiento
    }
  }, [])

  useEffect(() => {
    applyTheme(theme)
  }, [applyTheme, theme])

  const refreshSettings = useCallback(async () => {
    const data = await api.getSettings()
    setSettings(data)
    document.title = `${data.name || 'Co-Ercio'} · ${data.tagline || 'Catálogo de productos'}`
  }, [])

  const refreshCategories = useCallback(async () => {
    setCategories(await api.getCategories())
  }, [])

  const refreshFavorites = useCallback(async () => {
    setFavorites(await api.getFavoriteIds())
  }, [])

  const refreshSession = useCallback(async () => {
    const current = await api.getSession()
    setUser(current)
    if (current) {
      setAdmin(await api.isAdmin())
      await refreshFavorites()
    } else {
      setAdmin(false)
      setFavorites([])
    }
  }, [refreshFavorites])

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const [settingsData, session, categoryData, favoriteIds] = await Promise.all([
          api.getSettings(),
          api.getSession(),
          api.getCategories(),
          api.getFavoriteIds(),
        ])
        if (!alive) return
        setSettings(settingsData)
        setCategories(categoryData)
        setFavorites(favoriteIds)
        setUser(session)
        if (session) setAdmin(await api.isAdmin())
      } catch (error) {
        toast(
          error instanceof Error
            ? error.message
            : 'No se pudo conectar con el catálogo. Revisa la configuración.',
          'error',
        )
      } finally {
        if (alive) {
          setLoading(false)
          bootstrapped.current = true
        }
      }
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const unsubscribe = api.onAuthChange(async () => {
      if (!bootstrapped.current) return
      await refreshSession()
      await refreshCategories()
    })
    return unsubscribe
  }, [refreshSession, refreshCategories])

  const toggleTheme = useCallback(() => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }, [])

  const signIn = useCallback(async () => {
    try {
      await api.signInWithGoogle()
      if (api.demo) {
        await refreshSession()
        toast('Sesión de demostración iniciada. Ya puedes guardar favoritos.')
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo iniciar sesión.', 'error')
    }
  }, [refreshSession, toast])

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      try {
        await api.signInWithPassword(email, password)
        await refreshSession()
        toast('Sesión iniciada correctamente.')
      } catch (error) {
        toast(error instanceof Error ? error.message : 'No se pudo iniciar sesión.', 'error')
        throw error
      }
    },
    [refreshSession, toast],
  )

  const signUpWithEmail = useCallback(
    async (email: string, password: string, name: string) => {
      try {
        const needsConfirmation = await api.signUpWithPassword(email, password, name)
        if (needsConfirmation) {
          toast('Cuenta creada. Revisa tu correo para confirmarla.', 'info')
        } else {
          await refreshSession()
          toast('Cuenta creada. ¡Bienvenido a Co-Ercio!')
        }
        return needsConfirmation
      } catch (error) {
        toast(error instanceof Error ? error.message : 'No se pudo crear la cuenta.', 'error')
        throw error
      }
    },
    [refreshSession, toast],
  )

  const signOut = useCallback(async () => {
    try {
      await api.signOut()
      setUser(null)
      setAdmin(false)
      setFavorites([])
      toast('Cerraste sesión.', 'info')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo cerrar sesión.', 'error')
    }
  }, [toast])

  const unlockAdmin = useCallback(
    async (pin: string) => {
      const ok = await api.adminUnlock(pin)
      if (ok) {
        setAdmin(true)
        toast('Panel desbloqueado por 2 horas.')
      }
      return ok
    },
    [toast],
  )

  const lockAdmin = useCallback(async () => {
    await api.adminLogout()
    setAdmin(false)
    toast('Cerraste el panel de administración.', 'info')
  }, [toast])

  const toggleFavorite = useCallback(
    async (productId: string) => {
      if (!user) {
        toast('Inicia sesión para guardar tus favoritos.', 'info')
        return
      }
      const wasFavorite = favorites.includes(productId)
      setFavorites((current) =>
        wasFavorite ? current.filter((id) => id !== productId) : [...current, productId],
      )
      try {
        const nowFavorite = await api.toggleFavorite(productId)
        toast(nowFavorite ? 'Guardado en favoritos.' : 'Quitado de favoritos.', 'info')
      } catch (error) {
        setFavorites((current) =>
          wasFavorite ? [...current, productId] : current.filter((id) => id !== productId),
        )
        toast(error instanceof Error ? error.message : 'No se pudo actualizar el favorito.', 'error')
      }
    },
    [favorites, toast, user],
  )

  const value = useMemo<StoreContextValue>(
    () => ({
      settings,
      loading,
      user,
      admin,
      favorites,
      categories,
      theme,
      isDemo: api.demo,
      toggleTheme,
      signIn,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      unlockAdmin,
      lockAdmin,
      toggleFavorite,
      refreshFavorites,
      refreshSettings,
      refreshCategories,
    }),
    [
      settings,
      loading,
      user,
      admin,
      favorites,
      categories,
      theme,
      toggleTheme,
      signIn,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      unlockAdmin,
      lockAdmin,
      toggleFavorite,
      refreshFavorites,
      refreshSettings,
      refreshCategories,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useStore debe usarse dentro de StoreProvider')
  return context
}
