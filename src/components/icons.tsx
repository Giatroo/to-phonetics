const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const SettingsIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" />
    <circle cx="16" cy="6" r="2" />
    <circle cx="10" cy="12" r="2" />
    <circle cx="18" cy="18" r="2" />
  </svg>
)

export const CloseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

export const HomeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <path d="M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-6h4v6" />
  </svg>
)

export const PlayIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M7 4v16l13-8z" />
  </svg>
)

export const StopIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="5" y="5" width="14" height="14" rx="2" />
  </svg>
)

export const CopyIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V5a1 1 0 0 1 1-1h10" />
  </svg>
)

export const OpenIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <path d="M7 17L17 7M8 7h9v9" />
  </svg>
)

export const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <path d="M5 12l5 5L20 7" />
  </svg>
)

/* Flags: inline SVG (no emoji: Windows doesn't render flag emoji; no remote images). */

export const UKFlag = () => (
  <svg className="flag" width="18" height="12" viewBox="0 0 60 30" preserveAspectRatio="none" aria-hidden="true">
    <clipPath id="flag-uk-t">
      <path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
    </clipPath>
    <rect width="60" height="30" fill="#012169" />
    <path d="M0 0l60 30M60 0L0 30" stroke="#fff" strokeWidth="6" />
    <path d="M0 0l60 30M60 0L0 30" clipPath="url(#flag-uk-t)" stroke="#C8102E" strokeWidth="4" />
    <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
    <path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6" />
  </svg>
)

const US_STARS = Array.from({ length: 4 }, (_, r) =>
  Array.from({ length: r % 2 ? 4 : 5 }, (_, c) => [1 + c * 1.6 + (r % 2 ? 0.8 : 0), 1 + r * 1.65]),
).flat()

export const USFlag = () => (
  <svg className="flag" width="18" height="12" viewBox="0 0 19 13" preserveAspectRatio="none" aria-hidden="true">
    <rect width="19" height="13" fill="#B22234" />
    <path d="M0 1.5h19M0 3.5h19M0 5.5h19M0 7.5h19M0 9.5h19M0 11.5h19" stroke="#fff" strokeWidth="1" />
    <rect width="7.6" height="7" fill="#3C3B6E" />
    {US_STARS.map(([x, y]) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r="0.38" fill="#fff" />
    ))}
  </svg>
)
