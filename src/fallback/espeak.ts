/**
 * Best-guess pronunciations for words missing from the dictionary, from
 * eSpeak NG compiled to WebAssembly (GPL-3.0). The engine (about 18 MB) is
 * downloaded only the first time a missing word appears.
 */
import type { Accent } from '../core/transcribe.ts'
import { parseUkIpa } from '../core/ipa-uk.ts'
import { parseUsIpa } from '../core/ipa-us.ts'
import { renderIpa } from '../core/phonemes.ts'

const VOICE: Record<Accent, string> = { uk: 'en-gb', us: 'en-us' }

/** Turn eSpeak's IPA into our notation; keep the raw text if it uses a symbol we don't map. */
export function normaliseGuess(raw: string, accent: Accent): string {
  try {
    return renderIpa(accent === 'uk' ? parseUkIpa(raw, { unstressedAshIsSchwa: true }) : parseUsIpa(raw))
  } catch {
    return raw.replace(/\u200d|\u0361/g, '')
  }
}

async function run(input: string, accent: Accent): Promise<string[]> {
  const { default: ESpeakNg } = await import('espeak-ng')
  const espeak = await ESpeakNg({
    arguments: ['--phonout', 'out', '--sep=', '-q', '-b=1', '--ipa=3', '-v', VOICE[accent], input],
  })
  return espeak.FS.readFile('out', { encoding: 'utf8' }).split('\n').map((l) => l.trim()).filter(Boolean)
}

/**
 * Guess every word in one run of the engine, one word per sentence so each
 * comes back on its own line. If the lines don't match up, guess one by one.
 */
export async function guessPronunciations(words: readonly string[], accent: Accent): Promise<Record<string, string>> {
  const clean = words.map((w) => w.replace(/[^A-Za-z'’-]/g, ''))
  if (clean.length === 0) return {}
  let lines = await run(clean.join('. '), accent)
  if (lines.length !== clean.length) {
    lines = await Promise.all(clean.map(async (w) => (await run(w, accent)).join(' ')))
  }
  const guesses: Record<string, string> = {}
  words.forEach((word, i) => {
    if (lines[i]) guesses[word] = normaliseGuess(lines[i], accent)
  })
  return guesses
}
