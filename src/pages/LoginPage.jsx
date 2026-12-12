import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import Paper from '../components/Paper.jsx'
import { useAuth } from '../services/auth-context.js'
import { signIn, authErrorMessage } from '../services/authApi.js'

export default function LoginPage() {
  const { session, loading } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const from = location.state?.from?.pathname || '/'

  if (!loading && session) return <Navigate to={from} replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const { error: signInError } = await signIn(email.trim(), password)
    setSubmitting(false)
    if (signInError) setError(authErrorMessage(signInError))
    // On success the session arrives via onAuthStateChange and we redirect above.
  }

  return (
    <Paper>
      <h1 className="paper__title">تسجيل الدخول</h1>
      <form className="form" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field__label" htmlFor="email">
            الإيميل
          </label>
          <input
            id="email"
            className="field__input field__input--ltr"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="password">
            الباسورد
          </label>
          <input
            id="password"
            className="field__input field__input--ltr"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn--primary" type="submit" disabled={submitting}>
          {submitting ? 'جاري الدخول…' : 'دخول'}
        </button>
      </form>
      <p className="form-note">
        معندكيش حساب؟ <Link to="/register">إنشاء حساب</Link>
      </p>
    </Paper>
  )
}
