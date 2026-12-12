import { Routes, Route } from 'react-router-dom'
import AppShell from './components/AppShell.jsx'
import HomePage from './pages/HomePage.jsx'
import SectionsPage from './pages/SectionsPage.jsx'
import AccountPage from './pages/AccountPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="sections" element={<SectionsPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
