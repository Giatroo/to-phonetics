import { describe, expect, it } from 'vitest'
import { fixEnding, merge, withoutPlurals } from '../scripts/build-dict.ts'
import { parseMisakiUk, parseMisakiUs, readMisaki, unflap } from '../scripts/lib/misaki.ts'
import { renderIpa } from '../src/core/phonemes.ts'

const uk = (ipa: string) => renderIpa(parseMisakiUk(ipa))
const us = (ipa: string, word: string, british?: string) => renderIpa(parseMisakiUs(ipa, word, british))

describe('Misaki entries', () => {
  it('become traditional British notation', () => {
    expect(uk('kImˈɪəɹə')).toBe('kaɪˈmɪərə')
    expect(uk('mˈaləkIt')).toBe('ˈmæləkaɪt')
    expect(uk('mˈɛsQdəːm')).toBe('ˈmesəʊdɜːm')
    expect(uk('ˌɛːɹˈɒfəʤi')).toBe('ˌeəˈrɒfədʒi')
  })

  it('get the schwa some leave out', () => {
    expect(uk('bɹˈɒθl')).toBe('ˈbrɒθəl')
    expect(uk('pˈɛdntɹi')).toBe('ˈpedəntri')
    expect(uk('kˈɪln')).toBe('kɪln')
    expect(uk('ˈatləs')).toBe('ˈætləs')
  })

  it('become American notation, with flaps undone', () => {
    expect(us('kImˈɪɹə', 'chimaera')).toBe('kaɪˈmɪrə')
    expect(us('pˈækədˌɜɹm', 'pachyderm')).toBe('ˈpækədɝm')
    expect(us('fˈiɾᵊl', 'foetal')).toBe('ˈfitəl')
    expect(us('bˈʌʔn', 'button')).toBe('ˈbʌtən')
    expect(unflap('lˈæɾəɹ', 'ladder')).toBe('lˈædəɹ')
    expect(unflap('ˈæɾəɾɪv', 'additive', 'ˈadɪtɪv')).toBe('ˈædətɪv')
  })

  it('keep one pronunciation per part of speech, the usual one first, and skip acronyms', () => {
    const words = readMisaki(JSON.stringify({
      absent: { VERB: 'absˈɛnt', DEFAULT: 'ˈabsᵊnt', NOUN: null }, Polish: 'pˈQlɪʃ', polish: 'pˈɒlɪʃ', Paris: 'pˈaɹɪs', ABS: 'ˈabz',
    }))
    expect([...words]).toEqual([['absent', ['ˈabsᵊnt', 'absˈɛnt']], ['polish', ['pˈɒlɪʃ']], ['paris', ['pˈaɹɪs']]])
  })
})

describe('combining dictionaries', () => {
  it('makes -s and -ed voiceless after a voiceless sound', () => {
    expect(renderIpa(fixEnding(parseMisakiUk('ˈAkz')))).toBe('eɪks')
    expect(renderIpa(fixEnding(parseMisakiUk('ˈɑːʧd')))).toBe('ɑːtʃt')
    expect(renderIpa(fixEnding(parseMisakiUk('dˈɒɡz')))).toBe('dɒɡz')
  })

  it('takes each word from the first dictionary that has it', () => {
    const merged = merge(new Map([['a', ['1']]]), new Map([['a', ['2']], ['b', ['3']]]))
    expect([...merged]).toEqual([['a', ['1']], ['b', ['3']]])
  })

  it('leaves out plurals of better-listed words', () => {
    const dict = new Map(['falafels', 'glass', 'lianas'].map((w) => [w, ['x']] as [string, string[]]))
    expect([...withoutPlurals(dict, new Map([['falafel', ['y']], ['glas', ['y']]])).keys()]).toEqual(['glass', 'lianas'])
  })
})
