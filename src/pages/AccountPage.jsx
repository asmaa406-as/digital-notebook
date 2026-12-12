import Paper from '../components/Paper.jsx'
import EmptyState from '../components/EmptyState.jsx'

export default function AccountPage() {
  return (
    <Paper>
      <h1 className="paper__title">حسابي</h1>
      <EmptyState title="تسجيل الدخول قريباً">
        إنشاء الحساب وتسجيل الدخول هيتضافوا في المرحلة الجاية.
      </EmptyState>
    </Paper>
  )
}
