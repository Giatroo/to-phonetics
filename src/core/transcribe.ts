import { resolveVariants, type Tagger } from './context.ts'
import { tokenise } from './tokenise.ts'

export type Accent = 'uk' | 'us'

/** Word (lower case) to its pronunciations, most common first. */
export type Dictionary = Readonly<Record<string, readonly string[]>>

/** Connected-speech options. All off gives the citation form of every word. */
export interface PhoneticOptions {
  /** British: a final written r is said before a vowel (far away). */
  linkingR: boolean
  /** British: an r is inserted between vowels across words (law and order). */
  intrusiveR: boolean
  /** Unstressed function words take their weak form (to → /tə/). */
  weakForms: boolean
  /** ‿ joins a word ending in a consonant to a next word starting with a vowel. */
  linkingMarks: boolean
  /** American: t between vowels, before an unstressed vowel, becomes [ɾ] (water). */
  flapping: boolean
}

export const CITATION: PhoneticOptions = {
  linkingR: false, intrusiveR: false, weakForms: false, linkingMarks: false, flapping: false,
}

/** found: in the dictionary; derived: built from listed words (dog's); guess: machine guess; missing: none yet. */
export type WordStatus = 'found' | 'derived' | 'guess' | 'missing'

export interface WordResult {
  kind: 'word'
  text: string
  /** Lower-case key used for lookups and for remembering a chosen variant. */
  key: string
  /** Dictionary pronunciations; empty when the word is missing. */
  variants: string[]
  /** Index into variants. */
  choice: number
  /** What to show, after connected-speech rules. Empty when missing. */
  ipa: string
  status: WordStatus
  /** True when a weak form replaced the dictionary pronunciation. */
  weak?: boolean
  /** True when the sentence settled which of several dictionary pronunciations to use (variants then holds only that one). */
  fromContext?: boolean
}

export interface GapResult {
  kind: 'gap'
  text: string
  ipa: string
}

export type Result = WordResult | GapResult

/** Chosen variant per word key, set when the user picks one. */
export type Choices = Readonly<Record<string, number>>

/** Sentence context for words with several pronunciations (read, object, live). */
export interface ContextOptions {
  /** A part-of-speech tagger; without one only rules on nearby function words apply. */
  tagger?: Tagger
}

const VOWEL_CHARS = new Set('iɪeɛæaʌɑɒɔoʊuɜəɝɚ')
const STRESS = /[ˈˌ]/g
const SIBILANT_END = /(s|z|ʃ|ʒ|tʃ|dʒ)$/
const VOICELESS_END = /[ptkfθ]$/

const startsWithVowel = (ipa: string): boolean => VOWEL_CHARS.has(ipa.replace(STRESS, '').charAt(0))
const endsWithVowel = (ipa: string): boolean => {
  const last = ipa.charAt(ipa.length - 1)
  return last === 'ː' || VOWEL_CHARS.has(last)
}
const endsWithConsonant = (ipa: string): boolean => ipa.length > 0 && !endsWithVowel(ipa)

/** Vowels a British word can end in where r may link or intrude. */
const R_LINKING_END = /(ə|ɑː|ɔː|ɜː)$/

export const normaliseKey = (word: string): string => word.toLowerCase().replace(/’/g, "'")

/** -s ending after a pronunciation: cats /s/, dogs /z/, horses /ɪz/. */
function sSuffix(ipa: string): string {
  if (SIBILANT_END.test(ipa)) return ipa + 'ɪz'
  if (VOICELESS_END.test(ipa)) return ipa + 's'
  return ipa + 'z'
}

/** Look a word up, trying possessives and hyphenated parts when it is not listed. */
export function lookup(word: string, dict: Dictionary): { variants: string[]; status: WordStatus } {
  const key = normaliseKey(word)
  const direct = dict[key]
  if (direct?.length) return { variants: [...direct], status: 'found' }

  if (key.endsWith("'s")) {
    const base = dict[key.slice(0, -2)]
    if (base?.length) return { variants: base.map(sSuffix), status: 'derived' }
  }
  if (key.endsWith("s'") || key.endsWith("'")) {
    const base = dict[key.slice(0, -1)]
    if (base?.length) return { variants: [...base], status: 'derived' }
  }
  // Plurals and -s verbs of listed words (chimaeras), but not words that merely end in s (class, bogus, axis)
  if (/^[a-z]{3,}s$/.test(key) && !/[sui]s$/.test(key)) {
    const base = dict[key.slice(0, -1)]
    if (base?.length) return { variants: base.map(sSuffix), status: 'derived' }
  }
  if (key.includes('-')) {
    const parts = key.split('-').map((part) => dict[part]?.[0])
    if (parts.every(Boolean)) return { variants: [parts.join(' ')], status: 'derived' }
  }
  return { variants: [], status: 'missing' }
}

/** Weak forms of common function words: [British, American]. */
const WEAK_FORMS: Record<string, [string, string]> = {
  a: ['ə', 'ə'], an: ['ən', 'ən'], and: ['ən', 'ən'], the: ['ðə', 'ðə'],
  to: ['tə', 'tə'], of: ['əv', 'əv'], for: ['fə', 'fɚ'], from: ['frəm', 'frəm'],
  at: ['ət', 'ət'], can: ['kən', 'kən'], was: ['wəz', 'wəz'], were: ['wə', 'wɚ'],
  have: ['həv', 'həv'], has: ['həz', 'həz'], had: ['həd', 'həd'], do: ['də', 'də'],
  does: ['dəz', 'dəz'], some: ['səm', 'səm'], but: ['bət', 'bət'], than: ['ðən', 'ðən'],
  as: ['əz', 'əz'], are: ['ə', 'ɚ'], am: ['əm', 'əm'], them: ['ðəm', 'ðəm'],
  her: ['hə', 'hɚ'], must: ['məst', 'məst'], shall: ['ʃəl', 'ʃəl'], us: ['əs', 'əs'],
  your: ['jə', 'jɚ'],
}

