import { Outlet } from 'react-router-dom'
import AuthProvider from './AuthProvider.jsx'

export default function RootLayout() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  )
}
