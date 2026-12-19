import { describe, expect, it } from 'vitest'
import { renderIpa } from '../src/core/phonemes.ts'
import { arpabetToPhonemes } from '../scripts/lib/arpabet.ts'

const us = (arpabet: string) => renderIpa(arpabetToPhonemes(arpabet))

describe('arpabetToPhonemes', () => {
  it('converts General American vowels and consonants', () => {
    expect(us('W AO1 T ER0')).toBe('ˈwɔtɚ')
    expect(us('B ER1 D')).toBe('bɝd')
    expect(us('HH EH1 R')).toBe('hɛr')
    expect(us('G OW1 T')).toBe('ɡoʊt')
    expect(us('CH ER1 CH')).toBe('tʃɝtʃ')
  })

  it('reads AH as /ʌ/ when stressed and /ə/ when not', () => {
    expect(us('AH0 B AH1 V')).toBe('əˈbʌv')
  })

  it('rejects unknown symbols', () => {
    expect(() => arpabetToPhonemes('K XX1 T')).toThrow(/Unknown ARPAbet symbol/)
  })
})
