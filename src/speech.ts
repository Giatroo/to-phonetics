import type { Accent } from './core/transcribe.ts'

const LANG: Record<Accent, string> = { uk: 'en-GB', us: 'en-US' }

export const speechSupported = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window

/** Voice tags vary by platform (en-GB, en_GB, en_gb): compare them loosely. */
const sameLang = (tag: string, lang: string): boolean => tag.replace('_', '-').toLowerCase() === lang.toLowerCase()

function pickVoice(accent: Accent): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices()
  const matching = voices.filter((v) => sameLang(v.lang, LANG[accent]))
  return matching.find((v) => v.localService) ?? matching[0]
}

/**
 * Read text aloud in the accent's voice, one sentence per utterance:
 * Chrome cuts off utterances that run longer than about 14 seconds.
 */
export function speak(text: string, accent: Accent, rate: number, onEnd: () => void): void {
  const synth = window.speechSynthesis
  synth.cancel()
  const sentences = text.match(/[^.!?\n]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) ?? []
  if (sentences.length === 0) return onEnd()
  const voice = pickVoice(accent)
  sentences.forEach((sentence, i) => {
    const utterance = new SpeechSynthesisUtterance(sentence)
    utterance.lang = LANG[accent]
    if (voice) utterance.voice = voice
    utterance.rate = rate
    if (i === sentences.length - 1) {
      utterance.onend = onEnd
      utterance.onerror = onEnd
    }
    synth.speak(utterance)
  })
}

export function stopSpeaking(): void {
  if (speechSupported()) window.speechSynthesis.cancel()
}
