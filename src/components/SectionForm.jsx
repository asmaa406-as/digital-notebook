import { useId, useState } from 'react'
import ColorPicker from './ColorPicker.jsx'
import { MAX_SECTION_NAME } from '../services/notebookApi.js'

// onSubmit({ name, color }) must resolve to an error message, or '' on success.
// The parent closes the form on success.
export default function SectionForm({ initial, submitLabel, onSubmit, onCancel }) {
  const id = useId()
  const [name, setName] = useState(initial.name)
  const [color, setColor] = useState(initial.color)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('اكتبي اسم القسم.')
      return
    }
    setError('')
    setSubmitting(true)
    const message = await onSubmit({ name: trimmed, color })
    if (message) {
      setError(message)
      setSubmitting(false)
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="field">
        <label className="field__label" htmlFor={`${id}-name`}>
          اسم القسم
        </label>
        <input
          id={`${id}-name`}
          className="field__input"
          type="text"
          maxLength={MAX_SECTION_NAME}
          required
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <ColorPicker name={`${id}-color`} value={color} onChange={setColor} />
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
