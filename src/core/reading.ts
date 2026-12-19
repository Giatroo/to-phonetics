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

/** Where reading has got to, as offsets in the text. word is null until the voice reports words (some never do). */
export interface SpeechProgress {
  sentence: { start: number; end: number }
  word: number | null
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

export interface Highlight {
  /** Index of the result being spoken, or -1. */
  word: number
  /** Indexes of the words in the sentence being spoken, when the voice reports no words. */
  sentence: Set<number>
}

/** Which results to highlight for the reading progress. */
export function highlightFor(results: readonly Pick<Result, 'kind' | 'text'>[], progress: SpeechProgress | null): Highlight {
  const none: Highlight = { word: -1, sentence: new Set() }
  if (!progress) return none
  const starts = resultStarts(results)
  if (progress.word !== null) {
    const at = progress.word
    // The word containing the offset, else the first word after it (boundaries can land on a space).
    const word = results.findIndex((r, i) => r.kind === 'word' && starts[i] + r.text.length > at)
    return { word, sentence: new Set() }
  }
  const { start, end } = progress.sentence
  const sentence = new Set<number>()
  results.forEach((r, i) => {
    if (r.kind === 'word' && starts[i] < end && starts[i] + r.text.length > start) sentence.add(i)
  })
  return { word: -1, sentence }
}
