import test from 'node:test'
import assert from 'node:assert/strict'
import { createSaveController } from '../src/services/saveController.js'

const settle = async () => {
  for (let i = 0; i < 30; i += 1) await Promise.resolve()
}

function fakeTimers() {
  let now = 0
  let nextId = 0
  const tasks = new Map()
  return {
    timers: {
      setTimeout(fn, ms) {
        nextId += 1
        tasks.set(nextId, { at: now + ms, fn })
        return nextId
      },
      clearTimeout(id) {
        tasks.delete(id)
      },
    },
    pendingCount: () => tasks.size,
    async advance(ms) {
      const target = now + ms
      for (;;) {
        const due = [...tasks.entries()]
          .filter(([, t]) => t.at <= target)
          .sort((a, b) => a[1].at - b[1].at)[0]
        if (!due) break
        now = due[1].at
        tasks.delete(due[0])
        due[1].fn()
        await settle()
      }
      now = target
      await settle()
    },
  }
}

function deferred() {
  let resolve
  const promise = new Promise((r) => {
    resolve = r
  })
  return { promise, resolve }
}

function setup(saveImpl, options = {}) {
  const clock = fakeTimers()
  const statuses = []
  const calls = []
  let active = 0
  let maxActive = 0
  const controller = createSaveController({
    timers: clock.timers,
    onStatus: (s) => statuses.push(s.status),
    save: async (data, opts) => {
      calls.push({ data, force: opts.force })
      active += 1
      maxActive = Math.max(maxActive, active)
      try {
        return await saveImpl(data, opts, calls.length)
      } finally {
        active -= 1
      }
    },
    ...options,
  })
  return { controller, clock, statuses, calls, maxActive: () => maxActive }
}

test('waits for a pause in typing, then saves only the latest content once', async () => {
  const t = setup(async () => ({ ok: true }))
  t.controller.change('a')
  await t.clock.advance(500)
  t.controller.change('ab')
  await t.clock.advance(500)
  t.controller.change('abc')
  await t.clock.advance(1499)
  assert.equal(t.calls.length, 0)
  await t.clock.advance(1)
  assert.deepEqual(t.calls.map((c) => c.data), ['abc'])
  assert.equal(t.controller.getState().status, 'saved')
  assert.equal(t.controller.hasUnsaved(), false)
})

test('never reports "saved" before the save is confirmed', async () => {
  const gate = deferred()
  const t = setup(() => gate.promise)
  t.controller.change('x')
  await t.clock.advance(1500)
  assert.equal(t.controller.getState().status, 'saving')
  assert.ok(!t.statuses.includes('saved'))
  assert.equal(t.controller.hasUnsaved(), true)
  gate.resolve({ ok: true })
  await settle()
  assert.equal(t.controller.getState().status, 'saved')
})

test('only one request at a time, and the newest content always wins', async () => {
  const gates = [deferred(), deferred()]
  const t = setup((data, opts, n) => gates[n - 1].promise)
  t.controller.change('v1')
  await t.clock.advance(1500)
  assert.equal(t.calls.length, 1)

  // user keeps typing while the first request is still running
  t.controller.change('v2')
  t.controller.change('v3')
  await t.clock.advance(5000)
  assert.equal(t.calls.length, 1, 'no second request while the first is running')

  gates[0].resolve({ ok: true })
  await settle()
  assert.equal(t.controller.getState().status, 'dirty', 'v3 is not saved yet')
  assert.equal(t.controller.hasUnsaved(), true)

  await t.clock.advance(1500)
  assert.deepEqual(t.calls.map((c) => c.data), ['v1', 'v3'])
  gates[1].resolve({ ok: true })
  await settle()
  assert.equal(t.controller.getState().status, 'saved')
  assert.equal(t.maxActive(), 1)
})

test('a failed save keeps the content, retries with backoff, then succeeds', async () => {
  const t = setup(async (data, opts, n) => (n < 3 ? { error: true } : { ok: true }))
  t.controller.change('keep me')
  await t.clock.advance(1500)
  assert.equal(t.controller.getState().status, 'error')
  assert.equal(t.controller.hasUnsaved(), true)

  await t.clock.advance(2999)
  assert.equal(t.calls.length, 1)
  await t.clock.advance(1) // first retry after 3s
  assert.equal(t.calls.length, 2)
  assert.equal(t.controller.getState().status, 'error')

  await t.clock.advance(5999) // second retry after 6s
  assert.equal(t.calls.length, 2)
  await t.clock.advance(1)
  assert.equal(t.calls.length, 3)
  assert.equal(t.controller.getState().status, 'saved')
  assert.deepEqual(t.calls.map((c) => c.data), ['keep me', 'keep me', 'keep me'])
})

