import { lazy, Suspense } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { PageFallback } from './components/layout/PageFallback'
import { Home } from './views/Home'
import { Catalog } from './views/Catalog'
import { ProductView } from './views/Product'
import { Favorites } from './views/Favorites'
import { Account } from './views/Account'
import { Login } from './views/Login'
import { NotFound } from './views/NotFound'

const Admin = lazy(() => import('./views/Admin'))

export default function App() {
  const location = useLocation()

  return (
    <Layout>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <Suspense fallback={<PageFallback />}>
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/catalogo" element={<Catalog />} />
              <Route path="/producto/:slug" element={<ProductView />} />
              <Route path="/favoritos" element={<Favorites />} />
              <Route path="/cuenta" element={<Account />} />
              <Route path="/login" element={<Login />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>
    </Layout>
  )
}
