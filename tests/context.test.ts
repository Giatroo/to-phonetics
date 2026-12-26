/**
 * Sentence context for heteronyms, against the built dictionaries and the
 * compromise tagger. Skipped when public/dict/ has not been built.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { tag } from '../src/core/tagger.ts'
import { transcribe, type Accent, type Dictionary, type WordResult } from '../src/core/transcribe.ts'

const DIR = join(import.meta.dirname, '..', 'public', 'dict')
const built = existsSync(join(DIR, 'uk.json')) && existsSync(join(DIR, 'us.json'))
const load = (accent: Accent): Dictionary => (built ? JSON.parse(readFileSync(join(DIR, `${accent}.json`), 'utf8')) : {})
const DICTS: Record<Accent, Dictionary> = { uk: load('uk'), us: load('us') }

/** The nth (from 0) occurrence of a word in the transcription of a sentence. */
function wordIn(text: string, accent: Accent, word: string, nth = 0, withTagger = true): WordResult {
  const results = transcribe(text, DICTS[accent], accent, undefined, {}, {}, withTagger ? { tagger: tag } : {})
  const found = results.filter((r): r is WordResult => r.kind === 'word' && r.key === word.toLowerCase())[nth]
  if (!found) throw new Error(`“${word}” not in “${text}”`)
  return found
}

// [sentence, word, British, American]; the nth occurrence when the word is given as word#n.
const CASES: [string, string, string, string][] = [
  // read
  ['I read the book yesterday', 'read', 'red', 'rɛd'],
  ['I read it last week', 'read', 'red', 'rɛd'],
  ['I will read it', 'read', 'riːd', 'rid'],
  ['I want to read it', 'read', 'riːd', 'rid'],
  ['I have read it', 'read', 'red', 'rɛd'],
  ["I've never read it", 'read', 'red', 'rɛd'],
  ['It was read aloud', 'read', 'red', 'rɛd'],
  ['Have you read it?', 'read', 'red', 'rɛd'],
  ['Did you read it?', 'read', 'riːd', 'rid'],
  ["Don't read it", 'read', 'riːd', 'rid'],
  ['He read it', 'read', 'red', 'rɛd'],
  ['My sister read it', 'read', 'red', 'rɛd'],
  ['They read books every day', 'read', 'riːd', 'rid'],
  ['I read it and loved it', 'read', 'red', 'rɛd'],
  ['Read the book.', 'read', 'riːd', 'rid'],
  ['It was a good read', 'read', 'riːd', 'rid'],
  ['She is well read', 'read', 'red', 'rɛd'],
  ['She reads', 'reads', 'riːdz', 'ridz'],
  // stress: noun first, verb later
  ['the object on the table', 'object', 'ˈɒbdʒekt', 'ˈɑbdʒɛkt'],
  ['I object to that', 'object', 'əbˈdʒekt', 'əbˈdʒɛkt'],
  ['the record', 'record', 'ˈrekɔːd', 'ˈrɛkɚd'],
  ['to record', 'record', 'rɪˈkɔːd', 'rəˈkɔrd'],
  ['I listen to records', 'records', 'ˈrekɔːdz', 'ˈrɛkɚdz'],
  ['She records songs', 'records', 'rɪˈkɔːdz', 'rəˈkɔrdz'],
  ['a present', 'present', 'ˈprezənt', 'ˈprɛzənt'],
  ['present the results', 'present', 'prɪˈzent', 'priˈzɛnt'],
  ['They produce fresh produce', 'produce', 'prəˈdjuːs', 'prəˈdus'],
  ['They produce fresh produce', 'produce#1', 'ˈprɒdjuːs', 'ˈproʊdus'],
  ['the suspect fled', 'suspect', 'ˈsʌspekt', 'ˈsʌspɛkt'],
  ['I suspect him', 'suspect', 'səˈspekt', 'səˈspɛkt'],
  ["Don't desert me in the desert", 'desert', 'dɪˈzɜːt', 'dɪˈzɝt'],
  ["Don't desert me in the desert", 'desert#1', 'ˈdezət', 'ˈdɛzɚt'],
  ["I'm content with the content", 'content', 'kənˈtent', 'kənˈtɛnt'],
  ["I'm content with the content", 'content#1', 'ˈkɒntent', 'ˈkɑntɛnt'],
  ['the perfect day', 'perfect', 'ˈpɜːfɪkt', 'ˈpɝfɪkt'],
  ['perfect your skills', 'perfect', 'pəˈfekt', 'pɚˈfɛkt'],
  ['It is subject to change', 'subject', 'ˈsʌbdʒɪkt', 'ˈsʌbdʒɪkt'],
  ['invalid input', 'invalid', 'ɪnˈvælɪd', 'ˌɪnˈvæləd'],
  // vowels
  ['a live concert', 'live', 'laɪv', 'laɪv'],
  ['they live here', 'live', 'lɪv', 'lɪv'],
  ['we go live tonight', 'live', 'laɪv', 'laɪv'],
  ['She lives here', 'lives', 'lɪvz', 'lɪvz'],
  ['It changed their lives', 'lives', 'laɪvz', 'laɪvz'],
  ['close the door', 'close', 'kləʊz', 'kloʊz'],
  ['close to home', 'close', 'kləʊs', 'kloʊs'],
  ['It was a close call', 'close', 'kləʊs', 'kloʊs'],
  ['They close at five', 'close', 'kləʊz', 'kloʊz'],
  ['a minute', 'minute', 'ˈmɪnɪt', 'ˈmɪnət'],
  ['minute details', 'minute', 'maɪˈnjuːt', 'maɪˈnut'],
  ['the minute I arrived', 'minute', 'ˈmɪnɪt', 'ˈmɪnət'],
  ['tear in my eye', 'tear', 'tɪə', 'tɪr'],
  ['tear the paper', 'tear', 'teə', 'tɛr'],
  ['wear and tear', 'tear', 'teə', 'tɛr'],
  ['tears of joy', 'tears', 'tɪəz', 'tɪrz'],
  ['We use it', 'use', 'juːz', 'juz'],
  ['the use of it', 'use', 'juːs', 'jus'],
  ['excuse me', 'excuse', 'ɪkˈskjuːz', 'ɪkˈskjuz'],
  ['a poor excuse', 'excuse', 'ɪkˈskjuːs', 'ɪkˈskjus'],
  ['the wind blew', 'wind', 'wɪnd', 'wɪnd'],
  ['wind the clock', 'wind', 'waɪnd', 'waɪnd'],
  ['he wound the clock', 'wound', 'waʊnd', 'waʊnd'],
  ['a deep wound', 'wound', 'wuːnd', 'wund'],
  ['the lead singer', 'lead', 'liːd', 'lid'],
  ['a lead pipe', 'lead', 'led', 'lɛd'],
  ['they lead us', 'lead', 'liːd', 'lid'],
  ['take a bow', 'bow', 'baʊ', 'baʊ'],
  ['a bow and arrow', 'bow', 'bəʊ', 'boʊ'],
  ['separate the eggs', 'separate', 'ˈsepəreɪt', 'ˈsɛpɚeɪt'],
  ['separate rooms', 'separate', 'ˈseprɪt', 'ˈsɛpɚɪt'],
  ['an estimate', 'estimate', 'ˈestɪmɪt', 'ˈɛstəmət'],
  ['estimate the cost', 'estimate', 'ˈestɪmeɪt', 'ˈɛstəmeɪt'],
  ['Polish the shoes', 'polish', 'ˈpɒlɪʃ', 'ˈpɑlɪʃ'],
  ['I like Polish food', 'polish', 'ˈpəʊlɪʃ', 'ˈpoʊlɪʃ'],
]

