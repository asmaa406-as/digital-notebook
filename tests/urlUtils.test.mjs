import test from 'node:test'
import assert from 'node:assert/strict'
import { safeHttpUrl, youtubeId } from '../src/services/urlUtils.js'

test('accepts normal web links and adds https to bare domains', () => {
  assert.equal(safeHttpUrl('https://example.com'), 'https://example.com/')
  assert.equal(safeHttpUrl('example.com/a?b=1'), 'https://example.com/a?b=1')
  assert.equal(safeHttpUrl('example.com', { allowBare: false }), null)
})

test('rejects dangerous or malformed links', () => {
  const bad = [
    'javascript:alert(1)',
    ' JaVaScRiPt:alert(1)',
    'java\tscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'file:///etc/passwd',
    'ftp://example.com',
    'vbscript:x',
    'http://',
    'https://exa mple.com',
    '//evil.com/x',
    'localhost:3000',
    '',
  ]
  for (const url of bad) assert.equal(safeHttpUrl(url, { allowBare: false }), null, url)
  for (const url of ['javascript:alert(1)', 'JAVASCRIPT:alert(1)', 'data:text/html;base64,xx']) {
    assert.equal(safeHttpUrl(url), null, url)
  }
  assert.equal(safeHttpUrl('https://a.com/' + 'x'.repeat(3000)), null)
})

test('recognizes YouTube links and nothing else', () => {
  const id = 'dQw4w9WgXcQ'
  assert.equal(youtubeId(`https://www.youtube.com/watch?v=${id}`), id)
  assert.equal(youtubeId(`https://youtu.be/${id}?t=5`), id)
  assert.equal(youtubeId(`https://youtube.com/shorts/${id}`), id)
  assert.equal(youtubeId(`https://m.youtube.com/embed/${id}`), id)
  assert.equal(youtubeId(`https://youtube.com.evil.com/watch?v=${id}`), null)
  assert.equal(youtubeId(`https://evil.com/watch?v=${id}`), null)
  assert.equal(youtubeId('https://www.youtube.com/watch?v=short'), null)
  assert.equal(youtubeId('https://www.youtube.com/watch?v="><script>alert(1)'), null)
})
