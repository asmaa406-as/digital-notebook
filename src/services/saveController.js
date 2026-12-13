// Auto-save logic, independent from React so it can be tested on its own.
//
// Guarantees:
//  - at most ONE save request is in flight, so an older request can never finish
//    after (and overwrite) a newer one;
//  - every request carries the latest content;
//  - "saved" is reported only after save() confirms it;
//  - changes that fail, or happen while offline, stay pending and are retried;
//  - if the page was changed somewhere else, nothing is overwritten until the user decides.
//
// save(content, { force }) must resolve to one of:
//   { ok: true, note? }   the database confirmed the save
//   { conflict: true }    the stored page is newer than the one we started from
//   { invalid: true, message }   content cannot be saved as it is (no retry)
//   anything else / throws       treated as a failed attempt (retried later)
//
// Statuses: idle | dirty | saving | saved | offline | error | conflict | invalid

export function createSaveController({
  save,
  onStatus = () => {},
  debounceMs = 1500,
  retryBaseMs = 3000,
  retryMaxMs = 30000,
  online = true,
  timers = {
    setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
    clearTimeout: (id) => globalThis.clearTimeout(id),
  },
}) {
  let status = 'idle'
  let message = ''
  let pending = null // the latest content that is not confirmed yet
  let version = 0 // bumps on every change
  let inFlight = null
  let force = false
  let failures = 0
  let debounceTimer = null
  let retryTimer = null
  let isOnline = online

  const unsaved = () => pending !== null || inFlight !== null

  function setStatus(next, note = '') {
    status = next
    message = note
    onStatus({ status, message, unsaved: unsaved() })
  }

  function clearDebounce() {
    if (debounceTimer !== null) timers.clearTimeout(debounceTimer)
    debounceTimer = null
  }

  function clearRetry() {
    if (retryTimer !== null) timers.clearTimeout(retryTimer)
    retryTimer = null
  }

  function scheduleDebounce() {
    clearDebounce()
    clearRetry()
    debounceTimer = timers.setTimeout(() => {
      debounceTimer = null
      attempt()
    }, debounceMs)
  }

  function scheduleRetry() {
    clearRetry()
    const delay = Math.min(retryBaseMs * 2 ** (failures - 1), retryMaxMs)
    retryTimer = timers.setTimeout(() => {
      retryTimer = null
      attempt()
    }, delay)
  }

  // One request, at most. Resolves when it finishes.
  function attempt() {
    if (inFlight) return inFlight
    if (pending === null) return Promise.resolve()
    if (status === 'conflict' && !force) return Promise.resolve()
    if (!isOnline) {
      setStatus('offline')
      return Promise.resolve()
    }

    const data = pending
    const sentVersion = version
    clearDebounce()
    clearRetry()
    setStatus('saving')

    inFlight = (async () => {
      let result
      try {
        result = await save(data, { force })
      } catch {
        result = { error: true }
      }

      if (result && result.ok) {
        failures = 0
        force = false
        if (version === sentVersion) {
          pending = null
          inFlight = null
          setStatus('saved', result.note || '')
        } else if (!isOnline) {
          inFlight = null
          setStatus('offline')
        } else {
          // edits arrived while the request was running: they are not saved yet
          inFlight = null
          setStatus('dirty')
          scheduleDebounce()
        }
      } else if (result && result.conflict) {
        inFlight = null
        setStatus('conflict')
      } else if (result && result.invalid) {
        failures = 0
        inFlight = null
        setStatus('invalid', result.message || '')
      } else {
        failures += 1
        inFlight = null
        setStatus('error')
        scheduleRetry()
      }
    })()
    return inFlight
  }

  function change(content) {
    pending = content
    version += 1
    if (status === 'conflict' && !force) return // kept in memory, user decides
    if (inFlight) return // picked up when the running request ends
    clearRetry()
    if (!isOnline) {
      setStatus('offline')
      return
    }
    setStatus('dirty')
    scheduleDebounce()
  }

  // Save right now (used before leaving the page, and by the "save now" button).
  // Resolves to the final status.
  async function flush() {
    clearDebounce()
    for (let round = 0; round < 10; round += 1) {
      if (inFlight) await inFlight
      if (pending === null) return status
      if (status === 'conflict' && !force) return status
      if (!isOnline) {
        setStatus('offline')
        return status
      }
      clearDebounce()
      await attempt()
      if (status === 'error' || status === 'conflict' || status === 'offline' || status === 'invalid') {
        return status
      }
    }
    return status
  }

  // The user chose to keep their version over the newer one stored elsewhere.
  function resolveConflictByOverwriting() {
    force = true
    return flush()
  }

  function setOnline(value) {
    if (value === isOnline) return
    isOnline = value
    if (!value) {
      if (pending !== null && !inFlight && status !== 'conflict') {
        clearDebounce()
        clearRetry()
        setStatus('offline')
      }
      return
    }
    if (pending !== null && (status === 'offline' || status === 'error')) {
      clearRetry()
      attempt()
    }
  }

  function dispose() {
    clearDebounce()
    clearRetry()
  }

  return {
    change,
    flush,
    resolveConflictByOverwriting,
    setOnline,
    dispose,
    hasUnsaved: unsaved,
    getState: () => ({ status, message, unsaved: unsaved() }),
  }
}
