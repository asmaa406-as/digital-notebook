import { useRef, useState } from 'react'
import EmptyState from './EmptyState.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import ConflictDialog from './ConflictDialog.jsx'
import SaveStatus from './SaveStatus.jsx'
import BlockView from './blocks/BlockView.jsx'
import { updatePageContent } from '../services/notebookApi.js'
import { removeImages } from '../services/imageUpload.js'
import { createPageSession } from '../services/pageSession.js'
import { usePageSessionGuards } from '../services/usePageSessionGuards.js'
import { CONTENT_VERSION } from '../services/content.js'

// View mode. Checklist items can be ticked here; the change is saved like any other edit
// (same auto-save, same protection against overwriting a newer version).
export default function PageReader({ pageId, initialContent, initialUpdatedAt, onEdit, onReloadLatest }) {
  const [blocks, setBlocks] = useState(initialContent.blocks)
  const [saveState, setSaveState] = useState({ status: 'idle', message: '', unsaved: false })
  const [opening, setOpening] = useState(false)
  const [editNote, setEditNote] = useState('')
  const [reloading, setReloading] = useState(false)
  const [reloadError, setReloadError] = useState('')
  const blocksRef = useRef(initialContent.blocks)

  const [session] = useState(() =>
    createPageSession({
      pageId,
      initialContent,
      initialUpdatedAt,
      updatePageContent,
      removeImages,
      online: typeof navigator === 'undefined' ? true : navigator.onLine,
      onStatus: setSaveState,
    }),
  )
  const controller = session.controller
  const guards = usePageSessionGuards(session, saveState)

  function toggleItem(blockId, itemId, done) {
    const next = blocksRef.current.map((block) =>
      block.type === 'checklist' && block.id === blockId
        ? {
            ...block,
            items: block.items.map((item) => (item.id === itemId ? { ...item, done } : item)),
          }
        : block,
    )
    blocksRef.current = next
    setBlocks(next)
    session.change({ version: CONTENT_VERSION, blocks: next })
  }

  // Opening the editor starts from what the database has, so unsaved ticks must be saved first.
  async function handleEdit() {
    setEditNote('')
    setOpening(true)
    const status = await controller.flush()
    setOpening(false)
    if (status === 'saved' || status === 'idle') {
      onEdit({ content: session.getSaved(), updatedAt: session.getUpdatedAt() })
    } else {
      setEditNote('آخر تعديل لسه ماتحفظش. استني لحد ما يتحفظ وبعدين افتحي التعديل.')
    }
  }

  async function handleReloadLatest() {
    setReloading(true)
    setReloadError('')
    const ok = await onReloadLatest()
    if (!ok) {
      setReloadError('معرفناش نحمّل النسخة الأحدث. جرّبي تاني.')
      setReloading(false)
    }
  }

  const { status } = saveState

  return (
    <>
      <div className="toolbar">
        <button
          className="btn btn--primary btn--small"
          type="button"
          onClick={handleEdit}
          disabled={opening}
        >
          {opening ? 'جاري الحفظ…' : 'تعديل المحتوى'}
        </button>
        {status !== 'idle' && <SaveStatus status={status} message={saveState.message} />}
      </div>

      {editNote && (
        <p className="form-error" role="alert">
          {editNote}
        </p>
      )}

      {blocks.length === 0 ? (
        <EmptyState title="الصفحة فاضية">
          اضغطي على "تعديل المحتوى" علشان تضيفي نص أو صورة أو رابط.
        </EmptyState>
      ) : (
        blocks.map((block) => (
          <div key={block.id} className="block-view">
            <BlockView
              block={block}
              onToggleItem={(itemId, done) => toggleItem(block.id, itemId, done)}
            />
          </div>
        ))
      )}

      {guards.leaveBlocked && (
        <ConfirmDialog
          title="فيه تعديل لسه ماتحفظش"
          message="آخر تعديل مااتحفظش (مفيش اتصال أو حصلت مشكلة). لو كمّلتي دلوقتي هيضيع."
          confirmLabel="أيوه، اتركي التعديل"
          cancelLabel="لا، خليني هنا"
          onConfirm={guards.leave}
          onCancel={guards.stay}
        />
      )}

      {status === 'conflict' && !guards.leaveBlocked && (
        <ConflictDialog
          busy={reloading}
          error={reloadError}
          onReload={handleReloadLatest}
          onOverwrite={() => controller.resolveConflictByOverwriting()}
        />
      )}
    </>
  )
}
