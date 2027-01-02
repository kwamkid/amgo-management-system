'use client'

// Loading kit — one central set (owner 1 Jan 2570 · 2 Jan 2570: the rocket became four colourful jelly friends).
// Pick by what the screen already knows. Every look lives in globals.css `.aoo-loader*` / `.aoo-jelly*`.
//   <TechLoader />                  page content still loading — friends in the content area, sidebar/header stay
//   <TechLoader variant="screen" /> nothing to show yet (first open, login) — plain page colour, whole screen
//   <TechLoader variant="splash" /> app start / company switch — solid brand colour, whole screen
//   <LoadingBlock />                one card/section still loading while the rest of the page works
//   <Skeleton />                    rows/fields/stats reloading (filter, month change) — components/shared/Skeleton
//   <LoadingOverlay />              saving a batch — blocks the screen, shows progress (components/shared/LoadingOverlay)
//   small spinner in a button/row   <Spinner size="xs" /> from components/aoo

export function LoaderFriends({ size = 'md', onBrand = false }: { size?: 'sm' | 'md' | 'lg'; onBrand?: boolean }) {
  return (
    <span aria-hidden className={`aoo-jelly aoo-jelly--${size}${onBrand ? ' aoo-jelly--on-brand' : ''}`}>
      <span className="aoo-jelly__one" />
      <span className="aoo-jelly__one" />
      <span className="aoo-jelly__one" />
      <span className="aoo-jelly__one" />
    </span>
  )
}

export default function TechLoader({
  variant = 'page',
  label,
}: {
  variant?: 'page' | 'screen' | 'splash'
  /** short text under the friends (optional) */
  label?: string
}) {
  return (
    <div role="status" aria-busy="true" aria-label={label ?? 'กำลังโหลด'} className={`aoo-loader aoo-loader--${variant}`}>
      <LoaderFriends size={variant === 'page' ? 'md' : 'lg'} onBrand={variant === 'splash'} />
      {label && <p className="aoo-loader__label">{label}</p>}
    </div>
  )
}

/** One card/section still loading — the rest of the page stays usable. */
export function LoadingBlock({ label = 'กำลังโหลด…' }: { label?: string }) {
  return (
    <div role="status" aria-busy="true" className="aoo-loader aoo-loader--block">
      <LoaderFriends size="sm" />
      <p className="aoo-loader__label">{label}</p>
    </div>
  )
}
