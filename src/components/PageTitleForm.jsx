import { useId, useState } from 'react'
import { MAX_PAGE_TITLE } from '../services/notebookApi.js'

// onSubmit(title) must resolve to an error message, or '' on success.
// The parent closes the form on success.
export default function PageTitleForm({ initialTitle = '', submitLabel, onSubmit, onCancel }) {
  const id = useId()
  const [title, setTitle] = useState(initialTitle)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) {
      setError('اكتبي عنوان الصفحة.')
      return
    }
    setError('')
    setSubmitting(true)
    const message = await onSubmit(trimmed)
    if (message) {
      setError(message)
      setSubmitting(false)
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="field">
        <label className="field__label" htmlFor={`${id}-title`}>
          عنوان الصفحة
        </label>
        <input
          id={`${id}-title`}
          className="field__input"
          type="text"
          maxLength={MAX_PAGE_TITLE}
          required
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-buttons">
        <button className="btn btn--primary" type="submit" disabled={submitting}>
          {submitting ? 'جاري الحفظ…' : submitLabel}
        </button>
        <button className="btn" type="button" onClick={onCancel} disabled={submitting}>
          إلغاء
        </button>
      </div>
    </form>
  )
}
