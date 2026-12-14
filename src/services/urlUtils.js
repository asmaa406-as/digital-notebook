export const MAX_URL_LENGTH = 2048

// Whitespace and control characters (code points 0-31 and 127) never belong inside a URL.
function hasForbiddenChars(text) {
  for (const char of text) {
    const code = char.codePointAt(0)
    if (code <= 0x1f || code === 0x7f || /\s/.test(char)) return true
  }
  return false
}

// Returns a normalized absolute http(s) URL, or null if the input is not safe.
// allowBare: accept "example.com" and turn it into "https://example.com".
// Anything with another scheme (javascript:, data:, file:, ...) is rejected.
export function safeHttpUrl(input, { allowBare = true } = {}) {
  if (typeof input !== 'string') return null
  const trimmed = input.trim()
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return null
  if (hasForbiddenChars(trimmed)) return null

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
  if (!hasScheme && !allowBare) return null
  const candidate = hasScheme ? trimmed : `https://${trimmed}`

  let url
  try {
    url = new URL(candidate)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  if (!url.hostname) return null
  return url.href
}

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
])
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/

// Returns the video id for supported YouTube links, otherwise null.
export function youtubeId(input) {
  const href = safeHttpUrl(input, { allowBare: false })
  if (!href) return null
  const url = new URL(href)
  if (!YOUTUBE_HOSTS.has(url.hostname)) return null

  let id = null
  if (url.hostname === 'youtu.be') {
    id = url.pathname.split('/')[1]
  } else if (url.pathname === '/watch') {
    id = url.searchParams.get('v')
  } else {
    const [, kind, value] = url.pathname.split('/')
    if (kind === 'embed' || kind === 'shorts' || kind === 'live') id = value
  }
  return id && YOUTUBE_ID.test(id) ? id : null
}
