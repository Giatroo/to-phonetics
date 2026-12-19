import { CONSONANTS, VOWELS, isVowel, type Phoneme, type Stress } from './phonemes.ts'

/**
 * Parse an American IPA transcription from eSpeak NG into our broad General
 * American notation (the CMUdict style: no length marks, /r/, /ɝ/ and /ɚ/).
 */
const RENAME: Record<string, string> = {
  'iː': 'i', 'uː': 'u', 'ɑː': 'ɑ', 'ɔː': 'ɔ', 'ɜː': 'ɝ', 'ɜ': 'ɝ', 'ɚː': 'ɝ',
  'ɹ': 'r', 'g': 'ɡ', 't͡ʃ': 'tʃ', 'd͡ʒ': 'dʒ', 'ᵻ': 'ɪ', 'ɾ': 't', 'əʊ': 'oʊ', 'e': 'ɛ', 'ɒ': 'ɑ',
}

const SOURCE_SYMBOLS = [...new Set([...VOWELS, ...CONSONANTS, ...Object.keys(RENAME), 'ɐ'])]
  .sort((a, b) => b.length - a.length)

export function parseUsIpa(ipa: string): Phoneme[] {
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
    i += symbol.length
    let out = RENAME[symbol] ?? symbol
    if (out === 'ɐ') out = pending ? 'ʌ' : 'ə'
    // eSpeak writes "ɚɹ" or "ɝɹ" in some words: the r is already in the vowel.
    if (out === 'r' && (phonemes.at(-1)?.symbol === 'ɚ' || phonemes.at(-1)?.symbol === 'ɝ')) continue
    if (isVowel(out)) {
      phonemes.push({ symbol: out, stress: pending })
      pending = 0
    } else {
      phonemes.push({ symbol: out, stress: 0 })
    }
  }
  return phonemes
}
