import { describe, expect, it } from 'vitest'
import { DEFAULT_THEME, getTheme, THEMES } from '../src/themes.ts'

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('themes', () => {
  it('have unique ids and valid colours', () => {
    expect(new Set(THEMES.map((t) => t.id)).size).toBe(THEMES.length)
    for (const t of THEMES) {
      for (const key of ['bg', 'surface', 'text', 'muted', 'rule', 'variant', 'guess'] as const) {
        expect(t[key], `${t.name} ${key}`).toMatch(/^#[0-9A-F]{6}$/i)
      }
    }
  })

  it('keep the ids that saved settings may hold', () => {
    for (const id of ['paper', 'latte', 'mocha', 'onedark', 'gruvbox', 'nord']) expect(getTheme(id).id).toBe(id)
  })

  it('fall back to the default theme for an unknown id', () => {
    expect(getTheme('no-such-theme').id).toBe(DEFAULT_THEME)
  })

  it('label their light or dark scheme correctly', () => {
    for (const t of THEMES) expect(luminance(t.bg) > 0.4 ? 'light' : 'dark', t.name).toBe(t.scheme)
  })

  describe.each(THEMES.map((t) => [t.name, t] as const))('%s meets WCAG AA', (_name, t) => {
    it.each([
      ['text', 'bg', 4.5],
      ['text', 'surface', 4.5],
      ['muted', 'bg', 4.5],
      ['muted', 'surface', 4.5],
      ['variant', 'bg', 3],
      ['guess', 'bg', 3],
    ] as const)('%s on %s ≥ %s', (fg, bg, min) => {
      expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(min)
    })
  })
})
