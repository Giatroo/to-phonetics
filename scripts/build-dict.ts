/**
 * Build the pronunciation dictionaries shipped with the app.
 *
 *   npm run build:dict            uses cached sources in data/sources/
 *   npm run build:dict -- --fresh downloads them again
 *
 * Writes public/dict/us.json and public/dict/uk.json: { word: [ipa, ...] },
 * variants in source order, most common first.
 */
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderIpa, type Phoneme } from '../src/core/phonemes.ts'
import { arpabetToPhonemes } from './lib/arpabet.ts'
import { parseUkIpa } from '../src/core/ipa-uk.ts'

const ROOT = join(import.meta.dirname, '..')
const SOURCE_DIR = join(ROOT, 'data', 'sources')
const OUT_DIR = join(ROOT, 'public', 'dict')

const SOURCES = {
  cmudict: 'https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict',
  britfone: 'https://raw.githubusercontent.com/JoseLlarena/Britfone/master/britfone.main.3.0.1.csv',
  ipadictUk: 'https://raw.githubusercontent.com/open-dict-data/ipa-dict/master/data/en_UK.txt',
} as const

type Dict = Map<string, string[]>

async function source(name: keyof typeof SOURCES, fresh: boolean): Promise<string> {
  const path = join(SOURCE_DIR, `${name}.txt`)
  if (!fresh && existsSync(path)) return readFile(path, 'utf8')
  const response = await fetch(SOURCES[name])
  if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`)
  const text = await response.text()
  await mkdir(SOURCE_DIR, { recursive: true })
  await writeFile(path, text)
  return text
}

function add(dict: Dict, word: string, phonemes: Phoneme[]): void {
  const ipa = renderIpa(phonemes)
  const variants = dict.get(word) ?? []
  if (!variants.includes(ipa)) variants.push(ipa)
  dict.set(word, variants)
}

/** Lower-case a headword and drop variant markers like "read(2)". */
const headword = (raw: string): string => raw.replace(/\(\d+\)$/, '').toLowerCase()

/** Multi-word entries and stray symbols are left out: the app looks up single words. */
const isSingleWord = (word: string): boolean => /^[a-z]+(['.-][a-z]+)*'?$|^'[a-z]+$/.test(word)

export function parseCmudict(text: string, errors: string[]): Dict {
  const dict: Dict = new Map()
  for (const line of text.split('\n')) {
    const entry = line.replace(/#.*/, '').trim()
    if (!entry) continue
    const [raw, ...arpabet] = entry.split(/\s+/)
    const word = headword(raw)
    if (!isSingleWord(word)) continue
    try {
      add(dict, word, arpabetToPhonemes(arpabet.join(' ')))
    } catch (error) {
      errors.push(`cmudict: ${(error as Error).message}`)
    }
  }
  return dict
}

export function parseBritfone(text: string, errors: string[]): Dict {
  const dict: Dict = new Map()
  for (const line of text.split('\n')) {
    const comma = line.indexOf(',')
    if (comma < 0) continue
    const word = headword(line.slice(0, comma).trim())
    if (!isSingleWord(word)) continue
    try {
      add(dict, word, parseUkIpa(line.slice(comma + 1), { unstressedAshIsSchwa: false }))
    } catch (error) {
      errors.push(`britfone: ${(error as Error).message}`)
    }
  }
  return dict
}

export function parseIpaDict(text: string, errors: string[]): Dict {
  const dict: Dict = new Map()
  for (const line of text.split('\n')) {
    const [raw, transcriptions] = line.split('\t')
    if (!transcriptions) continue
    const word = headword(raw.trim())
    if (!isSingleWord(word)) continue
    for (const ipa of transcriptions.split(',')) {
      try {
        add(dict, word, parseUkIpa(ipa, { unstressedAshIsSchwa: true }))
      } catch (error) {
        errors.push(`ipa-dict en_UK: ${(error as Error).message}`)
      }
    }
  }
  return dict
}

/** Britfone is hand-checked, so where it has a word its variants win outright. */
export function mergeUk(britfone: Dict, ipaDict: Dict): Dict {
  const merged: Dict = new Map(ipaDict)
  for (const [word, variants] of britfone) merged.set(word, variants)
  return merged
}

function sorted(dict: Dict): Record<string, string[]> {
  return Object.fromEntries([...dict].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
}

async function main(): Promise<void> {
  const fresh = process.argv.includes('--fresh')
  const errors: string[] = []

  const us = parseCmudict(await source('cmudict', fresh), errors)
  const britfone = parseBritfone(await source('britfone', fresh), errors)
  const ipaDict = parseIpaDict(await source('ipadictUk', fresh), errors)
  const uk = mergeUk(britfone, ipaDict)

  await mkdir(OUT_DIR, { recursive: true })
  await writeFile(join(OUT_DIR, 'us.json'), JSON.stringify(sorted(us)))
  await writeFile(join(OUT_DIR, 'uk.json'), JSON.stringify(sorted(uk)))
  // Britfone's word list doubles as a list of common words: respelling for the voice only uses these.
  await writeFile(join(OUT_DIR, 'common.json'), JSON.stringify([...britfone.keys()].filter((w) => /^[a-z]+$/.test(w)).sort()))

  console.log(`us.json: ${us.size} words (CMUdict)`)
  console.log(`uk.json: ${uk.size} words (Britfone ${britfone.size}, ipa-dict en_UK ${ipaDict.size})`)
  if (errors.length) {
    console.log(`${errors.length} entries skipped:`)
    for (const error of errors.slice(0, 20)) console.log(`  ${error}`)
    if (errors.length > 20) console.log(`  ... and ${errors.length - 20} more`)
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
