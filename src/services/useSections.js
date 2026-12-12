import { useCallback, useEffect, useState } from 'react'
import { listSections, listPageSectionIds } from './notebookApi.js'

// Loads the user's sections and how many pages each one has.
// refresh() re-reads from the database and resolves to true/false.
export function useSections() {
  const [state, setState] = useState({
    status: 'loading', // 'loading' | 'ready' | 'error'
    sections: [],
    counts: {},
  })

  const refresh = useCallback(async () => {
    const [sectionsRes, pagesRes] = await Promise.all([
      listSections(),
      listPageSectionIds(),
    ])
    if (sectionsRes.error || pagesRes.error) {
      setState((s) => ({ ...s, status: 'error' }))
      return false
    }
    const counts = {}
    for (const p of pagesRes.data) {
      counts[p.section_id] = (counts[p.section_id] ?? 0) + 1
    }
    setState({ status: 'ready', sections: sectionsRes.data, counts })
    return true
  }, [])

  const reload = useCallback(() => {
    setState((s) => ({ ...s, status: 'loading' }))
    return refresh()
  }, [refresh])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { ...state, refresh, reload }
}
