import Paper from '../components/Paper.jsx'
import EmptyState from '../components/EmptyState.jsx'

export default function SectionsPage() {
  return (
    <Paper>
      <h1 className="paper__title">الأقسام</h1>
      <EmptyState title="لسه مفيش أقسام">
        الأقسام هتظهر هنا بعد ما نربط الدفتر بحسابك.
      </EmptyState>
    </Paper>
  )
}
