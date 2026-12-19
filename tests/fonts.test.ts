import { describe, expect, it } from 'vitest'
import { DEFAULT_FONTS, FONT_RANGES, FONTS, getFont, getIpaFont, normaliseFonts, snap } from '../src/fonts.ts'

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

  it('clamp saved values, fill in missing ones and drop unknown ones', () => {
    expect(normaliseFonts(undefined)).toEqual(DEFAULT_FONTS)
    const fonts = normaliseFonts({ textSize: 900, letterSpacing: -50, width: Number.NaN, ui: 'inter', size: 150 } as never)
    expect(fonts.textSize).toBe(FONT_RANGES.textSize.max)
    expect(fonts.letterSpacing).toBe(FONT_RANGES.letterSpacing.min)
    expect(fonts.width).toBe(DEFAULT_FONTS.width)
    expect(fonts.ui).toBe('inter')
    expect(fonts).not.toHaveProperty('size')
  })

  it('snap values to whole steps without rounding errors', () => {
    expect(snap(1.6 + 0.1, FONT_RANGES.lineSpacing)).toBe(1.7)
    expect(snap(0.3, FONT_RANGES.letterSpacing)).toBe(0.5)
    expect(snap(20.4, FONT_RANGES.textSize)).toBe(20)
  })
})
