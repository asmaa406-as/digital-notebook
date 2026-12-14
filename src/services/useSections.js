import { useCallback, useEffect, useState } from 'react'
import { listSections, listPageSectionIds } from './notebookApi.js'

async function fetchSections() {
  const [sectionsRes, pagesRes] = await Promise.all([listSections(), listPageSectionIds()])
  if (sectionsRes.error || pagesRes.error) return { ok: false }
  const counts = {}
  for (const p of pagesRes.data) {
    counts[p.section_id] = (counts[p.section_id] ?? 0) + 1
  }
  return { ok: true, sections: sectionsRes.data, counts }
}

const apply = (result) => (prev) =>
  result.ok
    ? { status: 'ready', sections: result.sections, counts: result.counts }
    : { ...prev, status: 'error' }

// Loads the user's sections and how many pages each one has.
// refresh() re-reads from the database and resolves to true/false.
export function useSections() {
  const [state, setState] = useState({
    status: 'loading', // 'loading' | 'ready' | 'error'
    sections: [],
    counts: {},
  })

  const refresh = useCallback(async () => {
    const result = await fetchSections()
    setState(apply(result))
    return result.ok
  }, [])

  const reload = useCallback(() => {
    setState((s) => ({ ...s, status: 'loading' }))
    return refresh()
  }, [refresh])

  useEffect(() => {
    let ignore = false
    async function load() {
      const result = await fetchSections()
      if (!ignore) setState(apply(result))
    }
    load()
    return () => {
      ignore = true
    }
  }, [])

  return { ...state, refresh, reload }
}
