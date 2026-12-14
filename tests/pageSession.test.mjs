import test from 'node:test'
import assert from 'node:assert/strict'
import { createPageSession } from '../src/services/pageSession.js'
import { createBlock } from '../src/services/content.js'
import { fakeTimers, settle } from './helpers.mjs'

const A = '11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png'
const B = '11111111-1111-4111-8111-111111111111/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.jpg'

const empty = { version: 1, blocks: [] }
const textBlock = (html) => ({ ...createBlock('text'), html })
const imageBlock = (path) => ({ ...createBlock('image'), path })
const doc = (...blocks) => ({ version: 1, blocks })

function setup({ initial = empty, update, startedAt = 'v1' } = {}) {
  const clock = fakeTimers()
  const updates = []
  const removed = []
  let counter = 1
  const session = createPageSession({
    pageId: 'page-1',
    initialContent: initial,
    initialUpdatedAt: startedAt,
    timers: clock.timers,
    updatePageContent: async (id, content, expected) => {
      updates.push({ id, content, expected })
      if (update) return update(content, expected)
      counter += 1
      return { ok: true, updatedAt: `v${counter}` }
    },
    removeImages: async (paths) => {
      removed.push(...paths)
      return { error: null }
    },
  })
  return { session, clock, updates, removed }
}

test('saves the content and sends the version it started from', async () => {
  const t = setup()
  t.session.change(doc(textBlock('<p>hi</p>')))
  await t.clock.advance(1500)
  assert.equal(t.updates.length, 1)
  assert.equal(t.updates[0].expected, 'v1')
  assert.equal(t.session.controller.getState().status, 'saved')
  assert.equal(t.session.getUpdatedAt(), 'v2')
})

test('the next save uses the newer version, not the original one', async () => {
  const t = setup()
  t.session.change(doc(textBlock('<p>one</p>')))
  await t.clock.advance(1500)
  t.session.change(doc(textBlock('<p>two</p>')))
  await t.clock.advance(1500)
  assert.deepEqual(t.updates.map((u) => u.expected), ['v1', 'v2'])
})

test('a page changed elsewhere is reported as a conflict, not overwritten', async () => {
  const t = setup({ update: () => ({ conflict: true }) })
  t.session.change(doc(textBlock('<p>mine</p>')))
  await t.clock.advance(1500)
  assert.equal(t.session.controller.getState().status, 'conflict')
  assert.equal(t.session.getSaved().blocks.length, 0, 'nothing is treated as saved')
})

test('overwriting after a conflict skips the version check', async () => {
  let first = true
  const t = setup({
    update: (content, expected) => {
      if (first) {
        first = false
        return { conflict: true }
      }
      return { ok: true, updatedAt: 'v9' }
    },
  })
  t.session.change(doc(textBlock('<p>mine</p>')))
  await t.clock.advance(1500)
  assert.equal(await t.session.controller.resolveConflictByOverwriting(), 'saved')
  assert.equal(t.updates[1].expected, null)
  assert.equal(t.session.getUpdatedAt(), 'v9')
})

test('empty link or image blocks are kept in the editor but not stored', async () => {
  const t = setup()
  t.session.change(doc(textBlock('<p>x</p>'), createBlock('link'), createBlock('image')))
  await t.clock.advance(1500)
  assert.equal(t.updates[0].content.blocks.length, 1)
  const { status, message } = t.session.controller.getState()
  assert.equal(status, 'saved')
  assert.notEqual(message, '')
})

test('saving content that is identical to the stored one sends nothing', async () => {
  const t = setup({ initial: doc(textBlock('<p>same</p>')) })
  t.session.change(t.session.getSaved())
  await t.clock.advance(1500)
  assert.equal(t.updates.length, 0)
  assert.equal(t.session.controller.getState().status, 'saved')
})

test('images that were removed from the page are deleted only after the save is confirmed', async () => {
  const t = setup({ initial: doc(imageBlock(A)) })
  t.session.change(doc())
  assert.deepEqual(t.removed, [], 'not deleted before saving')
  await t.clock.advance(1500)
  assert.deepEqual(t.removed, [A])
})

test('a failed save never deletes any image', async () => {
  const t = setup({ initial: doc(imageBlock(A)), update: () => ({ error: true }) })
  t.session.change(doc())
  await t.clock.advance(1500)
  assert.equal(t.session.controller.getState().status, 'error')
  assert.deepEqual(t.removed, [])
})

test('an image uploaded while a save is running is not deleted by that save', async () => {
  let release
  const gate = new Promise((r) => {
    release = r
  })
  let calls = 0
  const t = setup({
    update: async () => {
      calls += 1
      if (calls === 1) await gate
      return { ok: true, updatedAt: `v${calls + 1}` }
    },
  })
  t.session.change(doc(textBlock('<p>first</p>')))
  await t.clock.advance(1500) // first save is now waiting on the gate

  t.session.registerUpload(B) // user uploads an image meanwhile...
  t.session.change(doc(textBlock('<p>first</p>'), imageBlock(B))) // ...and adds it to the page
  release()
  await settle()
  assert.deepEqual(t.removed, [], 'the new image must survive the first save')

  await t.clock.advance(1500) // second save stores the image
  assert.deepEqual(t.removed, [])
  assert.equal(t.session.getSaved().blocks.some((b) => b.path === B), true)
})

test('leaving without saving removes only uploads that were never stored', async () => {
  const t = setup({ initial: doc(imageBlock(A)) })
  t.session.registerUpload(B)
  t.session.discardUnsavedUploads()
  assert.deepEqual(t.removed, [B])
  assert.equal(t.session.getSaved().blocks[0].path, A, 'the stored image is untouched')
})
