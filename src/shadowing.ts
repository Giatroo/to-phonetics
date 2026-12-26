/** Shadowing, the companion site for practising British pronunciation by repeating after a voice. */
const SHADOWING_URL = 'https://giatroo.github.io/shadowing/'

/**
 * A link that opens `text` in Shadowing. The text goes after the #, so it is
 * never sent to a server. Half an emoji (the length limit can cut one in two)
 * can't be encoded, so it is replaced.
 */
export const shadowingLink = (text: string): string =>
  `${SHADOWING_URL}#text=${encodeURIComponent(text.replace(/\p{Surrogate}/gu, '\uFFFD'))}`
