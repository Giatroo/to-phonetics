import { expect, test } from 'vitest'
import { shadowingLink } from '../src/shadowing.ts'

const received = (link: string) => decodeURIComponent(new URL(link).hash.slice('#text='.length))

test('carries the text unchanged', () => {
  const text = 'Rock & roll: 100% “fun”?\n\nCafé #1 = a+b 🙂'
  expect(received(shadowingLink(text))).toBe(text)
})

test('keeps the text out of the part sent to the server', () => {
  const url = new URL(shadowingLink('What? Yes & no'))
  expect(url.origin + url.pathname + url.search).toBe('https://giatroo.github.io/shadowing/')
})

test('survives an emoji cut in half', () => {
  expect(received(shadowingLink('Hi 🙂'.slice(0, -1)))).toBe('Hi \uFFFD')
})
