'use client'

// Loading kit — one central set (owner 1 Jan 2570: keep the rocket, no gradient, several kinds like aoocommerce).
// Pick by what the screen already knows. Every look lives in globals.css `.aoo-loader*` / `.aoo-rocket*`.
//   <TechLoader />                  page content still loading — rocket in the content area, sidebar/header stay
//   <TechLoader variant="screen" /> nothing to show yet (first open, login) — plain page colour, whole screen
//   <TechLoader variant="splash" /> app start / company switch — solid brand colour + white rocket, whole screen
//   <LoadingBlock />                one card/section still loading while the rest of the page works
//   <Skeleton />                    rows/fields/stats reloading (filter, month change) — components/shared/Skeleton
//   <LoadingOverlay />              saving a batch — blocks the screen, shows progress (components/shared/LoadingOverlay)
//   small spinner in a button/row   <Spinner size="xs" /> from components/aoo

export function Rocket({ size = 'md', onBrand = false }: { size?: 'sm' | 'md' | 'lg'; onBrand?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 104"
      aria-hidden
      className={`aoo-rocket aoo-rocket--${size}${onBrand ? ' aoo-rocket--on-brand' : ''}`}
    >
      <g className="aoo-rocket__smoke">
        <circle className="aoo-rocket__puff" cx="32" cy="84" r="7" />
        <circle className="aoo-rocket__puff" cx="23" cy="86" r="6" />
        <circle className="aoo-rocket__puff" cx="41" cy="86" r="6" />
        <circle className="aoo-rocket__puff" cx="32" cy="90" r="8" />
      </g>
      <g className="aoo-rocket__ship">
        <g className="aoo-rocket__flame">
          <ellipse className="aoo-rocket__flame-out" cx="32" cy="70" rx="7" ry="10" />
          <ellipse className="aoo-rocket__flame-in" cx="32" cy="68" rx="4" ry="6" />
        </g>
        <path className="aoo-rocket__fin" d="M21 44 L10 66 L21 62 Z" />
        <path className="aoo-rocket__fin" d="M43 44 L54 66 L43 62 Z" />
        <path className="aoo-rocket__body" d="M32 4 C45 16 47 38 44 62 L20 62 C17 38 19 16 32 4 Z" />
        <circle className="aoo-rocket__window" cx="32" cy="30" r="6" />
      </g>
    </svg>
  )
}

export default function TechLoader({
  variant = 'page',
  label,
}: {
  variant?: 'page' | 'screen' | 'splash'
  /** short text under the rocket (optional) */
  label?: string
}) {
  return (
    <div role="status" aria-busy="true" aria-label={label ?? 'กำลังโหลด'} className={`aoo-loader aoo-loader--${variant}`}>
      <Rocket size={variant === 'page' ? 'md' : 'lg'} onBrand={variant === 'splash'} />
      {label && <p className="aoo-loader__label">{label}</p>}
    </div>
  )
}

/** One card/section still loading — the rest of the page stays usable. */
export function LoadingBlock({ label = 'กำลังโหลด…' }: { label?: string }) {
  return (
    <div role="status" aria-busy="true" className="aoo-loader aoo-loader--block">
      <Rocket size="sm" />
      <p className="aoo-loader__label">{label}</p>
    </div>
  )
}
