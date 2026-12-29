// lib/ui/useNewAction.ts
//
// Opens a page's "create" form when the phone "+" sheet sends the user there.
// The sheet links to `<page>?new=1`; if the user is already on that page it fires
// the `aoo:new` event instead (a same-page push would not remount the page).
// Usage: useNewAction(() => setOpen(true), !!userData)

'use client'

import { useEffect, useRef } from 'react'

export const NEW_ACTION_EVENT = 'aoo:new'

export function useNewAction(open: () => void, ready = true) {
  const openRef = useRef(open)
  useEffect(() => {
    openRef.current = open
  })

  // ?new=1 on arrival → open once, then drop the param so Back/refresh does not reopen it
  useEffect(() => {
    if (!ready) return
    const url = new URL(window.location.href)
    if (url.searchParams.get('new') !== '1') return
    url.searchParams.delete('new')
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
    openRef.current()
  }, [ready])

  useEffect(() => {
    const onNew = () => openRef.current()
    window.addEventListener(NEW_ACTION_EVENT, onNew)
    return () => window.removeEventListener(NEW_ACTION_EVENT, onNew)
  }, [])
}
