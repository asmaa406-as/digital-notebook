import Paper from '../components/Paper.jsx'
import DividerTabs from '../components/DividerTabs.jsx'

export default function HomePage() {
  return (
    <Paper>
      <DividerTabs />
      <h1 className="paper__title">أهلاً في دفتري</h1>
      <p>
        ده دفترك الرقمي الشخصي. هنا هتلاقي أقسامك وصفحاتك كلها في مكان واحد،
        بشكل ورقة دفتر حقيقية.
      </p>
      <p>الهيكل الأساسي جاهز، والأقسام والصفحات جاية في الخطوات الجاية.</p>
    </Paper>
  )
}
