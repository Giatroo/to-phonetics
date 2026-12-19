import type { Phoneme, Stress } from '../../src/core/phonemes.ts'

/**
 * CMUdict ARPAbet to General American IPA (broad, no length marks).
 * AH and ER depend on stress: stressed AH is /ʌ/, unstressed /ə/;
 * stressed ER is /ɝ/, unstressed /ɚ/.
 */
const VOWELS: Record<string, string> = {
  AA: 'ɑ', AE: 'æ', AO: 'ɔ', AW: 'aʊ', AY: 'aɪ', EH: 'ɛ', EY: 'eɪ',
  IH: 'ɪ', IY: 'i', OW: 'oʊ', OY: 'ɔɪ', UH: 'ʊ', UW: 'u',
}

const CONSONANTS: Record<string, string> = {
  B: 'b', CH: 'tʃ', D: 'd', DH: 'ð', F: 'f', G: 'ɡ', HH: 'h', JH: 'dʒ',
  K: 'k', L: 'l', M: 'm', N: 'n', NG: 'ŋ', P: 'p', R: 'r', S: 's',
  SH: 'ʃ', T: 't', TH: 'θ', V: 'v', W: 'w', Y: 'j', Z: 'z', ZH: 'ʒ',
}

export function arpabetToPhonemes(arpabet: string): Phoneme[] {
  return arpabet.trim().split(/\s+/).map((token) => {
    const match = /^([A-Z]+)([012])?$/.exec(token)
    if (!match) throw new Error(`Bad ARPAbet token "${token}" in "${arpabet}"`)
    const [, base, digit] = match
    const stress = (digit ? Number(digit) : 0) as Stress
    if (base === 'AH') return { symbol: stress ? 'ʌ' : 'ə', stress }
    if (base === 'ER') return { symbol: stress ? 'ɝ' : 'ɚ', stress }
    const vowel = VOWELS[base]
    if (vowel) return { symbol: vowel, stress }
    const consonant = CONSONANTS[base]
    if (consonant) return { symbol: consonant, stress: 0 }
    throw new Error(`Unknown ARPAbet symbol "${base}" in "${arpabet}"`)
  })
}
