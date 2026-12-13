import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LIMITS,
  computeImageCleanup,
  contentForSave,
  createBlock,
  imagePaths,
  normalizeContent,
  validateContent,
} from '../src/services/content.js'

const A = '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png'
const B = '11111111-1111-4111-8111-111111111111/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.jpg'

const withImages = (...paths) => ({
  blocks: paths.map((path) => ({ ...createBlock('image'), path })),
})

test('normalizeContent copes with empty or broken stored data', () => {
  assert.deepEqual(normalizeContent({}), { version: 1, blocks: [] })
  assert.deepEqual(normalizeContent(null), { version: 1, blocks: [] })
  assert.deepEqual(normalizeContent({ blocks: [1, null, 'x', { type: 'evil' }] }).blocks, [])
})

test('normalizeContent clears image paths that do not look like ours', () => {
  const n = normalizeContent({ blocks: [{ id: 'b', type: 'image', path: '../../etc/passwd' }] })
  assert.equal(n.blocks[0].path, '')
  assert.equal(normalizeContent({ blocks: [{ type: 'image', path: A }] }).blocks[0].path, A)
})

test('validateContent rejects unsafe or oversized content', () => {
  const link = createBlock('link')
  link.url = 'javascript:alert(1)'
  assert.notEqual(validateContent({ blocks: [link] }), '')
  link.url = 'https://example.com/'
  assert.equal(validateContent({ blocks: [link] }), '')

  const big = createBlock('text')
  big.html = 'x'.repeat(LIMITS.textHtml + 1)
  assert.notEqual(validateContent({ blocks: [big] }), '')

  const many = { blocks: Array.from({ length: LIMITS.blocks + 1 }, () => createBlock('text')) }
  assert.notEqual(validateContent(many), '')
})

test('contentForSave leaves out empty placeholder blocks only', () => {
  const emptyLink = createBlock('link')
  const emptyImage = createBlock('image')
  const text = createBlock('text')
  const filledLink = { ...createBlock('link'), url: 'https://example.com/' }
  const { content, skipped } = contentForSave({
    version: 1,
    blocks: [text, emptyLink, filledLink, emptyImage],
  })
  assert.equal(skipped, 2)
  assert.deepEqual(content.blocks.map((b) => b.id), [text.id, filledLink.id])
  assert.equal(validateContent(content), '')
})

test('image cleanup removes unused files after a save', () => {
  const r = computeImageCleanup({
    previouslySaved: withImages(A),
    uploads: new Set(),
    saved: withImages(),
    latest: withImages(),
  })
  assert.deepEqual(r.remove, [A])
})

test('image cleanup never removes an image the editor still wants', () => {
  // B was uploaded while a save of older content was running
  const r = computeImageCleanup({
    previouslySaved: withImages(),
    uploads: new Set([B]),
    saved: withImages(),
    latest: withImages(B),
  })
  assert.deepEqual(r.remove, [])
  assert.deepEqual([...r.keepTracking], [B])
})

test('image cleanup stops tracking files that were saved, and removes abandoned uploads', () => {
  const r = computeImageCleanup({
    previouslySaved: withImages(),
    uploads: new Set([A, B]),
    saved: withImages(A),
    latest: withImages(A),
  })
  assert.deepEqual(r.remove, [B])
  assert.equal(r.keepTracking.size, 0)
  assert.deepEqual([...imagePaths(withImages(A, B))].sort(), [A, B].sort())
})
