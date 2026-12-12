export default function EmptyState({ title, children }) {
  return (
    <div className="empty">
      <h2 className="empty__title">{title}</h2>
      <p className="empty__text">{children}</p>
    </div>
  )
}
