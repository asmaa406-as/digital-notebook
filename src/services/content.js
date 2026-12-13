import { safeHttpUrl } from './urlUtils.js'

// pages.content shape: { version: 1, blocks: [ { id, type, ... } ] }
//   text      { html }                      rich text (Tiptap), stored as HTML
//   checklist { items: [{ id, text, done }] }
//   image     { path, caption }             path inside the private bucket
//   link      { url, title }                saved link; YouTube gets a preview
export const CONTENT_VERSION = 1

export const BLOCK_LABELS = {
  text: 'نص',
  checklist: 'قائمة مهام',
  image: 'صورة',
  link: 'رابط / فيديو',
}

export const LIMITS = {
  blocks: 100,
  textHtml: 50000,
  checklistItems: 100,
  itemText: 500,
  caption: 300,
  linkTitle: 200,
}

const IMAGE_PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/i

export function newId() {
  return crypto.randomUUID()
}

const asString = (v) => (typeof v === 'string' ? v : '')

export function createBlock(type) {
  const id = newId()
  switch (type) {
    case 'text':
      return { id, type, html: '' }
    case 'checklist':
      return { id, type, items: [{ id: newId(), text: '', done: false }] }
    case 'image':
      return { id, type, path: '', caption: '' }
    case 'link':
      return { id, type, url: '', title: '' }
    default:
      return null
  }
}

function normalizeBlock(raw) {
  if (!raw || typeof raw !== 'object') return null
  const id = typeof raw.id === 'string' && raw.id ? raw.id : newId()
  switch (raw.type) {
    case 'text':
      return { id, type: 'text', html: asString(raw.html) }
    case 'checklist': {
      const items = Array.isArray(raw.items)
        ? raw.items
            .filter((i) => i && typeof i === 'object')
            .map((i) => ({
              id: typeof i.id === 'string' && i.id ? i.id : newId(),
              text: asString(i.text),
              done: i.done === true,
            }))
        : []
      return { id, type: 'checklist', items }
    }
    case 'image':
      return {
        id,
        type: 'image',
        path: IMAGE_PATH.test(asString(raw.path)) ? raw.path : '',
        caption: asString(raw.caption),
      }
    case 'link':
      return { id, type: 'link', url: asString(raw.url), title: asString(raw.title) }
    default:
      return null
  }
}

// Accepts whatever is stored (including the default '{}') and returns a clean model.
export function normalizeContent(raw) {
  const blocks =
    raw && typeof raw === 'object' && Array.isArray(raw.blocks)
      ? raw.blocks.map(normalizeBlock).filter(Boolean)
      : []
  return { version: CONTENT_VERSION, blocks }
}

// Returns an Arabic error message, or '' when the content can be saved.
export function validateContent(content) {
  const { blocks } = content
  if (blocks.length > LIMITS.blocks) {
    return `الصفحة فيها بلوكات كتير. الحد الأقصى ${LIMITS.blocks}.`
  }
  for (const block of blocks) {
    if (block.type === 'text' && block.html.length > LIMITS.textHtml) {
      return 'فيه بلوك نص طويل أوي. قسّميه على أكتر من بلوك.'
    }
    if (block.type === 'checklist') {
      if (block.items.length > LIMITS.checklistItems) {
        return `قائمة المهام فيها عناصر كتير. الحد الأقصى ${LIMITS.checklistItems}.`
      }
      if (block.items.some((i) => i.text.length > LIMITS.itemText)) {
        return `فيه عنصر في قائمة المهام طويل أوي. الحد الأقصى ${LIMITS.itemText} حرف.`
      }
    }
    if (block.type === 'image') {
      if (!block.path) return 'فيه بلوك صورة من غير صورة. ارفعي صورة أو احذفي البلوك.'
      if (block.caption.length > LIMITS.caption) {
        return `وصف الصورة طويل أوي. الحد الأقصى ${LIMITS.caption} حرف.`
      }
    }
    if (block.type === 'link') {
      if (!safeHttpUrl(block.url, { allowBare: false })) {
        return 'فيه بلوك رابط فاضي أو رابطه مش صالح. لازم يبدأ بـ http أو https.'
      }
      if (block.title.length > LIMITS.linkTitle) {
        return `عنوان الرابط طويل أوي. الحد الأقصى ${LIMITS.linkTitle} حرف.`
      }
    }
  }
  return ''
}

export function imagePaths(content) {
  return new Set(
    content.blocks.filter((b) => b.type === 'image' && b.path).map((b) => b.path),
  )
}

// A block the user just added and has not filled in yet (no link, no picture).
// It stays in the editor, but is not stored until it has something in it.
export function isPlaceholder(block) {
  return (
    (block.type === 'link' && block.url.trim() === '') ||
    (block.type === 'image' && !block.path)
  )
}

export function contentForSave(content) {
  const blocks = content.blocks.filter((b) => !isPlaceholder(b))
  return {
    content: { version: content.version, blocks },
    skipped: content.blocks.length - blocks.length,
  }
}

// Which uploaded images can be deleted from Storage after a confirmed save?
// A file is never removed while the saved OR the latest (possibly unsaved) content uses it.
export function computeImageCleanup({ previouslySaved, uploads, saved, latest }) {
  const inSaved = imagePaths(saved)
  const inLatest = imagePaths(latest)
  const candidates = new Set([...imagePaths(previouslySaved), ...uploads])
  const remove = [...candidates].filter((p) => !inSaved.has(p) && !inLatest.has(p))
  // uploaded in this session, not stored yet, but still wanted by the editor
  const keepTracking = new Set([...uploads].filter((p) => !inSaved.has(p) && inLatest.has(p)))
  return { remove, keepTracking }
}
