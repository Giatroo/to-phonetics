/** Pure helpers for Google's Chirp 3 HD voices, which can be told exactly which IPA to say. */
import { LANG } from './reading.ts'
import type { Accent, Result, WordResult } from './transcribe.ts'

export const GOOGLE_VOICES = [
  { id: 'google:Erinome', name: 'Erinome', label: 'Google Erinome (female)' },
  { id: 'google:Algenib', name: 'Algenib', label: 'Google Algenib (male)' },
] as const

export type GoogleVoice = (typeof GOOGLE_VOICES)[number]

/** The Google voice to read with, or undefined for a browser voice. With no voice chosen, Google's are the best there are. */
export const pickGoogleVoice = (chosen: string): GoogleVoice | undefined =>
  chosen === '' ? GOOGLE_VOICES[0] : GOOGLE_VOICES.find((v) => v.id === chosen)

/**
 * Our IPA in the symbols Google takes, tested against 3,000 words of each dictionary on 2026-12-26.
 * British refuses e, r and the short i and u (the ends of happy and "to" before a vowel) and /əʊə/;
 * American takes our symbols but refuses /iə/ at a stress (idea).
 */
export function googleIpa(ipa: string, accent: Accent): string {
  if (accent === 'us') return ipa.replace(/iə/g, 'iːə')
  return ipa
    .replace(/e(?![ɪə])/g, 'ɛ')
    .replace(/r/g, 'ɹ')
    .replace(/([iu])(?!ː)/g, '$1ː')
    .replace(/əʊə/g, 'əʊ.ə')
}

export interface Pronunciation {
  phrase: string
  phoneticEncoding: 'PHONETIC_ENCODING_IPA'
  pronunciation: string
}

export interface GoogleRequest {
  input: { text: string; customPronunciations?: { pronunciations: Pronunciation[] } }
  voice: { languageCode: string; name: string }
  audioConfig: { audioEncoding: 'MP3' }
}

/** The request that reads one sentence, given as its results, the way the transcription shows it. */
export function googleRequest(sentence: readonly Pick<Result, 'kind' | 'text' | 'ipa'>[], accent: Accent, voice: GoogleVoice): GoogleRequest {
  const said = (r: Pick<WordResult, 'ipa'>) => googleIpa(r.ipa, accent)
  // One pronunciation per phrase, whatever its case. A word said in two ways (I read it, I will read it)
  // gets a number each time, which Google doesn't say.
  const ways = new Map<string, Set<string>>()
  for (const r of sentence) {
    if (r.kind !== 'word') continue
    const key = r.text.toLowerCase()
    ways.set(key, (ways.get(key) ?? new Set()).add(said(r)))
  }
  const pronunciations = new Map<string, string>()
  const text = sentence
    .map((r, i) => {
      if (r.kind !== 'word') return r.text
      const key = r.text.toLowerCase()
      const phrase = (ways.get(key)?.size ?? 0) > 1 ? `${r.text}${i}` : r.text
      if (r.ipa) pronunciations.set(phrase.toLowerCase(), said(r))
      return phrase
    })
    .join('')
  return {
    input: {
      text,
      ...(pronunciations.size && {
        customPronunciations: {
          pronunciations: [...pronunciations].map(([phrase, pronunciation]) => ({
            phrase,
            phoneticEncoding: 'PHONETIC_ENCODING_IPA' as const,
            pronunciation,
          })),
        },
      }),
    },
    voice: { languageCode: LANG[accent], name: `${LANG[accent]}-Chirp3-HD-${voice.name}` },
    audioConfig: { audioEncoding: 'MP3' },
  }
}

/** The same request without the pronunciations Google's error message says it can't take, or without any if it names none. */
export function withoutRefused(request: GoogleRequest, message: string): GoogleRequest {
  const listed = /phrases are invalid: (.+?)\. Please/.exec(message)?.[1].split(', ') ?? []
  const all = request.input.customPronunciations?.pronunciations ?? []
  const kept = listed.length ? all.filter((p) => !listed.includes(p.phrase)) : []
  const { text } = request.input
  return { ...request, input: kept.length && kept.length < all.length ? { text, customPronunciations: { pronunciations: kept } } : { text } }
}
