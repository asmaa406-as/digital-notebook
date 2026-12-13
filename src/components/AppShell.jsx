import { Outlet } from 'react-router-dom'
import Nav from './Nav.jsx'
import OfflineBanner from './OfflineBanner.jsx'

export default function AppShell() {
  return (
    <div className="shell">
      <header className="shell__header">
        <span className="shell__brand">دفتري</span>
      </header>
      <Nav />
      <main className="shell__main">
        <OfflineBanner />
        <Outlet />
      </main>
    </div>
  )
}
