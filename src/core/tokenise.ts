/**
 * Split English text into words and the text between them, keeping every
 * character so the output can be rebuilt exactly (punctuation, line breaks).
 */
export type Token =
  | { kind: 'word'; text: string }
  | { kind: 'gap'; text: string } // spaces, punctuation, line breaks, digits

// A word is letters, optionally joined by apostrophes or hyphens: don't, re-read, rock'n'roll.
const WORD = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’-][A-Za-zÀ-ÖØ-öø-ÿ]+)*['’]?/g

export function tokenise(text: string): Token[] {
  const tokens: Token[] = []
  let last = 0
  for (const match of text.matchAll(WORD)) {
    const start = match.index
    if (start > last) tokens.push({ kind: 'gap', text: text.slice(last, start) })
    tokens.push({ kind: 'word', text: match[0] })
    last = start + match[0].length
  }
  if (last < text.length) tokens.push({ kind: 'gap', text: text.slice(last) })
  return tokens
}
