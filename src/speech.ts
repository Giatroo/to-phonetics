import { useEffect, useState } from 'react'
import { estimateTiming, LANG, pickVoice, splitSentences } from './core/reading.ts'
import type { Accent } from './core/transcribe.ts'

export { voicesFor } from './core/reading.ts'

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
  /** Called with the offset in the text of each word as it is said. */
  onWord?: (offset: number) => void
}

/** How long to wait for a voice to report its first word before estimating the timing instead. */
const ESTIMATE_AFTER_MS = 400

/**
 * How slowly each voice that doesn't report words speaks, compared with the
 * estimate: learnt from the sentences it has read, so the highlight keeps up.
 */
const pace = new Map<string, number>()

// Bumped by every speak and stop, so events from cancelled utterances are ignored.
let session = 0

/**
 * Read text aloud in the accent's voice, one sentence per utterance:
 * Chrome cuts off utterances that run longer than about 14 seconds.
 */
export function speak(text: string, { accent, rate, voiceURI, onEnd, onWord }: SpeakOptions): void {
  const synth = window.speechSynthesis
  const id = ++session
  synth.cancel()
  const sentences = splitSentences(text)
  if (sentences.length === 0) return onEnd()
  const voice = pickVoice(synth.getVoices(), accent, voiceURI)
  const live = (fn: () => void) => () => id === session && fn()
  sentences.forEach((sentence, i) => {
    const utterance = new SpeechSynthesisUtterance(sentence.text)
    utterance.lang = LANG[accent]
    if (voice) utterance.voice = voice
    utterance.rate = rate

    const voiceKey = voice?.voiceURI ?? ''
    const { words, total } = estimateTiming(sentence.text)
    let reportsWords = false
    let startedAt = 0
    let timers: ReturnType<typeof setTimeout>[] = []
    const stopEstimate = () => {
      timers.forEach(clearTimeout)
      timers = []
    }
    utterance.onstart = live(() => {
      startedAt = performance.now()
      const known = pace.get(voiceKey)
      // A voice known not to report words needs no waiting to find out.
      const wait = known === undefined ? ESTIMATE_AFTER_MS : 0
      const times = words.map((w) => (w.at * (known ?? 1)) / rate)
      // Begin at the word being said once the wait is over, not at the ones already said.
      const first = Math.max(0, times.findLastIndex((at) => at <= wait))
      timers = words.slice(first).map((word, n) =>
        setTimeout(live(() => onWord?.(sentence.start + word.start)), Math.max(wait, times[first + n])),
      )
    })
    utterance.onboundary = (e: SpeechSynthesisEvent) => {
      if (id !== session || e.name !== 'word') return
      reportsWords = true
      stopEstimate()
      onWord?.(sentence.start + e.charIndex)
    }
    utterance.onend = live(() => {
      stopEstimate()
      if (reportsWords) pace.delete(voiceKey)
      else if (startedAt && total) {
        const measured = ((performance.now() - startedAt) * rate) / total
        // Ignore wild measurements, such as a voice that ends without speaking.
        pace.set(voiceKey, Math.min(2, Math.max(0.5, measured)))
      }
      if (i === sentences.length - 1) onEnd()
    })
    utterance.onerror = live(() => {
      stopEstimate()
      if (i === sentences.length - 1) onEnd()
    })
    synth.speak(utterance)
  })
}

export function stopSpeaking(): void {
  session++
  if (speechSupported()) window.speechSynthesis.cancel()
}
