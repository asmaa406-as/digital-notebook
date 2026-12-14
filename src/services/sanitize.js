import DOMPurify from 'dompurify'
import { safeHttpUrl } from './urlUtils.js'

// Rich text is stored as HTML. It is sanitized every time it is rendered,
// because stored data can never be assumed to be clean.
const CONFIG = {
  ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'b', 'i', 'h2', 'h3', 'ul', 'ol', 'li', 'a'],
  ALLOWED_ATTR: ['href'],
  ALLOW_DATA_ATTR: false,
  ALLOWED_URI_REGEXP: /^https?:/i,
}

function hardenLinks(node) {
  if (node.tagName !== 'A') return
  const href = node.getAttribute('href')
  const safe = href ? safeHttpUrl(href, { allowBare: false }) : null
  if (!safe) {
    node.removeAttribute('href')
    return
  }
  node.setAttribute('href', safe)
  node.setAttribute('target', '_blank')
  node.setAttribute('rel', 'noopener noreferrer')
}

// Takes a DOMPurify instance so tests can give it one that runs in Node (with jsdom).
export function createSanitizer(purify) {
  let ready = false
  return function sanitize(html) {
    if (!ready) {
      purify.addHook('afterSanitizeAttributes', hardenLinks)
      ready = true
    }
    return purify.sanitize(typeof html === 'string' ? html : '', CONFIG)
  }
}

export const sanitizeRichText = createSanitizer(DOMPurify)
