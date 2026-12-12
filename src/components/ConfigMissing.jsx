import Paper from './Paper.jsx'

export default function ConfigMissing() {
  return (
    <main className="auth__main">
      <Paper>
        <h1 className="paper__title">إعدادات Supabase ناقصة</h1>
        <p>
          ضيفي <bdi dir="ltr">VITE_SUPABASE_URL</bdi> و{' '}
          <bdi dir="ltr">VITE_SUPABASE_ANON_KEY</bdi> في ملف{' '}
          <bdi dir="ltr">.env.local</bdi> (شوفي <bdi dir="ltr">.env.example</bdi>
          )، وبعدين أعيدي تشغيل <bdi dir="ltr">npm run dev</bdi>.
        </p>
      </Paper>
    </main>
  )
}
