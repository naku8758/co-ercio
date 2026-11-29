import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { PageFallback } from './components/layout/PageFallback'
import { Home } from './views/Home'
import { Catalog } from './views/Catalog'
import { ProductView } from './views/Product'
import { Favorites } from './views/Favorites'
import { Account } from './views/Account'
import { Login } from './views/Login'
import { Register } from './views/Register'
import { NotFound } from './views/NotFound'

const Admin = lazy(() => import('./views/Admin'))

export default function App() {
  return (
    <Layout>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalogo" element={<Catalog />} />
          <Route path="/producto/:slug" element={<ProductView />} />
          <Route path="/favoritos" element={<Favorites />} />
          <Route path="/cuenta" element={<Account />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Register />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  )
}
