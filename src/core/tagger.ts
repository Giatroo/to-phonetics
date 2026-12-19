/**
 * Part-of-speech tags from compromise (MIT), for sentence context.
 * Large (about 130 kB gzipped), so the app loads this module on demand.
 */
import nlp from 'compromise/two'
import type { TaggedTerm } from './context.ts'

interface Term {
  offset: { start: number }
  tags: string[]
}

export function tag(text: string): TaggedTerm[] {
  const sentences = nlp(text).json({ offset: true }) as { terms: Term[] }[]
  return sentences.flatMap((s) => s.terms.map((t) => ({ start: t.offset.start, tags: t.tags })))
}
