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
  /** Text size of both boxes, in percent */
  size: number
  /** Line height of both boxes, in percent of the usual */
  lineHeight: number
  /** Extra space between letters, in hundredths of an em */
  letterSpacing: number
  /** Extra space between words, in hundredths of an em */
  wordSpacing: number
  /** Font width in percent; only fonts with a width axis change */
  width: number
}

export const DEFAULT_FONTS: FontSettings = {
  ui: 'nunito',
  text: 'nunito',
  ipa: 'noto-sans',
  size: 100,
  lineHeight: 100,
  letterSpacing: 0,
  wordSpacing: 0,
  width: 100,
}

/** Ranges of the sliders in the settings panel. */
export const FONT_RANGES = {
  size: { min: 70, max: 180, step: 10 },
  lineHeight: { min: 80, max: 160, step: 10 },
  letterSpacing: { min: -5, max: 20, step: 1 },
  wordSpacing: { min: 0, max: 60, step: 5 },
  width: { min: 75, max: 100, step: 5 },
} as const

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

/** Keep every value inside its slider's range, so an old or edited save can't break the layout. */
export function normaliseFonts(saved: Partial<FontSettings> | undefined): FontSettings {
  const fonts = { ...DEFAULT_FONTS, ...saved }
  for (const key of Object.keys(FONT_RANGES) as (keyof typeof FONT_RANGES)[]) {
    const { min, max } = FONT_RANGES[key]
    const value = Number(fonts[key])
    fonts[key] = Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : DEFAULT_FONTS[key]
  }
  return fonts
}

export function applyFonts(fonts: FontSettings): void {
  const root = document.documentElement.style
  root.setProperty('--ui-font', `${getFont(fonts.ui, DEFAULT_FONTS.ui).family}, ${UI_FALLBACK}`)
  root.setProperty('--text-font', `${getFont(fonts.text, DEFAULT_FONTS.text).family}, ${UI_FALLBACK}`)
  root.setProperty('--ipa-font', `${getIpaFont(fonts.ipa).family}, ${IPA_FALLBACK}`)
  root.setProperty('--text-scale', String(fonts.size / 100))
  root.setProperty('--line-scale', String(fonts.lineHeight / 100))
  root.setProperty('--letter-spacing', `${fonts.letterSpacing / 100}em`)
  root.setProperty('--word-spacing', `${fonts.wordSpacing / 100}em`)
  root.setProperty('--font-width', `${fonts.width}%`)
}
