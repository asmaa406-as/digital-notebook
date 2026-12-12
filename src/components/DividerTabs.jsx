// Decorative only: the six default section colors as notebook dividers.
const colors = [
  'var(--c-learning)',
  'var(--c-notes)',
  'var(--c-fitness)',
  'var(--c-places)',
  'var(--c-goals)',
  'var(--c-lists)',
]

export default function DividerTabs() {
  return (
    <div className="dividers" aria-hidden="true">
      {colors.map((c) => (
        <span key={c} className="dividers__tab" style={{ background: c }} />
      ))}
    </div>
  )
}
