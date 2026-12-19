interface Props {
  label: string
  checked: boolean
  disabled?: boolean
  hint?: string
  onChange: (checked: boolean) => void
}

export function Switch({ label, checked, disabled, hint, onChange }: Props) {
  return (
    <label className="switch-row" data-disabled={disabled || undefined}>
      <span className="switch-label">
        {label}
        {hint && <span className="switch-hint">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        className="switch"
        onClick={() => onChange(!checked)}
      >
        <span className="switch-knob" />
      </button>
    </label>
  )
}
