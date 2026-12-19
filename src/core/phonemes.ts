/**
 * Phoneme-level helpers shared by the dictionary build script and the app.
 *
 * A pronunciation is handled as a list of phonemes. Stress belongs to the
 * vowel of the stressed syllable; `renderIpa` moves the stress mark to the
 * start of that syllable, as dictionaries print it (əˈplaɪ, not əpˈlaɪ).
 */

export type Stress = 0 | 1 | 2 // 0 = none, 1 = primary (ˈ), 2 = secondary (ˌ)

export interface Phoneme {
  symbol: string
  stress: Stress
}

/** Every vowel symbol used in our British (Gimson) and American output. */
export const VOWELS: ReadonlySet<string> = new Set([
  // British, traditional (Gimson) notation
  'iː', 'ɪ', 'e', 'æ', 'ʌ', 'ɑː', 'ɒ', 'ɔː', 'ʊ', 'uː', 'ɜː', 'ə', 'i', 'u',
  'eɪ', 'aɪ', 'ɔɪ', 'əʊ', 'aʊ', 'ɪə', 'eə', 'ʊə',
  // American (General American, CMUdict based)
  'ɛ', 'ɑ', 'ɔ', 'ɝ', 'ɚ', 'oʊ',
])

export const CONSONANTS: ReadonlySet<string> = new Set([
  'p', 'b', 't', 'd', 'k', 'ɡ', 'f', 'v', 'θ', 'ð', 's', 'z', 'ʃ', 'ʒ',
  'h', 'tʃ', 'dʒ', 'm', 'n', 'ŋ', 'l', 'r', 'w', 'j',
])

export const isVowel = (symbol: string): boolean => VOWELS.has(symbol)

/** Consonant clusters that can start an English syllable (maximal onset). */
const ONSETS: ReadonlySet<string> = new Set([
  // single consonants (ŋ cannot start a syllable)
  ...[...CONSONANTS].filter((c) => c !== 'ŋ'),
  // stop or fricative + l/r
  'pl', 'bl', 'kl', 'ɡl', 'fl', 'sl',
  'pr', 'br', 'tr', 'dr', 'kr', 'ɡr', 'fr', 'θr', 'ʃr',
  // + w
  'tw', 'dw', 'kw', 'ɡw', 'θw', 'sw',
  // s + consonant
  'sp', 'st', 'sk', 'sm', 'sn', 'sf',
  // + j (British tune /tjuːn/, all accents music /mjuː/)
  'pj', 'bj', 'tj', 'dj', 'kj', 'ɡj', 'fj', 'vj', 'θj', 'mj', 'nj', 'hj', 'lj', 'sj', 'zj',
  // three consonants
  'spl', 'spr', 'str', 'skr', 'skw', 'spj', 'stj', 'skj',
])

/**
 * Index where the syllable whose vowel sits at `vowelIndex` starts:
 * the longest run of preceding consonants that is a valid onset.
 */
export function syllableStart(phonemes: readonly Phoneme[], vowelIndex: number): number {
  let firstConsonant = vowelIndex
  while (firstConsonant > 0 && !isVowel(phonemes[firstConsonant - 1].symbol)) {
    firstConsonant--
  }
  // A word-initial cluster always belongs to the first syllable.
  if (firstConsonant === 0) return 0
  for (let start = firstConsonant; start < vowelIndex; start++) {
    const cluster = phonemes.slice(start, vowelIndex).map((p) => p.symbol).join('')
    if (ONSETS.has(cluster)) return start
  }
  return vowelIndex
}

const STRESS_MARK: Record<Stress, string> = { 0: '', 1: 'ˈ', 2: 'ˌ' }

/**
 * Render phonemes as an IPA string with stress marks at syllable starts.
 * Follows learner-dictionary practice: one-syllable words get no mark
 * (/bed/, not /ˈbed/), and secondary stress is shown only before the primary
 * (/ˌaʊtˈstændɪŋ/, but /ˈfəʊtəɡrɑːf/ rather than /ˈfəʊtəˌɡrɑːf/).
 * When a source gives several primary stresses, the last one stays primary
 * and earlier ones become secondary.
 */
export function renderIpa(phonemes: readonly Phoneme[]): string {
  const marks = new Map<number, string>()
  const syllables = phonemes.filter((p) => isVowel(p.symbol)).length
  const lastPrimary = phonemes.findLastIndex((p) => p.stress === 1 && isVowel(p.symbol))
  if (syllables > 1) phonemes.forEach((p, i) => {
    if (!p.stress || !isVowel(p.symbol) || (lastPrimary >= 0 && i > lastPrimary)) return
    marks.set(syllableStart(phonemes, i), STRESS_MARK[i === lastPrimary ? 1 : 2])
  })
  return phonemes.map((p, i) => (marks.get(i) ?? '') + p.symbol).join('')
}
