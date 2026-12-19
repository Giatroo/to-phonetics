import { describe, expect, it } from 'vitest'
import { normaliseGuess } from '../src/fallback/espeak.ts'

// Raw lines as eSpeak NG prints them with --ipa=3 (zero-width joiners inside diphthongs).
describe('normaliseGuess', () => {
  it('turns British eSpeak output into traditional notation', () => {
    expect(normaliseGuess('kwˈɪzɪfˌa\u200dɪd', 'uk')).toBe('ˈkwɪzɪfaɪd')
    expect(normaliseGuess('d\u200dʒˈa\u200dɪətɹˌə\u200dʊ', 'uk')).toBe('ˈdʒaɪətrəʊ')
  })

  it('turns American eSpeak output into CMUdict-style notation', () => {
    expect(normaliseGuess('kwˈɪzᵻfˌa\u200dɪd', 'us')).toBe('ˈkwɪzɪfaɪd')
    expect(normaliseGuess('wˈɔːɾɚ', 'us')).toBe('ˈwɔtɚ')
    expect(normaliseGuess('ˈɔː\u200dɹdɚ', 'us')).toBe('ˈɔrdɚ')
  })

  it('falls back to the raw text for symbols it does not map', () => {
    expect(normaliseGuess('bˈɑːx', 'uk')).toBe('bˈɑːx')
  })
})
