/// <reference lib="dom" />

export interface FontOption {
  id: string
  name: string
  /** CSS font-family of the font itself, without fallbacks */
  family: string
  /** Has every IPA symbol the app prints, so it can be the IPA font. */
  ipa: boolean
  /** Has a width axis, so the Width setting changes it. */
  width: boolean
}

/**
 * Fonts the user can pick. Every one is bundled (fontsource), and the browser
 * downloads a font only when it is in use. `ipa` was checked against the
 * fonts' bundled files for every symbol in src/core; Inter and the Noto fonts
 * lack only the linking mark ‿, which falls back to Doulos SIL.
 */
export const FONTS: readonly FontOption[] = [
  { id: 'nunito', name: 'Nunito', family: "'Nunito Variable'", ipa: false, width: false },
  { id: 'inter', name: 'Inter', family: "'Inter Variable'", ipa: true, width: false },
  { id: 'noto-sans', name: 'Noto Sans', family: "'Noto Sans Variable'", ipa: true, width: true },
  { id: 'lexend', name: 'Lexend', family: "'Lexend Variable'", ipa: false, width: false },
  { id: 'atkinson', name: 'Atkinson Hyperlegible', family: "'Atkinson Hyperlegible'", ipa: false, width: false },
  { id: 'literata', name: 'Literata', family: "'Literata Variable'", ipa: false, width: false },
  { id: 'noto-serif', name: 'Noto Serif', family: "'Noto Serif Variable'", ipa: true, width: true },
  // Charis SIL's bundled files lack the stress and length marks; Doulos SIL fills them in with a matching serif.
  { id: 'charis', name: 'Charis SIL', family: "'Charis SIL', 'Doulos SIL'", ipa: true, width: false },
  { id: 'doulos', name: 'Doulos SIL', family: "'Doulos SIL'", ipa: true, width: false },
  { id: 'system', name: 'System font', family: 'system-ui', ipa: false, width: false },
]

export interface FontSettings {
  /** Buttons, labels and the settings panel */
  ui: string
  /** The English text box */
  text: string
  /** The IPA output */
  ipa: string
  /** Font size of the English text box, in pixels */
  textSize: number
  /** Font size of the IPA box, in pixels */
  ipaSize: number
  /** Line height of both boxes, as a multiple of the font size */
  lineSpacing: number
  /** Extra space between letters, in pixels */
  letterSpacing: number
  /** Extra space between words, in pixels */
  wordSpacing: number
  /** Font width in percent of normal (the font's own unit); only fonts with a width axis change */
  width: number
}

export const DEFAULT_FONTS: FontSettings = {
  ui: 'nunito',
  text: 'nunito',
  ipa: 'noto-sans',
  textSize: 19,
  ipaSize: 25,
  lineSpacing: 1.7,
  letterSpacing: 0,
  wordSpacing: 0,
  width: 100,
}

/** Ranges and steps of the number boxes in the settings panel. */
export const FONT_RANGES = {
  textSize: { min: 12, max: 48, step: 1 },
  ipaSize: { min: 12, max: 60, step: 1 },
  lineSpacing: { min: 1, max: 3, step: 0.1 },
  letterSpacing: { min: -2, max: 10, step: 0.5 },
  wordSpacing: { min: 0, max: 30, step: 1 },
  width: { min: 75, max: 100, step: 5 },
} as const

/** A value moved onto its range's steps and inside its limits, without floating-point dust (1.7, not 1.7000000000000002). */
export function snap(value: number, { min, max, step }: { min: number; max: number; step: number }): number {
  const stepped = Math.round(value / step) * step
  return Number(Math.min(max, Math.max(min, stepped)).toFixed(2))
}

const UI_FALLBACK = 'system-ui, sans-serif'
const IPA_FALLBACK = "'Noto Sans Variable', 'Doulos SIL', sans-serif"

export function getFont(id: string, fallback: string): FontOption {
  return FONTS.find((f) => f.id === id) ?? FONTS.find((f) => f.id === fallback)!
}

/** The IPA font, or the default one when the saved font can't show IPA. */
export function getIpaFont(id: string): FontOption {
  const font = getFont(id, DEFAULT_FONTS.ipa)
  return font.ipa ? font : getFont(DEFAULT_FONTS.ipa, DEFAULT_FONTS.ipa)
}

/** Keep every value inside its range, so an old or edited save can't break the layout. Unknown keys are dropped. */
export function normaliseFonts(saved: Partial<FontSettings> | undefined): FontSettings {
  const fonts = { ...DEFAULT_FONTS }
  for (const key of ['ui', 'text', 'ipa'] as const) {
    if (typeof saved?.[key] === 'string') fonts[key] = saved[key]
  }
  for (const key of Object.keys(FONT_RANGES) as (keyof typeof FONT_RANGES)[]) {
    const value = Number(saved?.[key])
    if (saved?.[key] != null && Number.isFinite(value)) fonts[key] = snap(value, FONT_RANGES[key])
  }
  return fonts
}

export function applyFonts(fonts: FontSettings): void {
  const root = document.documentElement.style
  root.setProperty('--ui-font', `${getFont(fonts.ui, DEFAULT_FONTS.ui).family}, ${UI_FALLBACK}`)
  root.setProperty('--text-font', `${getFont(fonts.text, DEFAULT_FONTS.text).family}, ${UI_FALLBACK}`)
  root.setProperty('--ipa-font', `${getIpaFont(fonts.ipa).family}, ${IPA_FALLBACK}`)
  root.setProperty('--text-size', `${fonts.textSize}px`)
  root.setProperty('--ipa-size', `${fonts.ipaSize}px`)
  root.setProperty('--line-spacing', String(fonts.lineSpacing))
  root.setProperty('--letter-spacing', `${fonts.letterSpacing}px`)
  root.setProperty('--word-spacing', `${fonts.wordSpacing}px`)
  root.setProperty('--font-width', `${fonts.width}%`)
}
