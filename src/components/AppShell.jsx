import { Outlet } from 'react-router-dom'
import Nav from './Nav.jsx'

export default function AppShell() {
  return (
    <div className="shell">
      <header className="shell__header">
        <span className="shell__brand">دفتري</span>
      </header>
      <Nav />
      <main className="shell__main">
        <Outlet />
      </main>
    </div>
  )
}
