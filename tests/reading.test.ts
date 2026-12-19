import { describe, expect, it } from 'vitest'
import { tokenise } from '../src/core/tokenise.ts'
import { highlightFor, pickVoice, resultStarts, splitSentences, voiceRank, voicesFor, type VoiceInfo } from '../src/core/reading.ts'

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
    const wordAt = (offset: number) => results[highlightFor(results, { sentence: { start: 0, end: 10 }, word: offset }).word]?.text
    expect(wordAt(0)).toBe('I')
    expect(wordAt(2)).toBe('read')
    expect(wordAt(4)).toBe('read')
    expect(wordAt(6)).toBe('it')
    expect(wordAt(11)).toBe('Then')
    // An offset on a space or punctuation moves to the next word.
    expect(wordAt(9)).toBe('Then')
    expect(wordAt(99)).toBeUndefined()
  })

  it('falls back to the whole sentence when the voice reports no words', () => {
    const h = highlightFor(results, { sentence: { start: 11, end: 24 }, word: null })
    expect(h.word).toBe(-1)
    expect([...h.sentence].map((i) => results[i].text)).toEqual(['Then', 'we', 'left'])
  })

  it('highlights nothing when not reading', () => {
    expect(highlightFor(results, null)).toEqual({ word: -1, sentence: new Set() })
  })
})
