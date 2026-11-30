import { Navigate, Route, Routes } from 'react-router-dom'
import DriverTrackConsentPage from '../pages/DriverTrackConsentPage'
import type { AuthUser } from '../api'
import MarketingLayout from './MarketingLayout'
import AuthPage from './AuthPage'
import {
  EnterprisePage,
  FaqPage,
  FeaturesPage,
  HomePage,
  PlansPage,
  ProductDetailPage,
  ProductsPage,
  ServicesPage
} from './pages'

export default function PublicSite({ onSuccess }: { onSuccess: (user: AuthUser) => void }) {
  return (
    <Routes>
      <Route element={<MarketingLayout />}>
        <Route index element={<HomePage />} />
        <Route path="features" element={<FeaturesPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/:key" element={<ProductDetailPage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="enterprise" element={<EnterprisePage />} />
        <Route path="plans" element={<PlansPage />} />
        <Route path="faq" element={<FaqPage />} />
      </Route>
      <Route path="login" element={<AuthPage onSuccess={onSuccess} />} />
      <Route path="register" element={<AuthPage onSuccess={onSuccess} />} />
      <Route path="driver-track/:token" element={<DriverTrackConsentPage />} />
      <Route path="consignor" element={<Navigate to="/login" replace />} />
      <Route path="driver" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
