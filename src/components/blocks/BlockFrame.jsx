import { BLOCK_LABELS } from '../../services/content.js'

export default function BlockFrame({ type, isFirst, isLast, onMove, onDelete, children }) {
  const label = BLOCK_LABELS[type] ?? 'بلوك'
  return (
    <section className="block" aria-label={label}>
      <header className="block__head">
        <span className="block__label">{label}</span>
        <div className="row__actions">
          <button
            className="btn btn--small"
            type="button"
            aria-label={`نقل بلوك ${label} لفوق`}
            onClick={() => onMove(-1)}
            disabled={isFirst}
          >
            ↑
          </button>
          <button
            className="btn btn--small"
            type="button"
            aria-label={`نقل بلوك ${label} لتحت`}
            onClick={() => onMove(1)}
            disabled={isLast}
          >
            ↓
          </button>
          <button
            className="btn btn--small btn--danger-outline"
            type="button"
            onClick={onDelete}
          >
            حذف
          </button>
        </div>
      </header>
      <div className="block__body">{children}</div>
    </section>
  )
}
