/** Reading aloud with Google's voices, called straight from the browser with the user's own key. */
import { GOOGLE_VOICES, googleRequest, withoutRefused, type GoogleRequest, type GoogleVoice } from './core/google.ts'
import { estimateTiming, sentenceResults } from './core/reading.ts'
import type { Accent, Result } from './core/transcribe.ts'

const URL = 'https://texttospeech.googleapis.com/v1/text:synthesize'

/** Why Google gave no audio, in words for the user. */
export class GoogleError extends Error {}

async function post(request: GoogleRequest, key: string): Promise<{ audio?: string; status: number; message: string }> {
  let response: Response
  try {
    response = await fetch(URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key },
      body: JSON.stringify(request),
    })
  } catch {
    throw new GoogleError('Google’s voices can’t be reached. Check your connection.')
  }
  const body = (await response.json().catch(() => ({}))) as { audioContent?: string; error?: { message?: string } }
  return { audio: response.ok ? body.audioContent : undefined, status: response.status, message: body.error?.message ?? '' }
}

async function synthesise(request: GoogleRequest, key: string): Promise<string> {
  let result = await post(request, key)
  // A pronunciation Google can't take must not silence the sentence: let it read those words its own way.
  if (result.status === 400 && /custom pronunciation/i.test(result.message)) result = await post(withoutRefused(request, result.message), key)
  if (result.audio) return `data:audio/mpeg;base64,${result.audio}`
  if (/api key/i.test(result.message) || result.status === 401 || result.status === 403) throw new GoogleError('Google refused the key. Check that it’s right and allows this website.')
  if (result.status === 429) throw new GoogleError('Google’s limit is reached for now. Try again later.')
  throw new GoogleError('Google’s voice did not answer. Try again.')
}

// Audio already paid for, so replaying a sentence or changing the speed costs nothing.
const CACHE_SIZE = 100
const cache = new Map<string, Promise<string>>()

function audioFor(request: GoogleRequest, key: string): Promise<string> {
  const id = JSON.stringify(request)
  const known = cache.get(id)
  if (known) return known
  const audio = synthesise(request, key)
  cache.set(id, audio)
  audio.catch(() => cache.delete(id))
  if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value!)
  return audio
}

/** Ask Google for one word, to find out whether the key works. Throws a GoogleError if not. */
export async function testGoogleKey(key: string): Promise<void> {
  await synthesise(googleRequest([{ kind: 'word', text: 'Hello', ipa: '' }], 'uk', GOOGLE_VOICES[0]), key)
}

// A tenth of a second of silence.
const SILENCE = `data:audio/wav;base64,${btoa('RIFF\x44\x03\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0\x40\x1f\0\0\x40\x1f\0\0\x01\0\x08\0data\x20\x03\0\0' + '\x80'.repeat(800))}`

let player: HTMLAudioElement | undefined
// Bumped by every speak and stop, so what an earlier reading was still waiting for is ignored.
let session = 0

export interface GoogleSpeakOptions {
  key: string
  voice: GoogleVoice
  accent: Accent
  rate: number
  onEnd: () => void
  onWord: (offset: number) => void
  /** The reading stopped because of an error; started tells whether anything was read. */
  onError: (message: string, started: boolean) => void
}

/** Read the transcription aloud, one sentence per request, saying the IPA it shows. */
export function speakGoogle(text: string, results: readonly Result[], options: GoogleSpeakOptions): void {
  const { key, voice, accent, rate, onEnd, onWord, onError } = options
  const id = ++session
  const audio = (player ??= new Audio())
  // Phones only let a page start audio during a tap, and Google answers after it:
  // starting silence now lets the same player go on to the real audio.
  audio.src = SILENCE
  audio.play().catch(() => {})

  const sentences = sentenceResults(text, results).filter((s) => /[\p{L}\p{N}]/u.test(s.text))
  const load = (i: number) => audioFor(googleRequest(sentences[i].results, accent, voice), key)
  const read = async () => {
    for (const [i, sentence] of sentences.entries()) {
      try {
        const loading = load(i)
        // Have the next sentence ready, so there is no wait between them.
        if (i + 1 < sentences.length) loading.then(() => (id === session ? load(i + 1) : '')).catch(() => {})
        const src = await loading
        if (id !== session) return
        await playSentence(audio, src, sentence, rate, () => id === session, onWord)
      } catch (error) {
        if (id === session) onError(error instanceof GoogleError ? error.message : 'The audio could not be played. Try again.', i > 0)
        return
      }
      if (id !== session) return
    }
    onEnd()
  }
  void read()
}

/** Play one sentence, reporting each word at its estimated time: Chirp voices don't say when words come. */
function playSentence(
  audio: HTMLAudioElement,
  src: string,
  sentence: { start: number; text: string },
  rate: number,
  live: () => boolean,
  onWord: (offset: number) => void,
): Promise<void> {
  const { words, total } = estimateTiming(sentence.text)
  return new Promise((resolve, reject) => {
    let frame = 0
    let last = -1
    const follow = () => {
      if (!live()) return
      // The audio's own length sets the pace, and its clock keeps the highlight in step at any speed.
      if (audio.duration > 0) {
        const at = (audio.currentTime / audio.duration) * total
        const now = words.findLastIndex((w) => w.at <= at)
        if (now > last) onWord(sentence.start + words[(last = now)].start)
      }
      frame = requestAnimationFrame(follow)
    }
    const finish = (then: () => void) => () => {
      cancelAnimationFrame(frame)
      then()
    }
    audio.onended = finish(resolve)
    audio.onerror = finish(() => reject(new Error('audio error')))
    audio.src = src
    audio.defaultPlaybackRate = audio.playbackRate = rate
    audio.play().then(follow, (error: unknown) => live() && finish(() => reject(error as Error))())
  })
}

export function stopGoogle(): void {
  session++
  player?.pause()
}
