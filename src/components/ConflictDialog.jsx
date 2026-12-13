import { useEffect, useId, useRef } from 'react'

// Shown when the stored page is newer than the one being edited (changed in another
// tab or on another device). Escape does nothing: the user has to choose.
export default function ConflictDialog({ busy, error, onReload, onOverwrite }) {
  const id = useId()
  const dialogRef = useRef(null)
  const reloadRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    reloadRef.current?.focus()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby={`${id}-title`}
      onCancel={(e) => e.preventDefault()}
    >
      <h2 id={`${id}-title`} className="dialog__title">
        الصفحة اتعدّلت من مكان تاني
      </h2>
      <p>
        فيه نسخة أحدث من الصفحة دي اتحفظت من تبويب أو جهاز تاني. لحد ما تختاري، مفيش
        حاجة من تعديلاتك هتتحفظ.
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog__actions dialog__actions--stack">
        <button
          ref={reloadRef}
          className="btn btn--primary"
          type="button"
          onClick={onReload}
          disabled={busy}
        >
          {busy ? 'جاري التحميل…' : 'حمّلي النسخة الأحدث (تعديلاتك هنا هتضيع)'}
        </button>
        <button
          className="btn btn--danger-outline"
          type="button"
          onClick={onOverwrite}
          disabled={busy}
        >
          احتفظي بنسختي واكتبي فوق الأحدث
        </button>
      </div>
    </dialog>
  )
}
