export default function StatusMessage({ status, onRetry }) {
  if (status === 'loading') {
    return (
      <p className="status" role="status">
        جاري التحميل…
      </p>
    )
  }
  if (status === 'error') {
    return (
      <div className="status" role="alert">
        <p>معرفناش نحمّل البيانات. اتأكدي من الاتصال بالإنترنت.</p>
        <button className="btn btn--small" type="button" onClick={onRetry}>
          حاولي تاني
        </button>
      </div>
    )
  }
  return null
}
