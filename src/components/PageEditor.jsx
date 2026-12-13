import { useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import { useAuth } from '../services/auth-context.js'
import { updatePageContent } from '../services/notebookApi.js'
import { removeImages } from '../services/imageUpload.js'
import { createSaveController } from '../services/saveController.js'
import { useOnlineStatus } from '../services/useOnlineStatus.js'
import {
  BLOCK_LABELS,
  CONTENT_VERSION,
  LIMITS,
  computeImageCleanup,
  contentForSave,
  createBlock,
  imagePaths,
  validateContent,
} from '../services/content.js'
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

// Auto-saves through a save controller. Nothing is shown as saved until the database confirms.
export default function PageEditor({
  pageId,
  initialContent,
  initialUpdatedAt,
  onExit,
  onReloadLatest,
}) {
  const { user } = useAuth()
  const online = useOnlineStatus()
  const [blocks, setBlocks] = useState(initialContent.blocks)
  const [saveState, setSaveState] = useState({ status: 'idle', message: '', unsaved: false })
  const [deleting, setDeleting] = useState(null)
  const [leave, setLeave] = useState(null) // null | 'exit' | 'blocker'
  const [exiting, setExiting] = useState(false)
  const [reloading, setReloading] = useState(false)
  const [reloadError, setReloadError] = useState('')

  const blocksRef = useRef(initialContent.blocks)
  const latestRef = useRef(initialContent) // what the editor shows right now
  const savedRef = useRef(initialContent) // last content the database confirmed
  const updatedAtRef = useRef(initialUpdatedAt) // version of the page we started from
  const uploadsRef = useRef(new Set()) // images uploaded here and not stored yet

  const [controller] = useState(() =>
    createSaveController({
      online: typeof navigator === 'undefined' ? true : navigator.onLine,
      onStatus: setSaveState,
      save: async (content, { force }) => {
        // Empty placeholder blocks stay in the editor but are not stored yet.
        const { content: toSave, skipped } = contentForSave(content)
        const note = skipped > 0 ? 'فيه بلوك فاضي لسه مش محفوظ.' : ''

        const problem = validateContent(toSave)
        if (problem) return { invalid: true, message: problem }

        // Same as what the database already confirmed: nothing to send.
        if (JSON.stringify(toSave) === JSON.stringify(savedRef.current)) {
          return { ok: true, note }
        }

        const result = await updatePageContent(
          pageId,
          toSave,
          force ? null : updatedAtRef.current,
        )
        if (result.conflict) return { conflict: true }
        if (!result.ok) return { error: true }

        updatedAtRef.current = result.updatedAt

        // Delete images nobody uses any more, but never one the editor still wants.
        const { remove, keepTracking } = computeImageCleanup({
          previouslySaved: savedRef.current,
          uploads: uploadsRef.current,
          saved: toSave,
          latest: latestRef.current,
        })
        if (remove.length) removeImages(remove).catch(() => {})
        uploadsRef.current = keepTracking
        savedRef.current = toSave

        return { ok: true, note }
      },
    }),
  )

  useEffect(() => {
    controller.setOnline(online)
  }, [controller, online])

  // Save right away when the tab goes to the background or closes (phones kill tabs).
  useEffect(() => {
    function flushIfHidden() {
      if (document.visibilityState === 'hidden') controller.flush()
    }
    function flushNow() {
      controller.flush()
    }
    document.addEventListener('visibilitychange', flushIfHidden)
    window.addEventListener('pagehide', flushNow)
    return () => {
      document.removeEventListener('visibilitychange', flushIfHidden)
      window.removeEventListener('pagehide', flushNow)
      controller.dispose()
    }
  }, [controller])

  // Browser warning when the tab is closed with unsaved changes.
  useEffect(() => {
    if (!saveState.unsaved) return undefined
    function warn(e) {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saveState.unsaved])

  function discardUnsavedUploads() {
    const keep = imagePaths(savedRef.current)
    const orphans = [...uploadsRef.current].filter((p) => !keep.has(p))
    if (orphans.length) removeImages(orphans).catch(() => {})
    uploadsRef.current = new Set()
  }

  // Leaving to another page inside the app: save first, ask only if that fails.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      controller.hasUnsaved() && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (blocker.state !== 'blocked') return undefined
    let cancelled = false
    controller.flush().then((status) => {
      if (cancelled) return
      if (status === 'saved' || status === 'idle') {
        blocker.proceed()
      } else {
        setLeave('blocker')
      }
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocker.state])

  function applyBlocks(updater) {
    const next = updater(blocksRef.current)
    blocksRef.current = next
    setBlocks(next)
    const content = { version: CONTENT_VERSION, blocks: next }
    latestRef.current = content
    controller.change(content)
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
    discardUnsavedUploads()
    onExit({ content: savedRef.current, updatedAt: updatedAtRef.current })
  }

  async function handleExit() {
    setExiting(true)
    const status = await controller.flush()
    setExiting(false)
    if (status === 'saved' || status === 'idle') {
      finishExit()
    } else {
      setLeave('exit')
    }
  }

  function confirmLeave() {
    if (leave === 'blocker') {
      discardUnsavedUploads()
      setLeave(null)
      if (blocker.state === 'blocked') blocker.proceed()
    } else {
      setLeave(null)
      finishExit()
    }
  }

  function stayHere() {
    if (leave === 'blocker' && blocker.state === 'blocked') blocker.reset()
    setLeave(null)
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
    discardUnsavedUploads()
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
            onUploaded={(path) => uploadsRef.current.add(path)}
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

      {leave && (
        <ConfirmDialog
          title="فيه تعديلات لسه ماتحفظتش"
          message={`${leaveMessage(saveState)} لو كمّلتي دلوقتي هتضيع.`}
          confirmLabel="أيوه، اتركي التعديلات"
          cancelLabel="لا، خليني هنا"
          onConfirm={confirmLeave}
          onCancel={stayHere}
        />
      )}

      {status === 'conflict' && !leave && (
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
