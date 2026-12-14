// Shared helpers for tests that need a fake clock.
export const settle = async () => {
  for (let i = 0; i < 30; i += 1) await Promise.resolve()
}

export function fakeTimers() {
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