/** Before a vowel these take a strong vowel instead of schwa. */
const BEFORE_VOWEL: Record<string, string> = { the: 'ði', to: 'tu', do: 'du' }

/** Words that never take an intrusive r (they change their vowel instead). */
const NO_INTRUSIVE_R = new Set(['a', 'the', 'to', 'do'])

const FLAP = /(?<=[iɪeɛæaʌɑɒɔoʊuəɝɚr])t(?=[iɪeɛæaʌɑɒɔoʊuəɝɚ])/g

/** Is the gap between two words only spaces (no punctuation or line break)? */
const isJoiningGap = (gap: GapResult | undefined): boolean => gap !== undefined && /^[ \t]+$/.test(gap.text)

/** Narrow heteronyms to the pronunciation their sentence calls for, unless the user chose one. */
function applyContext(text: string, results: Result[], choices: Choices, tagger: Tagger | undefined): void {
  const entries: { word: WordResult; start: number; sentenceStart: boolean }[] = []
  let offset = 0
  let sentenceStart = true
  for (const r of results) {
    if (r.kind === 'gap') {
      if (/[.!?;\n]/.test(r.text)) sentenceStart = true
    } else {
      entries.push({ word: r, start: offset, sentenceStart })
      sentenceStart = false
    }
    offset += r.text.length
  }
  const picks = resolveVariants(
    text,
    entries.map(({ word, start, sentenceStart }) => ({
      key: word.key,
      text: word.text,
      // Words the user has chosen for are left alone.
      variants: word.status === 'found' && choices[word.key] === undefined ? word.variants : [],
      start,
      sentenceStart,
    })),
    tagger,
  )
  picks.forEach((pick, i) => {
    if (pick === undefined) return
    const word = entries[i].word
    word.ipa = word.variants[pick]
    word.variants = [word.ipa]
    word.choice = 0
    word.fromContext = true
  })
}

export function transcribe(
  text: string,
  dict: Dictionary,
  accent: Accent,
  options: PhoneticOptions = CITATION,
  choices: Choices = {},
  /** Machine guesses for words missing from the dictionary, by key. */
  guesses: Readonly<Record<string, string>> = {},
  /** Let the sentence pick among a word's pronunciations; off when undefined. */
  context?: ContextOptions,
): Result[] {
  const results: Result[] = tokenise(text).map((token) => {
    if (token.kind === 'gap') return { kind: 'gap', text: token.text, ipa: token.text }
    const key = normaliseKey(token.text)
    const found = lookup(token.text, dict)
    const guess = found.status === 'missing' ? guesses[key] : undefined
    const { variants, status } = guess ? { variants: [guess], status: 'guess' as const } : found
    const chosen = choices[key] ?? 0
    const choice = chosen < variants.length ? chosen : 0
    return { kind: 'word', text: token.text, key, variants, choice, ipa: variants[choice] ?? '', status }
  })

  // Neighbouring words, with the gap between them when it is only spaces.
  const words = results.filter((r): r is WordResult => r.kind === 'word')

  if (context) applyContext(text, results, choices, context.tagger)
  const nextWord = (w: WordResult): { next: WordResult; gap: GapResult } | undefined => {
    const i = results.indexOf(w)
    const gap = results[i + 1]
    const next = results[i + 2]
    if (gap?.kind !== 'gap' || next?.kind !== 'word' || !isJoiningGap(gap)) return undefined
    return { next, gap }
  }
  const isPhraseEnd = (w: WordResult): boolean => nextWord(w) === undefined

  if (options.weakForms) {
    for (const w of words) {
      const weak = WEAK_FORMS[w.key]
      if (!weak || w.status === 'missing' || isPhraseEnd(w)) continue
      const next = nextWord(w)?.next
      w.ipa = next && startsWithVowel(next.ipa) && BEFORE_VOWEL[w.key] ? BEFORE_VOWEL[w.key] : weak[accent === 'uk' ? 0 : 1]
      w.weak = true
    }
  }

  if (accent === 'uk' && (options.linkingR || options.intrusiveR)) {
    for (const w of words) {
      const link = nextWord(w)
      if (!link || !w.ipa || !startsWithVowel(link.next.ipa) || !R_LINKING_END.test(w.ipa)) continue
      const writtenR = /r+e?$/.test(w.key)
      if (writtenR ? options.linkingR : options.intrusiveR && !NO_INTRUSIVE_R.has(w.key)) w.ipa += 'r'
    }
  }

  if (accent === 'us' && options.flapping) {
    for (const w of words) w.ipa = w.ipa.replace(FLAP, 'ɾ')
  }

  if (options.linkingMarks) {
    for (const w of words) {
      const link = nextWord(w)
      if (link && endsWithConsonant(w.ipa) && startsWithVowel(link.next.ipa)) link.gap.ipa = '‿'
    }
  }

  return results
}
