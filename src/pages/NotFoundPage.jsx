import { Link } from 'react-router-dom'
import Paper from '../components/Paper.jsx'
import EmptyState from '../components/EmptyState.jsx'

export default function NotFoundPage() {
  return (
    <Paper>
      <h1 className="paper__title">الصفحة مش موجودة</h1>
      <EmptyState title="٤٠٤">
        الصفحة دي مش موجودة. <Link to="/">العودة للرئيسية</Link>
      </EmptyState>
    </Paper>
  )
}
