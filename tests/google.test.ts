import { describe, expect, it } from 'vitest'
import { GOOGLE_VOICES, googleIpa, googleRequest, pickGoogleVoice, withoutRefused } from '../src/core/google.ts'
import { sentenceResults } from '../src/core/reading.ts'
import { transcribe, CITATION, type Dictionary } from '../src/core/transcribe.ts'

const DICT: Dictionary = { i: ['aɪ'], read: ['riːd', 'red'], it: ['ɪt'], the: ['ðə'], happy: ['ˈhæpi'], will: ['wɪl'] }
const said = (r: ReturnType<typeof googleRequest>) =>
  Object.fromEntries((r.input.customPronunciations?.pronunciations ?? []).map((p) => [p.phrase, p.pronunciation]))

describe('IPA for Google', () => {
  it('writes British IPA in the symbols Google takes', () => {
    expect(googleIpa('ˈrɪvər', 'uk')).toBe('ˈɹɪvəɹ')
    expect(googleIpa('red', 'uk')).toBe('ɹɛd')
    expect(googleIpa('deɪ ðeə', 'uk')).toBe('deɪ ðeə')
    expect(googleIpa('ˈhæpi', 'uk')).toBe('ˈhæpiː')
    expect(googleIpa('tu miː', 'uk')).toBe('tuː miː')
    expect(googleIpa('ˈləʊə', 'uk')).toBe('ˈləʊ.ə')
  })

  it('leaves American IPA alone, except /iə/', () => {
    expect(googleIpa('ˈwɔɾɚ', 'us')).toBe('ˈwɔɾɚ')
    expect(googleIpa('aɪˈdiə', 'us')).toBe('aɪˈdiːə')
  })
})

describe('Google requests', () => {
  it('gives each word once, whatever its case', () => {
    const request = googleRequest(transcribe('The happy the', DICT, 'uk'), 'uk', GOOGLE_VOICES[1])
    expect(request.input.text).toBe('The happy the')
    expect(said(request)).toEqual({ the: 'ðə', happy: 'ˈhæpiː' })
    expect(request.voice).toEqual({ languageCode: 'en-GB', name: 'en-GB-Chirp3-HD-Algenib' })
  })

  it('numbers a word said in two ways', () => {
    const results = transcribe('I read it, I will read it', DICT, 'uk')
    const reads = results.filter((r) => r.kind === 'word' && r.key === 'read')
    reads[0].ipa = 'red'
    const request = googleRequest(results, 'uk', GOOGLE_VOICES[0])
    expect(request.input.text).toBe('I read2 it, I will read10 it')
    expect(said(request)).toMatchObject({ read2: 'ɹɛd', read10: 'ɹiːd', it: 'ɪt' })
  })

  it('leaves words without IPA to Google', () => {
    const request = googleRequest(transcribe('zzyzx', DICT, 'uk'), 'uk', GOOGLE_VOICES[0])
    expect(request.input).toEqual({ text: 'zzyzx' })
  })

  it('drops the pronunciations Google refuses, or all when it names none', () => {
    const request = googleRequest(transcribe('the happy', DICT, 'uk'), 'uk', GOOGLE_VOICES[0])
    const message = 'The following custom pronunciation phrases are invalid: happy. Please ensure the phrases are well-structured'
    expect(said(withoutRefused(request, message))).toEqual({ the: 'ðə' })
    expect(withoutRefused(request, 'custom pronunciation trouble').input).toEqual({ text: 'the happy' })
  })
})

it('uses Google by default, and the voice chosen', () => {
  expect(pickGoogleVoice('')?.name).toBe('Erinome')
  expect(pickGoogleVoice('google:Algenib')?.name).toBe('Algenib')
  expect(pickGoogleVoice('Google UK English Female')).toBeUndefined()
})

it('splits results into sentences without losing text', () => {
  const text = 'I read it.  “Happy?” The\n\n it!'
  const sentences = sentenceResults(text, transcribe(text, DICT, 'uk', CITATION))
  for (const s of sentences) {
    expect(s.results.map((r) => r.text).join('')).toBe(s.text)
    expect(text.slice(s.start, s.start + s.text.length)).toBe(s.text)
  }
  expect(sentences.map((s) => s.text)).toEqual(['I read it.', '“Happy?', '” The', 'it!'])
})
