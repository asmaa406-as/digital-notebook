import { useState } from 'react'
import { Link } from 'react-router-dom'
import Paper from '../components/Paper.jsx'
import EmptyState from '../components/EmptyState.jsx'
import StatusMessage from '../components/StatusMessage.jsx'
import SectionForm from '../components/SectionForm.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { useSections } from '../services/useSections.js'
import {
  createSection,
  updateSection,
  deleteSection,
  swapSectionPositions,
} from '../services/notebookApi.js'
import { DEFAULT_NEW_SECTION_COLOR } from '../services/sectionColors.js'
import { pageCountLabel } from '../services/format.js'

export default function SectionsPage() {
  const { status, sections, counts, refresh, reload } = useSections()
  const [editingId, setEditingId] = useState(null) // a section id, 'new', or null
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  if (status !== 'ready') {
    return (
      <Paper>
        <h1 className="paper__title">الأقسام</h1>
        <StatusMessage status={status} onRetry={reload} />
      </Paper>
    )
  }

  async function handleCreate({ name, color }) {
    const position = sections.length
      ? Math.max(...sections.map((s) => s.position)) + 1
      : 0
    const { error: createError } = await createSection({ name, color, position })
    if (createError) return 'معرفناش نضيف القسم. جرّبي تاني.'
    await refresh()
    setEditingId(null)
    return ''
  }

  async function handleUpdate(id, { name, color }) {
    const { error: updateError } = await updateSection(id, { name, color })
    if (updateError) return 'معرفناش نحفظ التعديل. جرّبي تاني.'
    await refresh()
    setEditingId(null)
    return ''
  }

  async function handleMove(index, delta) {
    const a = sections[index]
    const b = sections[index + delta]
    if (!a || !b) return
    setError('')
    setBusy(true)
    const { error: moveError } = await swapSectionPositions(a, b)
    if (moveError) setError('معرفناش نغيّر الترتيب. جرّبي تاني.')
    await refresh()
    setBusy(false)
  }

  async function handleConfirmDelete() {
    setDeleteError('')
    setDeleteBusy(true)
    const { error: removeError } = await deleteSection(deleting.id)
    if (removeError) {
      setDeleteError('معرفناش نحذف القسم. جرّبي تاني.')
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

  const deletingCount = deleting ? (counts[deleting.id] ?? 0) : 0

  return (
    <Paper>
      <h1 className="paper__title">الأقسام</h1>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="toolbar">
        {editingId !== 'new' && (
          <button
            className="btn btn--primary"
            type="button"
            onClick={() => setEditingId('new')}
            disabled={busy}
          >
            إضافة قسم
          </button>
        )}
      </div>

      {editingId === 'new' && (
        <div className="row row--editing">
          <SectionForm
            initial={{ name: '', color: DEFAULT_NEW_SECTION_COLOR }}
            submitLabel="إضافة"
            onSubmit={handleCreate}
            onCancel={() => setEditingId(null)}
          />
        </div>
      )}

      {sections.length === 0 && editingId !== 'new' ? (
        <EmptyState title="مفيش أقسام">اضغطي على "إضافة قسم" علشان تبدأي.</EmptyState>
      ) : (
        <ul className="list">
          {sections.map((section, index) => (
            <li key={section.id}>
              {editingId === section.id ? (
                <div className="row row--editing" style={{ '--row-color': section.color }}>
                  <SectionForm
                    initial={section}
                    submitLabel="حفظ"
                    onSubmit={(values) => handleUpdate(section.id, values)}
                    onCancel={() => setEditingId(null)}
                  />
                </div>
              ) : (
                <div className="row" style={{ '--row-color': section.color }}>
                  <div className="row__main">
                    <Link className="row__title" to={`/sections/${section.id}`}>
                      {section.name}
                    </Link>
                    <span className="row__meta">
                      {pageCountLabel(counts[section.id] ?? 0)}
                    </span>
                  </div>
                  <div className="row__actions">
                    <button
                      className="btn btn--small"
                      type="button"
                      aria-label={`نقل ${section.name} لفوق`}
                      onClick={() => handleMove(index, -1)}
                      disabled={busy || index === 0}
                    >
                      ↑
                    </button>
                    <button
                      className="btn btn--small"
                      type="button"
                      aria-label={`نقل ${section.name} لتحت`}
                      onClick={() => handleMove(index, 1)}
                      disabled={busy || index === sections.length - 1}
                    >
                      ↓
                    </button>
                    <button
                      className="btn btn--small"
                      type="button"
                      onClick={() => setEditingId(section.id)}
                      disabled={busy}
                    >
                      تعديل
                    </button>
                    <button
                      className="btn btn--small btn--danger-outline"
                      type="button"
                      onClick={() => setDeleting(section)}
                      disabled={busy}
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
          title="متأكدة إنك هتحذفي القسم؟"
          message={
            deletingCount > 0
              ? `هتحذفي قسم "${deleting.name}" وكل الصفحات اللي جواه (${pageCountLabel(deletingCount)}). مش هينفع ترجّعيهم.`
              : `هتحذفي قسم "${deleting.name}". مش هينفع ترجّعيه.`
          }
          busy={deleteBusy}
          error={deleteError}
          onConfirm={handleConfirmDelete}
          onCancel={closeDeleteDialog}
        />
      )}
    </Paper>
  )
}
