import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Paper from '../components/Paper.jsx'
import EmptyState from '../components/EmptyState.jsx'
import StatusMessage from '../components/StatusMessage.jsx'
import PageEditor from '../components/PageEditor.jsx'
import BlockView from '../components/blocks/BlockView.jsx'
import { getPage, getSection, isInvalidId } from '../services/notebookApi.js'
import { normalizeContent } from '../services/content.js'
import { UNTITLED_PAGE } from '../services/format.js'

// The key resets all state when the user opens a different page.
export default function PageView() {
  const { pageId } = useParams()
  return <PageContent key={pageId} pageId={pageId} />
}

const EMPTY = { page: null, section: null, content: null, updatedAt: null }

async function fetchPageData(pageId) {
  const pageRes = await getPage(pageId)
  if (isInvalidId(pageRes.error) || (!pageRes.error && !pageRes.data)) {
    return { status: 'notfound', ...EMPTY }
  }
  if (pageRes.error) return { status: 'error', ...EMPTY }
  const sectionRes = await getSection(pageRes.data.section_id)
  if (sectionRes.error || !sectionRes.data) return { status: 'error', ...EMPTY }
  return {
    status: 'ready',
    page: pageRes.data,
    section: sectionRes.data,
    content: normalizeContent(pageRes.data.content),
    updatedAt: pageRes.data.updated_at,
  }
}

function PageContent({ pageId }) {
  const [state, setState] = useState({ status: 'loading', ...EMPTY })
  const [editing, setEditing] = useState(false)
  const [editorKey, setEditorKey] = useState(0)

  const load = useCallback(async () => {
    setState(await fetchPageData(pageId))
  }, [pageId])

  useEffect(() => {
    let ignore = false
    async function run() {
      const next = await fetchPageData(pageId)
      if (!ignore) setState(next)
    }
    run()
    return () => {
      ignore = true
    }
  }, [pageId])

  function retry() {
    setState({ status: 'loading', ...EMPTY })
    load()
  }

  // Used when the page was changed elsewhere and the user picks the newer version.
  // Resolves to true when the editor was reset with the latest content.
  async function reloadLatest() {
    const res = await getPage(pageId)
    if (res.error) return false
    if (!res.data) {
      setState({ status: 'notfound', ...EMPTY })
      return true
    }
    setState((s) => ({
      ...s,
      page: res.data,
      content: normalizeContent(res.data.content),
      updatedAt: res.data.updated_at,
    }))
    setEditorKey((k) => k + 1)
    return true
  }

  const { status, page, section, content, updatedAt } = state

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

      {editing ? (
        <PageEditor
          key={editorKey}
          pageId={page.id}
          initialContent={content}
          initialUpdatedAt={updatedAt}
          onReloadLatest={reloadLatest}
          onExit={({ content: savedContent, updatedAt: savedAt }) => {
            setState((s) => ({ ...s, content: savedContent, updatedAt: savedAt }))
            setEditing(false)
          }}
        />
      ) : (
        <>
          <div className="toolbar">
            <button
              className="btn btn--primary btn--small"
              type="button"
              onClick={() => setEditing(true)}
            >
              تعديل المحتوى
            </button>
          </div>
          {content.blocks.length === 0 ? (
            <EmptyState title="الصفحة فاضية">
              اضغطي على "تعديل المحتوى" علشان تضيفي نص أو صورة أو رابط.
            </EmptyState>
          ) : (
            content.blocks.map((block) => (
              <div key={block.id} className="block-view">
                <BlockView block={block} />
              </div>
            ))
          )}
        </>
      )}
    </Paper>
  )
}
