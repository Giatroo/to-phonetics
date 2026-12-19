import { describe, expect, it } from 'vitest'
import { DEFAULT_FONTS, FONT_RANGES, FONTS, getFont, getIpaFont, normaliseFonts } from '../src/fonts.ts'

describe('fonts', () => {
  it('have unique ids', () => {
    expect(new Set(FONTS.map((f) => f.id)).size).toBe(FONTS.length)
  })

  it('default to fonts that exist, with an IPA font for the IPA box', () => {
    for (const key of ['ui', 'text', 'ipa'] as const) expect(getFont(DEFAULT_FONTS[key], 'x').id).toBe(DEFAULT_FONTS[key])
    expect(getFont(DEFAULT_FONTS.ipa, 'x').ipa).toBe(true)
  })

  it('never show IPA in a font that lacks its symbols', () => {
    expect(getIpaFont('nunito').id).toBe(DEFAULT_FONTS.ipa)
    expect(getIpaFont('doulos').id).toBe('doulos')
    expect(getIpaFont('no-such-font').id).toBe(DEFAULT_FONTS.ipa)
  })

  it('default sliders sit inside their ranges', () => {
    for (const [key, { min, max }] of Object.entries(FONT_RANGES)) {
      const v = DEFAULT_FONTS[key as keyof typeof FONT_RANGES]
      expect(v, key).toBeGreaterThanOrEqual(min)
      expect(v, key).toBeLessThanOrEqual(max)
    }
  })

  it('clamp saved values and fill in missing ones', () => {
    expect(normaliseFonts(undefined)).toEqual(DEFAULT_FONTS)
    const fonts = normaliseFonts({ size: 900, letterSpacing: -50, width: Number.NaN, ui: 'inter' })
    expect(fonts.size).toBe(FONT_RANGES.size.max)
    expect(fonts.letterSpacing).toBe(FONT_RANGES.letterSpacing.min)
    expect(fonts.width).toBe(DEFAULT_FONTS.width)
    expect(fonts.ui).toBe('inter')
  })
})
