import { describe, expect, it } from 'vitest'
import { renderIpa, type Phoneme } from '../src/core/phonemes.ts'

const p = (spec: string): Phoneme[] =>
  // "ə p l 1aɪ" → phonemes; a leading 1/2 marks primary/secondary stress
  spec.split(' ').map((s) => {
    const stress = s[0] === '1' ? 1 : s[0] === '2' ? 2 : 0
    return { symbol: stress ? s.slice(1) : s, stress }
  })

describe('renderIpa', () => {
  it('puts the stress mark before the whole onset cluster', () => {
    expect(renderIpa(p('ə p l 1aɪ'))).toBe('əˈplaɪ')
    expect(renderIpa(p('ə s t 1ɒ n ɪ ʃ'))).toBe('əˈstɒnɪʃ')
  })

  it('leaves consonants that cannot start a syllable in the previous one', () => {
    expect(renderIpa(p('2aʊ t s t 1æ n d ɪ ŋ'))).toBe('ˌaʊtˈstændɪŋ')
    expect(renderIpa(p('ɪ ŋ ɡ 1eɪ dʒ'))).toBe('ɪŋˈɡeɪdʒ')
  })

  it('keeps a word-initial cluster with the first syllable', () => {
    expect(renderIpa(p('e k s t r ə'))).toBe('ekstrə')
    expect(renderIpa(p('1e k s t r ə'))).toBe('ˈekstrə')
  })

  it('gives one-syllable words no stress mark', () => {
    expect(renderIpa(p('b 1e d'))).toBe('bed')
  })

  it('shows secondary stress only before the primary', () => {
    expect(renderIpa(p('f 1əʊ t ə ɡ r 2ɑː f'))).toBe('ˈfəʊtəɡrɑːf')
    expect(renderIpa(p('2ɪ n f ə m 1eɪ ʃ ə n'))).toBe('ˌɪnfəˈmeɪʃən')
  })

  it('turns all but the last of several primary stresses into secondary', () => {
    expect(renderIpa(p('ɪ n f 1ɔ r m 1eɪ ʃ ə n'))).toBe('ɪnˌfɔrˈmeɪʃən')
  })
})
