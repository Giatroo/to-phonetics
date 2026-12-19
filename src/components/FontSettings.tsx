import { useId, useState } from 'react'
import { DEFAULT_FONTS, FONT_RANGES, FONTS, getFont, getIpaFont, snap, type FontSettings as Fonts } from '../fonts.ts'

interface Props {
  value: Fonts
  onChange: (fonts: Fonts) => void
}

function FontSelect({ label, value, options, onChange }: { label: string; value: string; options: typeof FONTS; onChange: (id: string) => void }) {
  const id = useId()
  return (
    <div className="font-row">
      <label htmlFor={id}>{label}</label>
      <div className="select">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((f) => (
            <option key={f.id} value={f.id} style={{ fontFamily: f.family }}>
              {f.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

function Stepper({ label, value, range, unit, disabled, onChange }: {
  label: string
  value: number
  range: { min: number; max: number; step: number }
  unit?: string
  disabled?: boolean
  onChange: (v: number) => void
}) {
  const id = useId()
  const [draft, setDraft] = useState(String(value))
  // Show a value that changed from outside (a step, Reset) in place of the draft.
  const [shown, setShown] = useState(value)
  if (shown !== value) {
    setShown(value)
    setDraft(String(value))
  }
  const clamp = (v: number) => snap(v, range)
  const commit = () => {
    const v = Number(draft)
    if (draft.trim() === '' || !Number.isFinite(v)) setDraft(String(value))
    else if (clamp(v) === value) setDraft(String(value))
    else onChange(clamp(v))
  }
  const step = (dir: 1 | -1) => onChange(clamp(value + dir * range.step))
  return (
    <div className="stepper-row">
      <label htmlFor={id}>{label}</label>
      <div className={`stepper${disabled ? ' is-disabled' : ''}`}>
        <button type="button" tabIndex={-1} aria-label={`Decrease ${label.toLowerCase()}`} disabled={disabled || value <= range.min} onClick={() => step(-1)}>
          −
        </button>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          {...range}
          value={draft}
          disabled={disabled}
          onChange={(e) => {
            setDraft(e.target.value)
            // The arrow keys and the mouse wheel give whole steps; apply those straight away.
            const v = Number(e.target.value)
            if (e.target.value !== '' && Number.isFinite(v) && v === clamp(v)) onChange(v)
          }}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
        />
        <span className="stepper-unit" aria-hidden="true">{unit}</span>
        <button type="button" tabIndex={-1} aria-label={`Increase ${label.toLowerCase()}`} disabled={disabled || value >= range.max} onClick={() => step(1)}>
          +
        </button>
      </div>
    </div>
  )
}

/** Fonts of the interface and both text boxes, and how text in the boxes is set. */
export function FontSettings({ value, onChange }: Props) {
  const set = (change: Partial<Fonts>) => onChange({ ...value, ...change })
  const ui = getFont(value.ui, DEFAULT_FONTS.ui)
  const text = getFont(value.text, DEFAULT_FONTS.text)
  const ipa = getIpaFont(value.ipa)
  const hasWidth = text.width || ipa.width
  const isDefault = JSON.stringify(value) === JSON.stringify(DEFAULT_FONTS)

  return (
    <section className="font-settings">
      <h3>Fonts</h3>
      <FontSelect label="Interface" value={ui.id} options={FONTS} onChange={(ui) => set({ ui })} />
      <FontSelect label="English text" value={text.id} options={FONTS} onChange={(text) => set({ text })} />
      <FontSelect label="IPA" value={ipa.id} options={FONTS.filter((f) => f.ipa)} onChange={(ipa) => set({ ipa })} />

      <div className="steppers">
        <Stepper label="English text size" value={value.textSize} range={FONT_RANGES.textSize} unit="px" onChange={(textSize) => set({ textSize })} />
        <Stepper label="IPA size" value={value.ipaSize} range={FONT_RANGES.ipaSize} unit="px" onChange={(ipaSize) => set({ ipaSize })} />
        <Stepper label="Line height" value={value.lineSpacing} range={FONT_RANGES.lineSpacing} unit="×" onChange={(lineSpacing) => set({ lineSpacing })} />
        <Stepper label="Letter spacing" value={value.letterSpacing} range={FONT_RANGES.letterSpacing} unit="px" onChange={(letterSpacing) => set({ letterSpacing })} />
        <Stepper label="Word spacing" value={value.wordSpacing} range={FONT_RANGES.wordSpacing} unit="px" onChange={(wordSpacing) => set({ wordSpacing })} />
        <Stepper label="Width" value={value.width} range={FONT_RANGES.width} unit="%" disabled={!hasWidth} onChange={(width) => set({ width })} />
      </div>
      {!hasWidth && <p className="setting-note">Width changes Noto Sans and Noto Serif only.</p>}

      <button type="button" className="text-button font-reset" disabled={isDefault} onClick={() => onChange(DEFAULT_FONTS)}>
        Reset fonts
      </button>
    </section>
  )
}