describe.skipIf(!built)('sentence context', () => {
  describe.each(['uk', 'us'] as const)('%s', (accent) => {
    it.each(CASES)('%s: %s', (text, spec, uk, us) => {
      const [word, nth] = spec.split('#')
      const result = wordIn(text, accent, word, Number(nth ?? 0))
      expect(result.ipa).toBe(accent === 'uk' ? uk : us)
      expect(result.variants).toEqual([result.ipa])
    })
  })

  it('British-only rows: a row of seats, we had a row', () => {
    expect(wordIn('a row of seats', 'uk', 'row').ipa).toBe('rəʊ')
    expect(wordIn('we had a row', 'uk', 'row').ipa).toBe('raʊ')
  })

  it('keeps the variants when the sentence does not decide', () => {
    for (const accent of ['uk', 'us'] as const) {
      const read = wordIn('I read the book about the weather in Bath.', accent, 'read')
      expect(read.variants.length).toBe(2)
      expect(read.fromContext).toBeUndefined()
      expect(wordIn('Either way', accent, 'either').variants.length).toBe(2)
    }
  })

  it('keeps a pronunciation the user chose', () => {
    const [word] = transcribe('read it yesterday', DICTS.uk, 'uk', undefined, { read: 0 }, {}, { tagger: tag })
    expect(word).toMatchObject({ ipa: 'riːd', variants: ['riːd', 'red'] })
  })

  it('is off without context options', () => {
    const word = transcribe('I have read it', DICTS.uk, 'uk').find((r) => r.kind === 'word' && r.key === 'read')
    expect(word).toMatchObject({ variants: ['riːd', 'red'] })
  })

  it('decides from function words alone while the tagger loads', () => {
    expect(wordIn('I have read it', 'uk', 'read', 0, false).ipa).toBe('red')
    expect(wordIn('I will read it', 'uk', 'read', 0, false).ipa).toBe('riːd')
    expect(wordIn('the object', 'uk', 'object', 0, false).ipa).toBe('ˈɒbdʒekt')
    expect(wordIn('I object', 'uk', 'object', 0, false).ipa).toBe('əbˈdʒekt')
  })

  it('goes by the clause when the sentence has two tenses', () => {
    const reads = (text: string, accent: Accent) => [0, 1].map((n) => wordIn(text, accent, 'read', n).ipa)
    const pastFirst = 'I read it yesterday, and I will read it again tomorrow.'
    expect(reads(pastFirst, 'uk')).toEqual(['red', 'riːd'])
    expect(reads(pastFirst, 'us')).toEqual(['rɛd', 'rid'])
    const presentFirst = 'I read the news every day, but yesterday I read a book.'
    expect(reads(presentFirst, 'uk')).toEqual(['riːd', 'red'])
    expect(reads(presentFirst, 'us')).toEqual(['rid', 'rɛd'])
  })

  it('reads each sentence separately', () => {
    const results = transcribe('I read it yesterday. I will read it.', DICTS.us, 'us', undefined, {}, {}, { tagger: tag })
    const reads = results.filter((r): r is WordResult => r.kind === 'word' && r.key === 'read')
    expect(reads.map((r) => r.ipa)).toEqual(['rɛd', 'rid'])
  })
})
