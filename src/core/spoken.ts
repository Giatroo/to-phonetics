/**
 * The text handed to the browser's voice. Voices only read spelling, so where
 * the transcription says something a voice would not guess (a pronunciation
 * the user picked, an intrusive r), the word is respelt: as a word that is
 * only ever said that way (your /jɔː/ → "yore"), or with an r added.
 */
import type { Choices, Dictionary, Result, WordResult } from './transcribe.ts'

export interface Spoken {
  text: string
  /** For each offset in text (and its end), the matching offset in the original text. */
  toOriginal: number[]
}

const STRESS = /[ˈˌ]/g
const plain = (ipa: string): string => ipa.replace(STRESS, '')

/** Common words, so the voice is never handed an obscure name or abbreviation to read. */
export type CommonWords = ReadonlySet<string>

const homophoneCache = new WeakMap<Dictionary, WeakMap<CommonWords, Map<string, string>>>()

/**
 * Pronunciation to a common word that has only that one pronunciation, for
 * respelling. Shorter words win, then alphabetical order.
 */
export function homophones(dict: Dictionary, common: CommonWords): Map<string, string> {
  let byCommon = homophoneCache.get(dict)
  if (!byCommon) homophoneCache.set(dict, (byCommon = new WeakMap()))
  let index = byCommon.get(common)
  if (index) return index
  index = new Map()
  for (const [word, prons] of Object.entries(dict)) {
    if (prons.length !== 1 || !common.has(word) || !/^[a-z]{2,}$/.test(word)) continue
    const key = plain(prons[0])
    const best = index.get(key)
    if (!best || word.length < best.length || (word.length === best.length && word < best)) index.set(key, word)
  }
  byCommon.set(common, index)
  return index
}

/** The spelling a voice should read for one word, or null to keep it. */
export function respell(w: WordResult, dict: Dictionary, choices: Choices, common?: CommonWords): string | null {
  if (w.variants.length === 0) return null
  const base = w.variants[w.choice] ?? ''
  let spelling: string | null = null
  // A pronunciation the user picked, or that the sentence settled: say that one.
  const picked = (w.variants.length > 1 && choices[w.key] !== undefined) || w.fromContext
  if (picked && !w.weak && common) {
    const same = homophones(dict, common).get(plain(base))
    if (same && same !== w.key) spelling = matchCase(w.text, same)
  }
  // An r the rules added after a word not spelt with one (law and order): spell it in, so the voice links it.
  if (w.ipa.endsWith('r') && !base.endsWith('r') && !/r$/i.test(w.text)) spelling = (spelling ?? w.text) + 'r'
  return spelling
}

const matchCase = (model: string, word: string): string =>
  model === model.toUpperCase() && model.length > 1
    ? word.toUpperCase()
    : model[0] === model[0].toUpperCase()
      ? word[0].toUpperCase() + word.slice(1)
      : word

/** The text to read aloud for these results, with a map back to the original offsets. */
export function spokenText(results: readonly Result[], dict: Dictionary, choices: Choices, common?: CommonWords): Spoken {
  let text = ''
  const toOriginal: number[] = []
  let offset = 0
  for (const r of results) {
    const said = (r.kind === 'word' && respell(r, dict, choices, common)) || r.text
    for (let i = 0; i < said.length; i++) toOriginal.push(offset + Math.max(0, Math.min(i, r.text.length - 1)))
    text += said
    offset += r.text.length
  }
  toOriginal.push(offset)
  return { text, toOriginal }
}
