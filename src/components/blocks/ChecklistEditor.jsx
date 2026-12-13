import { LIMITS, newId } from '../../services/content.js'

export default function ChecklistEditor({ items, onChange }) {
  function update(id, patch) {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  function remove(id) {
    onChange(items.filter((item) => item.id !== id))
  }

  function add() {
    if (items.length >= LIMITS.checklistItems) return
    onChange([...items, { id: newId(), text: '', done: false }])
  }

  return (
    <div>
      <ul className="checklist">
        {items.map((item, index) => (
          <li key={item.id} className="checklist__item">
            <label className="check-hit">
              <input
                type="checkbox"
                checked={item.done}
                onChange={(e) => update(item.id, { done: e.target.checked })}
                aria-label={`تم: عنصر ${index + 1}`}
              />
            </label>
            <input
              className="field__input"
              type="text"
              maxLength={LIMITS.itemText}
              value={item.text}
              onChange={(e) => update(item.id, { text: e.target.value })}
              aria-label={`عنصر ${index + 1}`}
            />
            <button
              className="btn btn--small btn--danger-outline"
              type="button"
              onClick={() => remove(item.id)}
              aria-label={`حذف عنصر ${index + 1}`}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <div className="toolbar">
        <button
          className="btn btn--small"
          type="button"
          onClick={add}
          disabled={items.length >= LIMITS.checklistItems}
        >
          إضافة عنصر
        </button>
      </div>
    </div>
  )
}
