import { Outlet } from 'react-router-dom'

// Minimal layout for login / register: brand header, no navigation.
export default function AuthLayout() {
  return (
    <div className="auth">
      <header className="shell__header">
        <span className="shell__brand">دفتري</span>
      </header>
      <main className="auth__main">
        <Outlet />
      </main>
    </div>
  )
}
