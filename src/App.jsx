import { RouterProvider } from 'react-router-dom'
import { isSupabaseConfigured } from './services/supabase.js'
import ConfigMissing from './components/ConfigMissing.jsx'
import { router } from './routes.jsx'

export default function App() {
  if (!isSupabaseConfigured) return <ConfigMissing />
  return <RouterProvider router={router} />
}
