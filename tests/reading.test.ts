import { describe, expect, it } from 'vitest'
import { tokenise } from '../src/core/tokenise.ts'
import { estimateTiming, pickVoice, resultStarts, splitSentences, spokenWord, voiceRank, voicesFor, type VoiceInfo } from '../src/core/reading.ts'

const voice = (name: string, lang: string, localService = true): VoiceInfo => ({ name, lang, localService, voiceURI: name })

const VOICES = [
  voice('Microsoft Hazel - English (United Kingdom)', 'en-GB'),
  voice('Microsoft George Desktop - English (United Kingdom)', 'en-GB'),
  voice('eSpeak English (RP)', 'en_GB'),
  voice('Daniel', 'en-GB'),
  voice('Some Remote Voice', 'en-GB', false),
  voice('Google UK English Female', 'en-GB', false),
  voice('Microsoft Sonia Online (Natural) - English (United Kingdom)', 'en-GB', false),
  voice('Microsoft Zira - English (United States)', 'en-US'),
  voice('Google US English', 'en-US', false),
  voice('Microsoft Aria Online (Natural) - English (United States)', 'en-US', false),
  voice('Samantha', 'en_US'),
]

describe('voice ranking', () => {
  it('prefers neural, then Google, then remote, then local, then robotic voices', () => {
    expect(voicesFor(VOICES, 'uk').map((v) => v.name)).toEqual([
      'Microsoft Sonia Online (Natural) - English (United Kingdom)',
      'Google UK English Female',
      'Some Remote Voice',
      'Daniel',
      'Microsoft Hazel - English (United Kingdom)',
      'Microsoft George Desktop - English (United Kingdom)',
      'eSpeak English (RP)',
    ])
    expect(voicesFor(VOICES, 'us').map((v) => v.name)).toEqual([
      'Microsoft Aria Online (Natural) - English (United States)',
      'Google US English',
      'Samantha',
      'Microsoft Zira - English (United States)',
    ])
  })

  it('does not treat a neural voice as robotic because of its name', () => {
    expect(voiceRank(voice('Microsoft George Online (Natural) - English', 'en-GB', false))).toBe(0)
  })

  it('accepts underscore and lower-case language tags', () => {
    expect(voicesFor([voice('A', 'en_gb'), voice('B', 'EN-GB'), voice('C', 'en-AU')], 'uk').map((v) => v.name)).toEqual(['A', 'B'])
  })

  it('uses the chosen voice when available, else the best one', () => {
    expect(pickVoice(VOICES, 'uk')?.name).toMatch(/Sonia/)
    expect(pickVoice(VOICES, 'uk', 'Daniel')?.name).toBe('Daniel')
    expect(pickVoice(VOICES, 'uk', 'Google US English')?.name).toMatch(/Sonia/)
    expect(pickVoice([], 'uk')).toBeUndefined()
  })
})

describe('sentences', () => {
  it('splits text into sentences with their offsets', () => {
    const text = 'Hello there.  How are you?\nFine'
    const sentences = splitSentences(text)
    expect(sentences).toEqual([
      { text: 'Hello there.', start: 0 },
      { text: 'How are you?', start: 14 },
      { text: 'Fine', start: 27 },
    ])
    for (const s of sentences) expect(text.slice(s.start, s.start + s.text.length)).toBe(s.text)
  })
})

describe('highlight', () => {
  const text = 'I read it. Then we left.'
  const results = tokenise(text)

  it('gives tokens their offsets in the text', () => {
    expect(results.map((t) => t.start)).toEqual(resultStarts(results))
    for (const t of results) expect(text.slice(t.start, t.start + t.text.length)).toBe(t.text)
  })

  it('maps a spoken offset to the word containing it', () => {
    const wordAt = (offset: number) => results[spokenWord(results, offset)]?.text
    expect(wordAt(0)).toBe('I')
    expect(wordAt(2)).toBe('read')
    expect(wordAt(4)).toBe('read')
    expect(wordAt(6)).toBe('it')
    expect(wordAt(11)).toBe('Then')
    // An offset on a space or punctuation moves to the next word.
    expect(wordAt(9)).toBe('Then')
    expect(wordAt(99)).toBeUndefined()
  })

  it('highlights nothing when not reading', () => {
    expect(spokenWord(results, null)).toBe(-1)
  })
})

describe('estimated word timing', () => {
  const at = (sentence: string) => estimateTiming(sentence).words.map((w) => w.at)

  it('gives every word its offset, skipping punctuation on its own', () => {
    const sentence = 'Well, “yes” – it’s 7.'
    expect(estimateTiming(sentence).words.map((w) => sentence.slice(w.start, w.start + 2))).toEqual(['We', 'ye', 'it', '7.'])
  })

  it('moves forward, with longer words taking longer', () => {
    const [a, b, c] = at('I extraordinarily agree')
    expect(a).toBe(0)
    expect(c - b).toBeGreaterThan(b - a)
  })

  it('pauses at commas', () => {
    expect(at('Yes, we')[1]).toBeGreaterThan(at('Yes we')[1])
  })

  it('is near a normal speaking speed', () => {
    const sentence = 'The quick brown fox jumps over the lazy dog and then it runs back home again'
    const wordsPerMinute = 16 / (estimateTiming(sentence).total / 60_000)
    expect(wordsPerMinute).toBeGreaterThan(140)
    expect(wordsPerMinute).toBeLessThan(200)
  })
})
