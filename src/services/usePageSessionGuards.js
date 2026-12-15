import { useEffect, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import { useOnlineStatus } from './useOnlineStatus.js'

// Everything that protects unsaved work of a page session, shared by the reader
// (checklist ticks) and the editor:
//  - tells the session when the connection comes and goes;
//  - saves right away when the tab goes to the background or closes;
//  - warns before the tab is closed with unsaved changes;
//  - when the user navigates inside the app, saves first and only asks if that fails.
export function usePageSessionGuards(session, saveState) {
  const controller = session.controller
  const online = useOnlineStatus()
  const [leaveBlocked, setLeaveBlocked] = useState(false)

  useEffect(() => {
    controller.setOnline(online)
  }, [controller, online])

  useEffect(() => {
    function flushIfHidden() {
      if (document.visibilityState === 'hidden') controller.flush()
    }
    function flushNow() {
      controller.flush()
    }
    document.addEventListener('visibilitychange', flushIfHidden)
    window.addEventListener('pagehide', flushNow)
    return () => {
      document.removeEventListener('visibilitychange', flushIfHidden)
      window.removeEventListener('pagehide', flushNow)
      controller.dispose()
    }
  }, [controller])

  useEffect(() => {
    if (!saveState.unsaved) return undefined
    function warn(e) {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saveState.unsaved])

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      controller.hasUnsaved() && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (blocker.state !== 'blocked') return undefined
    let cancelled = false
    controller.flush().then((status) => {
      if (cancelled) return
      if (status === 'saved' || status === 'idle') {
        blocker.proceed()
      } else {
        setLeaveBlocked(true)
      }
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocker.state])

  return {
    // true while the user has to choose between staying and losing unsaved changes
    leaveBlocked,
    stay() {
      if (blocker.state === 'blocked') blocker.reset()
      setLeaveBlocked(false)
    },
    leave() {
      session.discardUnsavedUploads()
      setLeaveBlocked(false)
      if (blocker.state === 'blocked') blocker.proceed()
    },
  }
}
