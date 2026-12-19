import { describe, expect, it } from 'vitest'
import { homophones, spokenText } from '../src/core/spoken.ts'
import { CITATION, transcribe, type Dictionary } from '../src/core/transcribe.ts'

const UK: Dictionary = {
  your: ['jə', 'jɔː'], yore: ['jɔː'], yaw: ['jɔː'], read: ['riːd', 'red'], red: ['red'], reed: ['riːd'],
  law: ['lɔː'], and: ['ænd'], order: ['ˈɔːdə'], i: ['aɪ'], it: ['ɪt'], book: ['bʊk'], the: ['ðə', 'ði'],
  object: ['ˈɒbdʒɪkt', 'əbˈdʒekt'],
}

const COMMON = new Set(['your', 'yore', 'yaw', 'read', 'red', 'reed', 'law', 'and', 'order', 'i', 'it', 'book', 'the'])
const say = (text: string, choices: Record<string, number> = {}, options = CITATION) =>
  spokenText(transcribe(text, UK, 'uk', options, choices, {}), UK, choices, COMMON)

describe('homophones', () => {
  it('maps a pronunciation to the shortest word said only that way', () => {
    const index = homophones(UK, COMMON)
    expect(index.get('jɔː')).toBe('yaw')
    expect(index.get('red')).toBe('red')
    expect(index.has('jə')).toBe(false)
  })

  it('only uses common words', () => {
    expect(homophones(UK, new Set(['yore'])).get('jɔː')).toBe('yore')
  })
})

describe('spokenText', () => {
  it('leaves text alone when nothing was chosen', () => {
    expect(say('Read your book.').text).toBe('Read your book.')
  })

  it('respells a pronunciation the user picked', () => {
    expect(say('I read your book.', { your: 1, read: 1 }).text).toBe('I red yaw book.')
    expect(say('Read it.', { read: 0 }).text).toBe('Reed it.')
  })

  it('keeps the word when no word is said the picked way', () => {
    expect(say('the object', { object: 1 }).text).toBe('the object')
  })

  it('spells in an intrusive r', () => {
    expect(say('law and order', {}, { ...CITATION, intrusiveR: true }).text).toBe('lawr and order')
  })

  it('maps offsets in the spoken text back to the typed text', () => {
    const { text, toOriginal } = say('law and order', {}, { ...CITATION, intrusiveR: true })
    expect(toOriginal[text.indexOf('and')]).toBe('law and order'.indexOf('and'))
    expect(toOriginal[text.length]).toBe('law and order'.length)
  })
})
