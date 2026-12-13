import { useEffect, useId, useRef } from 'react'

// Modal confirmation for destructive actions. Render it only while it is needed.
export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'أيوه، احذف',
  cancelLabel = 'لا، إلغاء',
  busyLabel = 'جاري الحذف…',
  busy = false,
  error = '',
  onConfirm,
  onCancel,
}) {
  const id = useId()
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    // Focus the safe choice, so Enter does not delete by accident.
    cancelRef.current?.focus()
  }, [])

  function handleCancel(e) {
    e.preventDefault() // we control closing
    if (!busy) onCancel()
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby={`${id}-title`}
      onCancel={handleCancel}
    >
      <h2 id={`${id}-title`} className="dialog__title">
        {title}
      </h2>
      <p>{message}</p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog__actions">
        <button
          className="btn btn--danger"
          type="button"
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? busyLabel : confirmLabel}
        </button>
        <button
          ref={cancelRef}
          className="btn"
          type="button"
          onClick={onCancel}
          disabled={busy}
        >
          {cancelLabel}
        </button>
      </div>
    </dialog>
  )
}
