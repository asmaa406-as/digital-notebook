import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Paper from '../components/Paper.jsx'
import EmptyState from '../components/EmptyState.jsx'
import StatusMessage from '../components/StatusMessage.jsx'
import { getPage, getSection, isInvalidId } from '../services/notebookApi.js'
import { UNTITLED_PAGE } from '../services/format.js'

// The key resets all state when the user opens a different page.
export default function PageView() {
  const { pageId } = useParams()
  return <PageContent key={pageId} pageId={pageId} />
}

function PageContent({ pageId }) {
  const [state, setState] = useState({
    status: 'loading', // 'loading' | 'ready' | 'error' | 'notfound'
    page: null,
    section: null,
  })

  const load = useCallback(async () => {
    const pageRes = await getPage(pageId)
    if (isInvalidId(pageRes.error) || (!pageRes.error && !pageRes.data)) {
      setState({ status: 'notfound', page: null, section: null })
      return
    }
    if (pageRes.error) {
      setState({ status: 'error', page: null, section: null })
      return
    }
    const sectionRes = await getSection(pageRes.data.section_id)
    if (sectionRes.error || !sectionRes.data) {
      setState({ status: 'error', page: null, section: null })
      return
    }
    setState({ status: 'ready', page: pageRes.data, section: sectionRes.data })
  }, [pageId])

  useEffect(() => {
    load()
  }, [load])

  function retry() {
    setState({ status: 'loading', page: null, section: null })
    load()
  }

  const { status, page, section } = state

  if (status === 'notfound') {
    return (
      <Paper>
        <h1 className="paper__title">الصفحة مش موجودة</h1>
        <EmptyState title="٤٠٤">
          <Link to="/">ارجعي للرئيسية</Link>
        </EmptyState>
      </Paper>
    )
  }

  if (status !== 'ready') {
    return (
      <Paper>
        <StatusMessage status={status} onRetry={retry} />
      </Paper>
    )
  }

  return (
    <Paper>
      <p>
        <Link className="back-link" to={`/sections/${section.id}`}>
          ← {section.name}
        </Link>
      </p>
      <h1 className="paper__title">{page.title || UNTITLED_PAGE}</h1>
      <p className="form-note">محتوى الصفحة هيتضاف في المرحلة الجاية.</p>
    </Paper>
  )
}
