import { useId } from 'react'
import { DEFAULT_FONTS, FONT_RANGES, FONTS, getFont, getIpaFont, type FontSettings as Fonts } from '../fonts.ts'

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

function Range({ label, value, range, format, disabled, onChange }: {
  label: string
  value: number
  range: { min: number; max: number; step: number }
  format: (v: number) => string
  disabled?: boolean
  onChange: (v: number) => void
}) {
  const id = useId()
  return (
    <div className="range-row">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="range"
        {...range}
        value={value}
        disabled={disabled}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="range-value" aria-hidden="true">{format(value)}</span>
    </div>
  )
}

const percent = (v: number) => `${v}%`
const spacing = (v: number) => (v === 0 ? 'Normal' : `${v > 0 ? '+' : ''}${v}`)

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

      <Range label="Size" value={value.size} range={FONT_RANGES.size} format={percent} onChange={(size) => set({ size })} />
      <Range label="Line height" value={value.lineHeight} range={FONT_RANGES.lineHeight} format={percent} onChange={(lineHeight) => set({ lineHeight })} />
      <Range label="Letter spacing" value={value.letterSpacing} range={FONT_RANGES.letterSpacing} format={spacing} onChange={(letterSpacing) => set({ letterSpacing })} />
      <Range label="Word spacing" value={value.wordSpacing} range={FONT_RANGES.wordSpacing} format={spacing} onChange={(wordSpacing) => set({ wordSpacing })} />
      <Range label="Width" value={value.width} range={FONT_RANGES.width} format={percent} disabled={!hasWidth} onChange={(width) => set({ width })} />
      {!hasWidth && <p className="setting-note">Width changes Noto Sans and Noto Serif only.</p>}

      <button type="button" className="text-button font-reset" disabled={isDefault} onClick={() => onChange(DEFAULT_FONTS)}>
        Reset fonts
      </button>
    </section>
  )
}
