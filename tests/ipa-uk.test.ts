import { describe, expect, it } from 'vitest'
import { renderIpa } from '../src/core/phonemes.ts'
import { parseUkIpa } from '../scripts/lib/ipa-uk.ts'

const britfone = (ipa: string) => renderIpa(parseUkIpa(ipa, { unstressedAshIsSchwa: false }))
const ipaDict = (ipa: string) => renderIpa(parseUkIpa(ipa, { unstressedAshIsSchwa: true }))

describe('parseUkIpa', () => {
  it('converts to traditional (Gimson) symbols', () => {
    expect(britfone('b ˈɛ d')).toBe('bed')
    expect(britfone('h ˈɛə')).toBe('heə')
    expect(britfone('ɹ ˈɛ d')).toBe('red')
    expect(britfone('g ˈəʊ t')).toBe('ɡəʊt')
  })

  it('reads Britfone ɐ as the STRUT vowel', () => {
    expect(britfone('k ˈɐ p')).toBe('kʌp')
    expect(britfone('b ɐ l g ˈɛə ɹ ɪə')).toBe('bʌlˈɡeərɪə')
  })

  it('reads unstressed ipa-dict ɐ as schwa', () => {
    expect(ipaDict('/wˈɔːtɐ/')).toBe('ˈwɔːtə')
    expect(ipaDict('/bˈʌtɐ/')).toBe('ˈbʌtə')
  })

  it('adds the length mark to long vowels written without it', () => {
    expect(ipaDict('/ˈɔltəneɪtə/')).toBe('ˈɔːltəneɪtə')
  })

  it('rejects American symbols and unknown ones', () => {
    expect(() => ipaDict('/wˈɔːtɚ/')).toThrow(/American symbol/)
    expect(() => ipaDict('/bˈɑːx/')).toThrow(/Unknown symbol/)
  })
})
