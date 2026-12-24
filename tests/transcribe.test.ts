import { describe, expect, it } from 'vitest'
import { tokenise } from '../src/core/tokenise.ts'
import { CITATION, transcribe, type Dictionary, type PhoneticOptions, type Result } from '../src/core/transcribe.ts'

const UK: Dictionary = {
  far: ['fɑː'], away: ['əˈweɪ'], law: ['lɔː'], and: ['ænd'], order: ['ˈɔːdə'], the: ['ðə', 'ði'],
  apple: ['ˈæpəl'], read: ['riːd', 'red'], book: ['bʊk'], to: ['tuː'], shop: ['ʃɒp'], go: ['ɡəʊ'],
  idea: ['aɪˈdɪə'], of: ['ɒv'], an: ['æn'], dog: ['dɒɡ'], are: ['ɑː'], you: ['juː'], here: ['hɪə'],
  look: ['lʊk'], at: ['æt'], it: ['ɪt'],
}
const US: Dictionary = { water: ['ˈwɔtɚ'], city: ['ˈsɪti'], attack: ['əˈtæk'], better: ['ˈbɛtɚ'] }

const ipa = (results: Result[]): string => results.map((r) => r.ipa || `[${r.text}]`).join('')
const with_ = (o: Partial<PhoneticOptions>): PhoneticOptions => ({ ...CITATION, ...o })

describe('tokenise', () => {
  it('keeps every character, splitting words from the rest', () => {
    const text = "Don't stop—re-read it.\nOK?"
    const tokens = tokenise(text)
    expect(tokens.map((t) => t.text).join('')).toBe(text)
    expect(tokens.filter((t) => t.kind === 'word').map((t) => t.text)).toEqual(["Don't", 'stop', 're-read', 'it', 'OK'])
  })
})

describe('transcribe', () => {
  it('gives citation forms and keeps punctuation and line breaks', () => {
    expect(ipa(transcribe('Far away.\nThe book!', UK, 'uk'))).toBe('fɑː əˈweɪ.\nðə bʊk!')
  })

  it('flags missing words and keeps their text', () => {
    const [word] = transcribe('quizzified', UK, 'uk')
    expect(word).toMatchObject({ kind: 'word', status: 'missing', ipa: '', variants: [] })
  })

  it('derives plurals of listed words, but not from words that merely end in s', () => {
    expect(transcribe('dogs books', UK, 'uk').filter((r) => r.kind === 'word')).toMatchObject([
      { status: 'derived', ipa: 'dɒɡz' }, { status: 'derived', ipa: 'bʊks' },
    ])
    expect(transcribe('orders atis yous', UK, 'uk').filter((r) => r.kind === 'word').map((r) => r.status))
      .toEqual(['derived', 'missing', 'missing'])
  })

  it('derives possessives', () => {
    const [word] = transcribe("dog's", UK, 'uk')
    expect(word).toMatchObject({ status: 'derived', ipa: 'dɒɡz' })
  })

  it('uses the chosen variant for every occurrence of a word', () => {
    expect(ipa(transcribe('read read', UK, 'uk', CITATION, { read: 1 }))).toBe('red red')
  })

  describe('British r', () => {
    it('links a written r before a vowel', () => {
      expect(ipa(transcribe('far away', UK, 'uk', with_({ linkingR: true })))).toBe('fɑːr əˈweɪ')
      expect(ipa(transcribe('far away', UK, 'uk'))).toBe('fɑː əˈweɪ')
    })

    it('does not link across punctuation or before a consonant', () => {
      expect(ipa(transcribe('far, away', UK, 'uk', with_({ linkingR: true })))).toBe('fɑː, əˈweɪ')
      expect(ipa(transcribe('here look', UK, 'uk', with_({ linkingR: true })))).toBe('hɪə lʊk')
    })

    it('adds an intrusive r only when that option is on', () => {
      expect(ipa(transcribe('law and order', UK, 'uk', with_({ linkingR: true })))).toBe('lɔː ænd ˈɔːdə')
      expect(ipa(transcribe('law and order', UK, 'uk', with_({ intrusiveR: true })))).toBe('lɔːr ænd ˈɔːdə')
      expect(ipa(transcribe('idea of', UK, 'uk', with_({ intrusiveR: true })))).toBe('aɪˈdɪər ɒv')
    })

    it('never adds r in American output', () => {
      expect(ipa(transcribe('far away', UK, 'us', with_({ linkingR: true, intrusiveR: true })))).toBe('fɑː əˈweɪ')
    })
  })

  describe('weak forms', () => {
    it('reduces function words inside a phrase', () => {
      expect(ipa(transcribe('to the shop', UK, 'uk', with_({ weakForms: true })))).toBe('tə ðə ʃɒp')
    })

    it('uses the strong vowel of the and to before a vowel', () => {
      expect(ipa(transcribe('the apple', UK, 'uk', with_({ weakForms: true })))).toBe('ði ˈæpəl')
    })

    it('keeps the strong form at the end of a phrase', () => {
      expect(ipa(transcribe('look at it. look at', UK, 'uk', with_({ weakForms: true })))).toBe('lʊk ət ɪt. lʊk æt')
    })

    it('combines with linking r', () => {
      expect(ipa(transcribe('are you', UK, 'uk', with_({ weakForms: true, linkingR: true })))).toBe('ə juː')
      expect(ipa(transcribe('here are apples', { ...UK, apples: ['ˈæpəlz'] }, 'uk', with_({ weakForms: true, linkingR: true })))).toBe('hɪər ər ˈæpəlz')
    })
  })

  it('draws linking marks between a consonant and a vowel', () => {
    expect(ipa(transcribe('an apple', UK, 'uk', with_({ linkingMarks: true })))).toBe('æn‿ˈæpəl')
    expect(ipa(transcribe('far away', UK, 'uk', with_({ linkingMarks: true, linkingR: true })))).toBe('fɑːr‿əˈweɪ')
  })

  it('flaps American t between vowels before an unstressed vowel', () => {
    expect(ipa(transcribe('water city attack better', US, 'us', with_({ flapping: true })))).toBe('ˈwɔɾɚ ˈsɪɾi əˈtæk ˈbɛɾɚ')
    expect(ipa(transcribe('water', US, 'uk', with_({ flapping: true })))).toBe('ˈwɔtɚ')
  })
})
