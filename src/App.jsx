import { Routes, Route } from 'react-router-dom'
import { isSupabaseConfigured } from './services/supabase.js'
import AuthProvider from './components/AuthProvider.jsx'
import AuthLayout from './components/AuthLayout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AppShell from './components/AppShell.jsx'
import ConfigMissing from './components/ConfigMissing.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import HomePage from './pages/HomePage.jsx'
import SectionsPage from './pages/SectionsPage.jsx'
import SectionPage from './pages/SectionPage.jsx'
import PageView from './pages/PageView.jsx'
import AccountPage from './pages/AccountPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

export default function App() {
  if (!isSupabaseConfigured) return <ConfigMissing />

  return (
    <AuthProvider>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="sections" element={<SectionsPage />} />
            <Route path="sections/:sectionId" element={<SectionPage />} />
            <Route path="pages/:pageId" element={<PageView />} />
            <Route path="account" element={<AccountPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  )
}
