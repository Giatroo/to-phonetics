/**
 * Checks on the built dictionaries. Run `npm run build:dict` first;
 * the suite is skipped when public/dict/ has not been built.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const DIR = join(import.meta.dirname, '..', 'public', 'dict')
const built = existsSync(join(DIR, 'uk.json')) && existsSync(join(DIR, 'us.json'))
const load = (accent: string): Record<string, string[]> =>
  JSON.parse(readFileSync(join(DIR, `${accent}.json`), 'utf8'))

// Characters each accent's output may contain.
const UK_CHARS = new Set('abdefhijklmnprstuvwzæðŋɑɒɔəɜɡɪʃʊʌʒθˈˌː')
const US_CHARS = new Set('abdefhijklmnoprstuvwzæðŋɑɔəɚɛɝɡɪʃʊʌʒθˈˌ')

// Hand-checked first variants, one or two words per lexical set.
const GOLDEN: [word: string, uk: string, us: string][] = [
  ['cat', 'kæt', 'kæt'],
  ['bath', 'bɑːθ', 'bæθ'],
  ['lot', 'lɒt', 'lɑt'],
  ['thought', 'θɔːt', 'θɔt'],
  ['goat', 'ɡəʊt', 'ɡoʊt'],
  ['nurse', 'nɜːs', 'nɝs'],
  ['start', 'stɑːt', 'stɑrt'],
  ['north', 'nɔːθ', 'nɔrθ'],
  ['square', 'skweə', 'skwɛr'],
  ['near', 'nɪə', 'nɪr'],
  ['cure', 'kjʊə', 'kjʊr'],
  ['face', 'feɪs', 'feɪs'],
  ['price', 'praɪs', 'praɪs'],
  ['choice', 'tʃɔɪs', 'tʃɔɪs'],
  ['mouth', 'maʊθ', 'maʊθ'],
  ['happy', 'ˈhæpi', 'ˈhæpi'],
  ['letter', 'ˈletə', 'ˈlɛtɚ'],
  ['butter', 'ˈbʌtə', 'ˈbʌtɚ'],
  ['tune', 'tjuːn', 'tun'],
  ['water', 'ˈwɔːtə', 'ˈwɔtɚ'],
  ['photograph', 'ˈfəʊtəɡrɑːf', 'ˈfoʊtəɡræf'],
  ['apply', 'əˈplaɪ', 'əˈplaɪ'],
  ['astonish', 'əˈstɒnɪʃ', 'əˈstɑnɪʃ'],
  ['outstanding', 'ˌaʊtˈstændɪŋ', 'ˌaʊtˈstændɪŋ'],
  // Lesser-known words that one of the sources gets wrong
  ['chimaera', 'kaɪˈmɪərə', 'kaɪˈmɪrə'],
  ['chimera', 'kaɪˈmɪərə', 'kaɪˈmɪrə'],
  ['malachite', 'ˈmæləkaɪt', 'ˈmæləkaɪt'],
  ['cichlid', 'ˈsɪklɪd', 'ˈsɪkləd'],
  ['baguette', 'bæˈɡet', 'ˌbæˈɡɛt'],
  ['chenille', 'ʃəˈniːl', 'ʃəˈnil'],
  ['thyme', 'taɪm', 'taɪm'],
  ['viscount', 'ˈvaɪkaʊnt', 'ˈvaɪkaʊnt'],
  ['aches', 'eɪks', 'eɪks'],
  ['beer', 'bɪə', 'bɪr'],
  ['pedantry', 'ˈpedəntri', 'ˈpɛdəntri'],
  // Britfone's mistakes, taken from Misaki instead.
  ['soot', 'sʊt', 'sʊt'],
  ['sieve', 'sɪv', 'sɪv'],
  ['version', 'ˈvɜːʃən', 'ˈvɝʒən'],
]

// Words that must keep more than one pronunciation.
const VARIANTS = ['read', 'live', 'either', 'the']

describe.skipIf(!built)('built dictionaries', () => {
  const uk = built ? load('uk') : {}
  const us = built ? load('us') : {}

  it('cover enough words', () => {
    expect(Object.keys(uk).length).toBeGreaterThan(60_000)
    expect(Object.keys(us).length).toBeGreaterThan(120_000)
  })

  it.each([
    ['uk', UK_CHARS],
    ['us', US_CHARS],
  ] as const)('%s uses only its own IPA symbols', (accent, allowed) => {
    const dict = accent === 'uk' ? uk : us
    const bad = Object.entries(dict).filter(([, variants]) =>
      variants.some((ipa) => ipa === '' || [...ipa].some((c) => !allowed.has(c))),
    )
    expect(bad.slice(0, 10)).toEqual([])
  })

  it.each(GOLDEN)('%s', (word, ukIpa, usIpa) => {
    expect(uk[word]?.[0]).toBe(ukIpa)
    expect(us[word]?.[0]).toBe(usIpa)
  })

  it.each(VARIANTS)('%s keeps its variants', (word) => {
    expect(uk[word]?.length).toBeGreaterThan(1)
    expect(us[word]?.length).toBeGreaterThan(1)
  })
})
