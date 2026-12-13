import Paper from './Paper.jsx'

export default function ErrorScreen() {
  return (
    <main className="auth__main">
      <Paper>
        <h1 className="paper__title">حصلت مشكلة</h1>
        <p>حصل خطأ غير متوقع. اللي اتحفظ قبل كده موجود في حسابك.</p>
        <div className="form-actions">
          <button
            className="btn btn--primary"
            type="button"
            onClick={() => window.location.reload()}
          >
            إعادة تحميل الصفحة
          </button>
        </div>
      </Paper>
    </main>
  )
}
