import { useEffect, useState } from 'react'
import { LANG, pickVoice, splitSentences, type SpeechProgress } from './core/reading.ts'
import type { Accent } from './core/transcribe.ts'

export { voicesFor, type SpeechProgress } from './core/reading.ts'

export const speechSupported = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window

// Chrome loads its voices on the first request: ask early so the best one is ready by the first Play.
if (speechSupported()) window.speechSynthesis.getVoices()

/** The browser's voices, kept current: most browsers load them after the page does. */
export function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => (speechSupported() ? window.speechSynthesis.getVoices() : []))
  useEffect(() => {
    if (!speechSupported()) return
    const synth = window.speechSynthesis
    const refresh = () => setVoices(synth.getVoices())
    refresh()
    synth.addEventListener('voiceschanged', refresh)
    return () => synth.removeEventListener('voiceschanged', refresh)
  }, [])
  return voices
}

export interface SpeakOptions {
  accent: Accent
  rate: number
  /** A voice's voiceURI; empty picks the most natural voice. */
  voiceURI?: string
  onEnd: () => void
  onProgress?: (progress: SpeechProgress) => void
}

/** How long to wait for a word boundary before highlighting the whole sentence. */
export const SENTENCE_FALLBACK_MS = 1000

// Bumped by every speak and stop, so events from cancelled utterances are ignored.
let session = 0

/**
 * Read text aloud in the accent's voice, one sentence per utterance:
 * Chrome cuts off utterances that run longer than about 14 seconds.
 */
export function speak(text: string, { accent, rate, voiceURI, onEnd, onProgress }: SpeakOptions): void {
  const synth = window.speechSynthesis
  const id = ++session
  synth.cancel()
  const sentences = splitSentences(text)
  if (sentences.length === 0) return onEnd()
  const voice = pickVoice(synth.getVoices(), accent, voiceURI)
  const live = (fn: () => void) => () => id === session && fn()
  sentences.forEach((sentence, i) => {
    const utterance = new SpeechSynthesisUtterance(sentence.text)
    const range = { start: sentence.start, end: sentence.start + sentence.text.length }
    utterance.lang = LANG[accent]
    if (voice) utterance.voice = voice
    utterance.rate = rate
    // Voices that report words do so right away; only light up the whole sentence for those that don't.
    let wordSeen = false
    utterance.onstart = live(() => {
      setTimeout(live(() => wordSeen || onProgress?.({ sentence: range, word: null })), SENTENCE_FALLBACK_MS)
    })
    utterance.onboundary = (e: SpeechSynthesisEvent) => {
      if (id !== session || e.name !== 'word') return
      wordSeen = true
      onProgress?.({ sentence: range, word: sentence.start + e.charIndex })
    }
    if (i === sentences.length - 1) {
      utterance.onend = live(onEnd)
      utterance.onerror = live(onEnd)
    }
    synth.speak(utterance)
  })
}

export function stopSpeaking(): void {
  session++
  if (speechSupported()) window.speechSynthesis.cancel()
}
