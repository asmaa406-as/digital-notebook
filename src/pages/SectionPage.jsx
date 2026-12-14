import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Paper from '../components/Paper.jsx'
import EmptyState from '../components/EmptyState.jsx'
import StatusMessage from '../components/StatusMessage.jsx'
import PageTitleForm from '../components/PageTitleForm.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import {
  getSection,
  listPages,
  createPage,
  updatePageTitle,
  deletePage,
  isInvalidId,
} from '../services/notebookApi.js'
import { UNTITLED_PAGE, formatDate } from '../services/format.js'

async function fetchSectionData(sectionId) {
  const [sectionRes, pagesRes] = await Promise.all([
    getSection(sectionId),
    listPages(sectionId),
  ])
  if (isInvalidId(sectionRes.error) || (!sectionRes.error && !sectionRes.data)) {
    return { status: 'notfound', section: null, pages: [] }
  }
  if (sectionRes.error || pagesRes.error) return { status: 'error' }
  return { status: 'ready', section: sectionRes.data, pages: pagesRes.data }
}

// An error keeps whatever was already on screen; everything else replaces it.
const applyResult = (prev, result) =>
  result.status === 'error' ? { ...prev, status: 'error' } : result

// The key resets all state when the user moves from one section to another.
export default function SectionPage() {
  const { sectionId } = useParams()
  return <SectionContent key={sectionId} sectionId={sectionId} />
}

function SectionContent({ sectionId }) {
  const [state, setState] = useState({
    status: 'loading', // 'loading' | 'ready' | 'error' | 'notfound'
    section: null,
    pages: [],
  })
  const [editingId, setEditingId] = useState(null) // a page id, 'new', or null
  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const refresh = useCallback(async () => {
    const result = await fetchSectionData(sectionId)
    setState((prev) => applyResult(prev, result))
  }, [sectionId])

  useEffect(() => {
    let ignore = false
    async function load() {
      const result = await fetchSectionData(sectionId)
      if (!ignore) setState((prev) => applyResult(prev, result))
    }
    load()
    return () => {
      ignore = true
    }
  }, [sectionId])

  function retry() {
    setState((s) => ({ ...s, status: 'loading' }))
    refresh()
  }

  const { status, section, pages } = state

  if (status === 'notfound') {
    return (
      <Paper>
        <h1 className="paper__title">القسم مش موجود</h1>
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

  async function handleCreate(title) {
    const position = pages.length ? Math.max(...pages.map((p) => p.position)) + 1 : 0
    const { error } = await createPage({ sectionId, title, position })
    if (error) return 'معرفناش نضيف الصفحة. جرّبي تاني.'
    await refresh()
    setEditingId(null)
    return ''
  }

  async function handleRename(id, title) {
    const { error } = await updatePageTitle(id, title)
    if (error) return 'معرفناش نحفظ العنوان. جرّبي تاني.'
    await refresh()
    setEditingId(null)
    return ''
  }

  async function handleConfirmDelete() {
    setDeleteError('')
    setDeleteBusy(true)
    const { error } = await deletePage(deleting.id)
    if (error) {
      setDeleteError('معرفناش نحذف الصفحة. جرّبي تاني.')
      setDeleteBusy(false)
      return
    }
    await refresh()
    setDeleting(null)
    setDeleteBusy(false)
  }

  function closeDeleteDialog() {
    setDeleting(null)
    setDeleteError('')
  }

  return (
    <Paper>
      <p>
        <Link className="back-link" to="/sections">
          ← كل الأقسام
        </Link>
      </p>
      <h1
        className="paper__title title-bar"
        style={{ '--row-color': section.color }}
      >
        {section.name}
      </h1>

      <div className="toolbar">
        {editingId !== 'new' && (
          <button
            className="btn btn--primary"
            type="button"
            onClick={() => setEditingId('new')}
          >
            إضافة صفحة
          </button>
        )}
      </div>

      {editingId === 'new' && (
        <div className="row row--editing" style={{ '--row-color': section.color }}>
          <PageTitleForm
            submitLabel="إضافة"
            onSubmit={handleCreate}
            onCancel={() => setEditingId(null)}
          />
        </div>
      )}

      {pages.length === 0 && editingId !== 'new' ? (
        <EmptyState title="القسم ده لسه فاضي">
          اضغطي على "إضافة صفحة" علشان تكتبي أول صفحة.
        </EmptyState>
      ) : (
        <ul className="list">
          {pages.map((page) => (
            <li key={page.id}>
              {editingId === page.id ? (
                <div className="row row--editing" style={{ '--row-color': section.color }}>
                  <PageTitleForm
                    initialTitle={page.title}
                    submitLabel="حفظ"
                    onSubmit={(title) => handleRename(page.id, title)}
                    onCancel={() => setEditingId(null)}
                  />
                </div>
              ) : (
                <div className="row" style={{ '--row-color': section.color }}>
                  <div className="row__main">
                    <Link className="row__title" to={`/pages/${page.id}`}>
                      {page.title || UNTITLED_PAGE}
                    </Link>
                    <span className="row__meta">{formatDate(page.updated_at)}</span>
                  </div>
                  <div className="row__actions">
                    <button
                      className="btn btn--small"
                      type="button"
                      onClick={() => setEditingId(page.id)}
                    >
                      تعديل العنوان
                    </button>
                    <button
                      className="btn btn--small btn--danger-outline"
                      type="button"
                      onClick={() => setDeleting(page)}
                    >
                      حذف
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {deleting && (
        <ConfirmDialog
          title="متأكدة إنك هتحذفي الصفحة؟"
          message={`هتحذفي صفحة "${deleting.title || UNTITLED_PAGE}". مش هينفع ترجّعيها.`}
          busy={deleteBusy}
          error={deleteError}
          onConfirm={handleConfirmDelete}
          onCancel={closeDeleteDialog}
        />
      )}
    </Paper>
  )
}
