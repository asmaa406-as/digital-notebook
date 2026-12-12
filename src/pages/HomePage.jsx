import { Link } from 'react-router-dom'
import Paper from '../components/Paper.jsx'
import EmptyState from '../components/EmptyState.jsx'
import StatusMessage from '../components/StatusMessage.jsx'
import { useAuth } from '../services/auth-context.js'
import { useSections } from '../services/useSections.js'
import { pageCountLabel } from '../services/format.js'

export default function HomePage() {
  const { user } = useAuth()
  const { status, sections, counts, reload } = useSections()
  const name = user?.user_metadata?.display_name

  return (
    <Paper>
      <h1 className="paper__title">{name ? `أهلاً يا ${name}` : 'أهلاً في دفتري'}</h1>

      {status !== 'ready' ? (
        <StatusMessage status={status} onRetry={reload} />
      ) : sections.length === 0 ? (
        <EmptyState title="مفيش أقسام لسه">
          <Link to="/sections">ضيفي أول قسم في دفترك</Link>
        </EmptyState>
      ) : (
        <>
          <ul className="list">
            {sections.map((section) => (
              <li key={section.id}>
                <Link
                  className="row row--link"
                  to={`/sections/${section.id}`}
                  style={{ '--row-color': section.color }}
                >
                  <span className="row__main">
                    <span className="row__title">{section.name}</span>
                    <span className="row__meta">
                      {pageCountLabel(counts[section.id] ?? 0)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="form-note">
            <Link to="/sections">إدارة الأقسام</Link>
          </p>
        </>
      )}
    </Paper>
  )
}
