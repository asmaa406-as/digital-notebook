import { sanitizeRichText } from '../../services/sanitize.js'
import ImageView from './ImageView.jsx'
import LinkView from './LinkView.jsx'

function TextView({ html }) {
  const clean = sanitizeRichText(html)
  if (!clean) return null
  return <div className="rich" dangerouslySetInnerHTML={{ __html: clean }} />
}

// The whole row is the tap target. onToggle(itemId, done) saves through the page session.
function ChecklistView({ items, onToggle }) {
  if (items.length === 0) return null
  return (
    <ul className="checklist">
      {items.map((item) => (
        <li key={item.id} className="checklist__item">
          <label className="checklist__label">
            <span className="check-hit">
              <input
                type="checkbox"
                checked={item.done}
                onChange={(e) => onToggle(item.id, e.target.checked)}
              />
            </span>
            <span className={item.done ? 'checklist__text checklist__text--done' : 'checklist__text'}>
              {item.text}
            </span>
          </label>
        </li>
      ))}
    </ul>
  )
}

export default function BlockView({ block, onToggleItem }) {
  switch (block.type) {
    case 'text':
      return <TextView html={block.html} />
    case 'checklist':
      return <ChecklistView items={block.items} onToggle={onToggleItem} />
    case 'image':
      return block.path ? <ImageView key={block.path} path={block.path} caption={block.caption} /> : null
    case 'link':
      return <LinkView url={block.url} title={block.title} />
    default:
      return null
  }
}
