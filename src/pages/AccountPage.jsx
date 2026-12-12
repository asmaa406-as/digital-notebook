import { useState } from 'react'
import Paper from '../components/Paper.jsx'
import { useAuth } from '../services/auth-context.js'
import { signOut } from '../services/authApi.js'

export default function AccountPage() {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const displayName = user?.user_metadata?.display_name

  async function handleSignOut() {
    setError('')
    setBusy(true)
    const { error: signOutError } = await signOut()
    if (signOutError) {
      setError('معرفناش نسجّل الخروج. جرّبي تاني.')
      setBusy(false)
    }
    // On success the session is cleared and ProtectedRoute redirects to /login.
  }

  return (
    <Paper>
      <h1 className="paper__title">حسابي</h1>
      {displayName && <p>{displayName}</p>}
      <p>
        الإيميل: <bdi dir="ltr">{user?.email}</bdi>
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button className="btn" type="button" onClick={handleSignOut} disabled={busy}>
          {busy ? 'جاري الخروج…' : 'تسجيل الخروج'}
        </button>
      </div>
    </Paper>
  )
}
