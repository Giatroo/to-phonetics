import { CONSONANTS, VOWELS, isVowel, type Phoneme, type Stress } from './phonemes.ts'

/**
 * Parse a British IPA transcription from one of our sources into phonemes in
 * traditional (Gimson) notation: /e/ not /ɛ/, /eə/ not /ɛə/, /r/ not /ɹ/.
 *
 * The sources disagree on /ɐ/: Britfone uses it for the STRUT vowel (cup),
 * ipa-dict (eSpeak-derived) for a word-final schwa (water).
 * `unstressedAshIsSchwa` picks the second reading for unstressed /ɐ/.
 */
export interface UkParseOptions {
  /** Unstressed ɐ means /ə/ (ipa-dict) rather than /ʌ/ (Britfone). */
  unstressedAshIsSchwa: boolean
}

const RENAME: Record<string, string> = {
  'ɛ': 'e', 'ɛə': 'eə', 'ɛː': 'eə', 'ɹ': 'r', 'g': 'ɡ', 't͡ʃ': 'tʃ', 'd͡ʒ': 'dʒ',
  // NEAR (beer) and the end of "anaemia": Britfone writes both ɪə
  'iə': 'ɪə',
  // eSpeak NG's plain a is the TRAP vowel
  'a': 'æ',
  // Long vowels some entries write without the length mark
  'ɔ': 'ɔː', 'ɑ': 'ɑː', 'ɜ': 'ɜː',
  // eSpeak NG extras: reduced i (roses) and the flap, shown in citation form
  'ᵻ': 'ɪ', 'ɾ': 't',
}

/** American-only symbols: a British entry using one is rejected. */
const AMERICAN_ONLY: ReadonlySet<string> = new Set(['ɚ', 'ɝ', 'oʊ'])

// Every symbol a source may use, longest first so diphthongs win over their parts.
const SOURCE_SYMBOLS = [...new Set([...VOWELS, ...CONSONANTS, ...Object.keys(RENAME), 'ɐ'])]
  .sort((a, b) => b.length - a.length)

export function parseUkIpa(ipa: string, options: UkParseOptions): Phoneme[] {
  const text = ipa.replace(/[/\s.]|\u200d|\u0361/g, '')
  const phonemes: Phoneme[] = []
  let pending: Stress = 0
  let i = 0
  while (i < text.length) {
    const char = text[i]
    if (char === 'ˈ' || char === 'ˌ') {
      pending = char === 'ˈ' ? 1 : 2
      i++
      continue
    }
    const symbol = SOURCE_SYMBOLS.find((s) => text.startsWith(s, i))
    if (!symbol) throw new Error(`Unknown symbol at "${text.slice(i)}" in "${ipa}"`)
    if (AMERICAN_ONLY.has(symbol)) throw new Error(`American symbol "${symbol}" in "${ipa}"`)
    i += symbol.length
    let out = RENAME[symbol] ?? symbol
    if (out === 'ɐ') out = pending === 0 && options.unstressedAshIsSchwa ? 'ə' : 'ʌ'
    if (isVowel(out)) {
      phonemes.push({ symbol: out, stress: pending })
      pending = 0
    } else {
      phonemes.push({ symbol: out, stress: 0 })
    }
  }
  return phonemes
}
