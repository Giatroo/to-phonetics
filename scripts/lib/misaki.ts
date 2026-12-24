import { parseUkIpa } from '../../src/core/ipa-uk.ts'
import { parseUsIpa } from '../../src/core/ipa-us.ts'
import type { Phoneme } from '../../src/core/phonemes.ts'

/**
 * Read the pronunciation dictionaries of Misaki (github.com/hexgrad/misaki).
 * They write some sounds as single letters, see EN_PHONES.md there.
 */
const SHORTHAND: Record<string, string> = {
  'ʤ': 'dʒ', 'ʧ': 'tʃ', A: 'eɪ', I: 'aɪ', W: 'aʊ', Y: 'ɔɪ', 'ᵊ': 'ə',
}

/** An l or n that is a syllable of its own, written without its schwa: /brɒθl/, /pedntri/. */
const BARE_SYLLABIC = /(?<=[pbtdkɡfvθðszʃʒmnŋ])(?=[ln](?![iɪeɛæaʌɑɒɔoʊuɜəˈˌ]))/g

function expand(ipa: string): string {
  // ʔ is how some American entries write the t of "button"
  return ipa.replace(/ʔ/g, 't').replace(/[ʤʧAIWYᵊ]/g, (c) => SHORTHAND[c]).replace(BARE_SYLLABIC, 'ə')
}

export function parseMisakiUk(ipa: string): Phoneme[] {
  const text = expand(ipa).replace(/Q/g, 'əʊ').replace(/əː/g, 'ɜː')
  return parseUkIpa(text, { unstressedAshIsSchwa: true })
}

const T_LIKE = /tʃ|dʒ|[tdɾ]/g

/**
 * American entries write both /t/ and /d/ between vowels as the flap ɾ. The
 * British entry tells which it was; without one the spelling does.
 */
export function unflap(ipa: string, word: string, british?: string): string {
  const uk = british?.match(T_LIKE)
  const usCount = ipa.match(T_LIKE)?.length
  let i = -1
  return ipa.replace(T_LIKE, (symbol) => {
    i++
    if (symbol !== 'ɾ') return symbol
    const same = uk?.length === usCount ? uk?.[i] : undefined
    if (same === 't' || same === 'd') return same
    return word.includes('t') ? 't' : 'd'
  })
}

export function parseMisakiUs(ipa: string, word: string, british?: string): Phoneme[] {
  const text = unflap(expand(ipa), word, british && expand(british))
    .replace(/O/g, 'oʊ').replace(/ɜɹ/g, 'ɝ').replace(/əɹ/g, 'ɚ')
  return parseUsIpa(text)
}

/** One pronunciation, or one per part of speech ("DEFAULT" being the usual one). */
type Entry = string | Record<string, string | null>
export type MisakiData = Record<string, Entry>

/**
 * Pronunciations by lower-case word, the usual one first. Capitalised names
 * are included unless the same word exists in lower case; acronyms are not.
 */
export function readMisaki(json: string): Map<string, string[]> {
  const entries = Object.entries(JSON.parse(json) as MisakiData)
  const words = new Map<string, string[]>()
  for (const wantLower of [true, false]) {
    for (const [raw, entry] of entries) {
      const word = raw.toLowerCase()
      if ((raw === word) !== wantLower || words.has(word)) continue
      if (!wantLower && raw.slice(1) !== word.slice(1)) continue
      const all = typeof entry === 'string' ? [entry] : [entry.DEFAULT, ...Object.values(entry)]
      const ipas = [...new Set(all.filter((ipa): ipa is string => !!ipa))]
      if (ipas.length) words.set(word, ipas)
    }
  }
  return words
}
