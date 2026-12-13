const TEXT = {
  idle: 'الحفظ تلقائي',
  dirty: 'فيه تعديلات لسه ماتحفظتش…',
  saving: 'جاري الحفظ…',
  saved: 'تم الحفظ',
  offline: 'مفيش اتصال. التعديلات لسه ماتحفظتش، وهتتحفظ لما النت يرجع.',
  error: 'معرفناش نحفظ. هنحاول تاني تلقائياً، وتعديلاتك لسه قدامك.',
  conflict: 'الصفحة اتعدّلت من مكان تاني. محتاجين نقرر الأول.',
  invalid: 'مش هيتحفظ لحد ما تصلّحي ده:',
}

// "تم الحفظ" only ever appears when the controller got a confirmation from the database.
export default function SaveStatus({ status, message }) {
  return (
    <span
      className={`savebar__status savebar__status--${status}`}
      role="status"
      aria-live="polite"
    >
      {TEXT[status] ?? ''}
      {message && <span className="savebar__note">{message}</span>}
    </span>
  )
}