test('a save that throws is treated like a failure', async () => {
  const t = setup(async (data, opts, n) => {
    if (n === 1) throw new Error('network down')
    return { ok: true }
  })
  t.controller.change('x')
  await t.clock.advance(1500)
  assert.equal(t.controller.getState().status, 'error')
  await t.clock.advance(3000)
  assert.equal(t.controller.getState().status, 'saved')
})

test('offline: nothing is sent, nothing is called saved, and it saves when back online', async () => {
  const t = setup(async () => ({ ok: true }), { online: false })
  t.controller.change('offline edit')
  await t.clock.advance(10000)
  assert.equal(t.calls.length, 0)
  assert.equal(t.controller.getState().status, 'offline')
  assert.equal(t.controller.hasUnsaved(), true)

  t.controller.setOnline(true)
  await settle()
  assert.deepEqual(t.calls.map((c) => c.data), ['offline edit'])
  assert.equal(t.controller.getState().status, 'saved')
})

test('going offline cancels the pending save and keeps the content', async () => {
  const t = setup(async () => ({ ok: true }))
  t.controller.change('typed')
  t.controller.setOnline(false)
  await t.clock.advance(5000)
  assert.equal(t.calls.length, 0)
  assert.equal(t.controller.getState().status, 'offline')
  t.controller.setOnline(true)
  await settle()
  assert.equal(t.controller.getState().status, 'saved')
  assert.deepEqual(t.calls.map((c) => c.data), ['typed'])
})

test('conflict: stops, never retries by itself, overwrites only when the user chooses', async () => {
  const t = setup(async (data, opts) => (opts.force ? { ok: true } : { conflict: true }))
  t.controller.change('mine')
  await t.clock.advance(1500)
  assert.equal(t.controller.getState().status, 'conflict')

  await t.clock.advance(60000)
  assert.equal(t.calls.length, 1, 'no automatic retries on conflict')

  t.controller.change('mine, edited more')
  await t.clock.advance(5000)
  assert.equal(t.calls.length, 1, 'typing does not save over a conflict')
  assert.equal(t.controller.getState().status, 'conflict')

  const status = await t.controller.resolveConflictByOverwriting()
  assert.equal(status, 'saved')
  assert.equal(t.calls.length, 2)
  assert.equal(t.calls[1].force, true)
  assert.equal(t.calls[1].data, 'mine, edited more')
})

test('invalid content is not retried, but the next edit tries again', async () => {
  let valid = false
  const t = setup(async () => (valid ? { ok: true } : { invalid: true, message: 'too long' }))
  t.controller.change('bad')
  await t.clock.advance(1500)
  assert.deepEqual(t.controller.getState(), { status: 'invalid', message: 'too long', unsaved: true })
  await t.clock.advance(60000)
  assert.equal(t.calls.length, 1)

  valid = true
  t.controller.change('good')
  await t.clock.advance(1500)
  assert.equal(t.controller.getState().status, 'saved')
})

test('flush saves immediately and reports the final status', async () => {
  const t = setup(async () => ({ ok: true }))
  t.controller.change('leaving')
  const status = await t.controller.flush()
  assert.equal(status, 'saved')
  assert.deepEqual(t.calls.map((c) => c.data), ['leaving'])
  assert.equal(t.clock.pendingCount(), 0, 'no timers left behind')
})

test('flush waits for a running request, then saves what was typed meanwhile', async () => {
  const gate = deferred()
  const t = setup((data, opts, n) => (n === 1 ? gate.promise : { ok: true }))
  t.controller.change('one')
  await t.clock.advance(1500)
  t.controller.change('two')
  const flushed = t.controller.flush()
  gate.resolve({ ok: true })
  assert.equal(await flushed, 'saved')
  assert.deepEqual(t.calls.map((c) => c.data), ['one', 'two'])
  assert.equal(t.controller.hasUnsaved(), false)
})

test('flush reports failure instead of pretending', async () => {
  const t = setup(async () => ({ error: true }))
  t.controller.change('x')
  assert.equal(await t.controller.flush(), 'error')
  assert.equal(t.controller.hasUnsaved(), true)
})

test('flush with nothing to save does not send a request', async () => {
  const t = setup(async () => ({ ok: true }))
  assert.equal(await t.controller.flush(), 'idle')
  assert.equal(t.calls.length, 0)
})

test('dispose clears timers', async () => {
  const t = setup(async () => ({ ok: true }))
  t.controller.change('x')
  assert.equal(t.clock.pendingCount(), 1)
  t.controller.dispose()
  assert.equal(t.clock.pendingCount(), 0)
})
