/** Pure helpers for reading text aloud: picking a voice and following the reading position. */
import type { Accent, Result } from './transcribe.ts'

export const LANG: Record<Accent, string> = { uk: 'en-GB', us: 'en-US' }

/** Voice tags vary by platform (en-GB, en_GB, en_gb): compare them loosely. */
export const sameLang = (tag: string, lang: string): boolean => tag.replace('_', '-').toLowerCase() === lang.toLowerCase()

/** The parts of a SpeechSynthesisVoice that ranking needs. */
export interface VoiceInfo {
  name: string
  lang: string
  localService: boolean
  voiceURI: string
}

// Old formant and SAPI voices sound robotic ("Microsoft Zira - English (United States)",
// "Microsoft Hazel Desktop - ..."), as do Apple's novelty voices.
const ROBOTIC =
  /espeak|^microsoft (david|zira|hazel|george|mark|susan|james|linda|richard|catherine|sean|heera|ravi)\b(?! online)|^(albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox)\b/i

/**
 * How natural a voice sounds, lower is better: neural voices (Edge's
 * "Online (Natural)", Apple's Premium), then Google's, then other network
 * voices, then local ones, with the old robotic voices last.
 */
export function voiceRank(voice: VoiceInfo): number {
  if (/natural|neural|online|premium/i.test(voice.name)) return 0
  if (ROBOTIC.test(voice.name)) return 5
  if (/google/i.test(voice.name)) return 1
  if (/enhanced/i.test(voice.name)) return 2
  if (!voice.localService) return 3
  return 4
}

/** The accent's voices, most natural first (ties keep the platform's order). */
export function voicesFor<V extends VoiceInfo>(voices: readonly V[], accent: Accent): V[] {
  return voices
    .filter((v) => sameLang(v.lang, LANG[accent]))
    .map((v, i) => ({ v, i, rank: voiceRank(v) }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .map(({ v }) => v)
}

/** The chosen voice when it is available, else the most natural one for the accent. */
export function pickVoice<V extends VoiceInfo>(voices: readonly V[], accent: Accent, voiceURI = ''): V | undefined {
  const ranked = voicesFor(voices, accent)
  return (voiceURI && ranked.find((v) => v.voiceURI === voiceURI)) || ranked[0]
}

export interface Sentence {
  text: string
  /** Offset of the sentence in the whole text. */
  start: number
}

/** Split text into sentences, keeping where each starts. */
export function splitSentences(text: string): Sentence[] {
  const sentences: Sentence[] = []
  for (const match of text.matchAll(/[^.!?\n]+[.!?]*/g)) {
    const trimmed = match[0].trim()
    if (!trimmed) continue
    sentences.push({ text: trimmed, start: match.index + match[0].length - match[0].trimStart().length })
  }
  return sentences
}

export interface TimedWord {
  /** Offset of the word in the sentence. */
  start: number
  /** Estimated time from the start of the sentence, in ms at normal speed. */
  at: number
}

const WORD_MS = 60
const LETTER_MS = 65
// Digits are read as whole words ("7" is "seven").
const DIGIT_MS = 300
const PAUSE_MS = 250

/**
 * Estimate when each word of a sentence is said, for voices that don't report
 * it (Chrome's Google voices): longer words take longer, and commas pause.
 */
export function estimateTiming(sentence: string): { words: TimedWord[]; total: number } {
  const words: TimedWord[] = []
  let total = 0
  for (const { 0: chunk, index } of sentence.matchAll(/\S+/g)) {
    const letters = chunk.match(/\p{L}/gu)?.length ?? 0
    const digits = chunk.match(/\p{N}/gu)?.length ?? 0
    if (letters + digits > 0) {
      words.push({ start: index + chunk.search(/[\p{L}\p{N}]/u), at: total })
      total += WORD_MS + letters * LETTER_MS + digits * DIGIT_MS
    }
    if (/[,;:)\u2013\u2014]$|^-+$/.test(chunk)) total += PAUSE_MS
  }
  return { words, total }
}

/** The results that make up each sentence of the text, with the offset where the sentence starts. */
export function sentenceResults<R extends Pick<Result, 'kind' | 'text' | 'ipa'>>(text: string, results: readonly R[]): { start: number; text: string; results: R[] }[] {
  const starts = resultStarts(results)
  return splitSentences(text).map((sentence) => {
    const end = sentence.start + sentence.text.length
    const inside: R[] = []
    results.forEach((r, i) => {
      const from = Math.max(starts[i], sentence.start)
      const to = Math.min(starts[i] + r.text.length, end)
      // Gaps can reach over the sentence's edges (". "): keep the part inside.
      if (from < to) inside.push(r.kind === 'gap' ? { ...r, text: r.text.slice(from - starts[i], to - starts[i]) } : r)
    })
    return { start: sentence.start, text: sentence.text, results: inside }
  })
}

/** Offset of each result in the text it was transcribed from (results keep every character). */
export function resultStarts(results: readonly Pick<Result, 'text'>[]): number[] {
  let offset = 0
  return results.map((r) => {
    const start = offset
    offset += r.text.length
    return start
  })
}

/** Index of the word being spoken at an offset in the text, or -1. */
export function spokenWord(results: readonly Pick<Result, 'kind' | 'text'>[], offset: number | null): number {
  if (offset === null) return -1
  const starts = resultStarts(results)
  // The word containing the offset, else the first word after it (boundaries can land on a space).
  return results.findIndex((r, i) => r.kind === 'word' && starts[i] + r.text.length > offset)
}
