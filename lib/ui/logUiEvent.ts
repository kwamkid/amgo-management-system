// Fire-and-forget click log → /api/ui-events → table ui_events.
// sendBeacon survives the page navigating away (a link tap), unlike fetch.

export const UI_EVENTS = ['camera_help_click'] as const
export type UiEvent = (typeof UI_EVENTS)[number]

export function logUiEvent(event: UiEvent, source?: string) {
  if (typeof window === 'undefined') return
  const body = JSON.stringify({ event, source, path: window.location.pathname })
  try {
    if (navigator.sendBeacon?.('/api/ui-events', new Blob([body], { type: 'application/json' }))) return
  } catch {
    /* fall through */
  }
  fetch('/api/ui-events', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {})
}
