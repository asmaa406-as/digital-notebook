import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import Paper from '../components/Paper.jsx'
import { useAuth } from '../services/auth-context.js'
import { signUp, authErrorMessage } from '../services/authApi.js'

const MIN_PASSWORD_LENGTH = 8

export default function RegisterPage() {
  const { session, loading } = useAuth()
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && session) return <Navigate to="/" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setNotice('')

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`الباسورد لازم تكون ${MIN_PASSWORD_LENGTH} حروف أو أرقام على الأقل.`)
      return
    }

    setSubmitting(true)
    const { data, error: signUpError } = await signUp({
      email: email.trim(),
      password,
      displayName: displayName.trim().slice(0, 60),
    })
    setSubmitting(false)

    if (signUpError) {
      setError(authErrorMessage(signUpError))
      return
    }
    // With email confirmation on, there is no session until the email is confirmed.
    if (!data.session) {
      setNotice('بعتنالك إيميل لتأكيد الحساب. افتحيه وبعدين سجّلي دخول.')
    }
    // Otherwise the session arrives via onAuthStateChange and we redirect above.
  }

  return (
    <Paper>
      <h1 className="paper__title">إنشاء حساب</h1>
      {notice ? (
        <>
          <p className="form-success" role="status">
            {notice}
          </p>
          <p className="form-note">
            <Link to="/login">تسجيل الدخول</Link>
          </p>
        </>
      ) : (
        <>
          <form className="form" onSubmit={handleSubmit}>
            <div className="field">
              <label className="field__label" htmlFor="displayName">
                الاسم (اختياري)
              </label>
              <input
                id="displayName"
                className="field__input"
                type="text"
                autoComplete="name"
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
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
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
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
            <button
              className="btn btn--primary"
              type="submit"
              disabled={submitting}
            >
              {submitting ? 'جاري إنشاء الحساب…' : 'إنشاء حساب'}
            </button>
          </form>
          <p className="form-note">
            عندك حساب؟ <Link to="/login">تسجيل الدخول</Link>
          </p>
        </>
      )}
    </Paper>
  )
}
