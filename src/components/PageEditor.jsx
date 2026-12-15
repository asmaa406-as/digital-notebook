import { useRef, useState } from 'react'
import { useAuth } from '../services/auth-context.js'
import { updatePageContent } from '../services/notebookApi.js'
import { removeImages } from '../services/imageUpload.js'
import { createPageSession } from '../services/pageSession.js'
import { usePageSessionGuards } from '../services/usePageSessionGuards.js'
import { BLOCK_LABELS, CONTENT_VERSION, LIMITS, createBlock } from '../services/content.js'
import ConfirmDialog from './ConfirmDialog.jsx'
import ConflictDialog from './ConflictDialog.jsx'
import SaveStatus from './SaveStatus.jsx'
import BlockFrame from './blocks/BlockFrame.jsx'
import TextBlockEditor from './blocks/TextBlockEditor.jsx'
import ChecklistEditor from './blocks/ChecklistEditor.jsx'
import ImageBlockEditor from './blocks/ImageBlockEditor.jsx'
import LinkBlockEditor from './blocks/LinkBlockEditor.jsx'

function BlockBody({ block, userId, onChange, onUploaded }) {
  switch (block.type) {
    case 'text':
      return <TextBlockEditor html={block.html} onChange={(html) => onChange({ html })} />
    case 'checklist':
      return <ChecklistEditor items={block.items} onChange={(items) => onChange({ items })} />
    case 'image':
      return (
        <ImageBlockEditor
          block={block}
          userId={userId}
          onChange={onChange}
          onUploaded={onUploaded}
        />
      )
    case 'link':
      return <LinkBlockEditor block={block} onChange={onChange} />
    default:
      return null
  }
}

function leaveMessage({ status, message }) {
  switch (status) {
    case 'offline':
      return 'مفيش اتصال بالإنترنت، فالتعديلات الأخيرة لسه ماتحفظتش.'
    case 'conflict':
      return 'الصفحة اتعدّلت من مكان تاني، والتعديلات الأخيرة لسه ماتحفظتش.'
    case 'invalid':
      return `التعديلات الأخيرة مش هتتحفظ: ${message}`
    default:
      return 'معرفناش نحفظ التعديلات الأخيرة.'
  }
}

// Auto-saves through a page session. Nothing is shown as saved until the database confirms.
export default function PageEditor({
  pageId,
  initialContent,
  initialUpdatedAt,
  onExit,
  onReloadLatest,
}) {
  const { user } = useAuth()
  const [blocks, setBlocks] = useState(initialContent.blocks)
  const [saveState, setSaveState] = useState({ status: 'idle', message: '', unsaved: false })
  const [deleting, setDeleting] = useState(null)
  const [exitAsking, setExitAsking] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [reloading, setReloading] = useState(false)
  const [reloadError, setReloadError] = useState('')
  const blocksRef = useRef(initialContent.blocks)

  // The save logic lives in a plain object (see services/pageSession.js).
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

  function applyBlocks(updater) {
    const next = updater(blocksRef.current)
    blocksRef.current = next
    setBlocks(next)
    session.change({ version: CONTENT_VERSION, blocks: next })
  }

  function updateBlock(id, patch) {
    applyBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  }

  function addBlock(type) {
    if (blocksRef.current.length >= LIMITS.blocks) return
    applyBlocks((prev) => [...prev, createBlock(type)])
  }

  function moveBlock(index, delta) {
    const target = index + delta
    if (target < 0 || target >= blocksRef.current.length) return
    applyBlocks((prev) => {
      const next = [...prev]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  function confirmDeleteBlock() {
    const id = deleting.id
    setDeleting(null)
    applyBlocks((prev) => prev.filter((b) => b.id !== id))
  }

  function finishExit() {
    session.discardUnsavedUploads()
    onExit({ content: session.getSaved(), updatedAt: session.getUpdatedAt() })
  }

  async function handleExit() {
    setExiting(true)
    const status = await controller.flush()
    setExiting(false)
    if (status === 'saved' || status === 'idle') {
      finishExit()
    } else {
      setExitAsking(true)
    }
  }

  // One dialog serves both ways of leaving: the "back to view" button and moving to another page.
  const leaveOpen = exitAsking || guards.leaveBlocked

  function confirmLeave() {
    if (guards.leaveBlocked) {
      guards.leave()
    } else {
      setExitAsking(false)
      finishExit()
    }
  }

  function stayHere() {
    if (guards.leaveBlocked) guards.stay()
    setExitAsking(false)
  }

  async function handleReloadLatest() {
    setReloading(true)
    setReloadError('')
    const ok = await onReloadLatest()
    if (!ok) {
      setReloadError('معرفناش نحمّل النسخة الأحدث. جرّبي تاني.')
      setReloading(false)
      return
    }
    session.discardUnsavedUploads()
  }

  const { status } = saveState
  const canSaveNow = saveState.unsaved && status !== 'saving' && status !== 'conflict'

  return (
    <div>
      <div className="savebar">
        <SaveStatus status={status} message={saveState.message} />
        <div className="form-buttons">
          <button
            className="btn btn--small btn--primary"
            type="button"
            onClick={() => controller.flush()}
            disabled={!canSaveNow}
          >
            حفظ الآن
          </button>
          <button
            className="btn btn--small"
            type="button"
            onClick={handleExit}
            disabled={exiting}
          >
            {exiting ? 'جاري الحفظ…' : 'رجوع للعرض'}
          </button>
        </div>
      </div>

      {blocks.length === 0 && (
        <p className="form-note">الصفحة فاضية. ضيفي أول بلوك من الأزرار اللي تحت.</p>
      )}

      {blocks.map((block, index) => (
        <BlockFrame
          key={block.id}
          type={block.type}
          isFirst={index === 0}
          isLast={index === blocks.length - 1}
          onMove={(delta) => moveBlock(index, delta)}
          onDelete={() => setDeleting(block)}
        >
          <BlockBody
            block={block}
            userId={user.id}
            onChange={(patch) => updateBlock(block.id, patch)}
            onUploaded={(path) => session.registerUpload(path)}
          />
        </BlockFrame>
      ))}

      <div className="toolbar" role="group" aria-label="إضافة بلوك">
        {Object.entries(BLOCK_LABELS).map(([type, label]) => (
          <button
            key={type}
            className="btn btn--small"
            type="button"
            onClick={() => addBlock(type)}
            disabled={blocks.length >= LIMITS.blocks}
          >
            + {label}
          </button>
        ))}
      </div>

      {deleting && (
        <ConfirmDialog
          title="متأكدة إنك هتحذفي البلوك؟"
          message={`هتحذفي بلوك "${BLOCK_LABELS[deleting.type]}" من الصفحة. الحذف بيتحفظ تلقائياً بعد لحظات.`}
          onConfirm={confirmDeleteBlock}
          onCancel={() => setDeleting(null)}
        />
      )}

      {leaveOpen && (
        <ConfirmDialog
          title="فيه تعديلات لسه ماتحفظتش"
          message={`${leaveMessage(saveState)} لو كمّلتي دلوقتي هتضيع.`}
          confirmLabel="أيوه، اتركي التعديلات"
          cancelLabel="لا، خليني هنا"
          onConfirm={confirmLeave}
          onCancel={stayHere}
        />
      )}

      {status === 'conflict' && !leaveOpen && (
        <ConflictDialog
          busy={reloading}
          error={reloadError}
          onReload={handleReloadLatest}
          onOverwrite={() => controller.resolveConflictByOverwriting()}
        />
      )}
    </div>
  )
}
