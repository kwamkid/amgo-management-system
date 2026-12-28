// One-shot feedback animations (brand book v2 §07, owner 29 Dec 2569). Plain DOM so any handler can call
// them after a success without wiring state. Look lives in globals.css (.aoo-fx-*). Respects reduced motion.

function reduced() {
  return typeof window === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function mount(el: HTMLElement, ms: number) {
  document.body.appendChild(el)
  window.setTimeout(() => el.remove(), ms)
}

/** Big green tick drawing itself in the middle of the screen — check-in / check-out done. */
export function successCheck() {
  if (reduced()) return
  const el = document.createElement('div')
  el.className = 'aoo-fx-check'
  el.setAttribute('aria-hidden', 'true')
  el.innerHTML =
    '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28"/><path d="m20 33 8 8 16-17"/></svg>'
  mount(el, 1300)
}

const COLORS = ['var(--brand-coral-500)', 'var(--sun-500)', 'var(--grape-500)', 'var(--leaf-500)', 'var(--sky-500)']

/** Small flat confetti burst from the middle of the screen — an approval. Keep it rare. */
export function confetti() {
  if (reduced()) return
  const box = document.createElement('div')
  box.className = 'aoo-fx-burst'
  box.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < 18; i++) {
    const b = document.createElement('i')
    const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.4
    const dist = 70 + Math.random() * 70
    b.style.setProperty('--x', `${Math.cos(angle) * dist}px`)
    b.style.setProperty('--y', `${Math.sin(angle) * dist - 30}px`)
    b.style.setProperty('--c', COLORS[i % COLORS.length])
    if (i % 2) b.style.borderRadius = '50%'
    box.appendChild(b)
  }
  mount(box, 1200)
}
