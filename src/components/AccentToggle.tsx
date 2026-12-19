import type { Accent } from '../core/transcribe.ts'
import { UKFlag, USFlag } from './icons.tsx'

const ACCENTS: { id: Accent; label: string; Flag: () => React.JSX.Element }[] = [
  { id: 'uk', label: 'British', Flag: UKFlag },
  { id: 'us', label: 'American', Flag: USFlag },
]

interface Props {
  value: Accent
  onChange: (accent: Accent) => void
  title?: string
  className?: string
}

/** British / American switch, in the header and at the top of the settings. */
export function AccentToggle({ value, onChange, title, className = '' }: Props) {
  return (
    <div className={`segmented ${className}`} role="group" aria-label="Accent">
      {ACCENTS.map((a) => (
        <button key={a.id} type="button" aria-pressed={value === a.id} title={title} onClick={() => onChange(a.id)}>
          <a.Flag />
          {a.label}
        </button>
      ))}
    </div>
  )
}
