import { useEffect, useState } from 'react'
import type { Accent, Dictionary } from './core/transcribe.ts'

const cache = new Map<Accent, Promise<Dictionary>>()

function fetchDictionary(accent: Accent): Promise<Dictionary> {
  let pending = cache.get(accent)
  if (!pending) {
    pending = fetch(`${import.meta.env.BASE_URL}dict/${accent}.json`).then((response) => {
      if (!response.ok) throw new Error(`Could not load the ${accent} dictionary (HTTP ${response.status})`)
      return response.json() as Promise<Dictionary>
    })
    pending.catch(() => cache.delete(accent))
    cache.set(accent, pending)
  }
  return pending
}

export type DictionaryState =
  | { status: 'loading' }
  | { status: 'ready'; dict: Dictionary }
  | { status: 'error'; message: string }

export function useDictionary(accent: Accent): DictionaryState {
  // Results are stored with the accent they belong to, so switching accent
  // shows "loading" at once without resetting state inside the effect.
  const [loaded, setLoaded] = useState<{ accent: Accent; state: DictionaryState } | null>(null)
  useEffect(() => {
    let current = true
    fetchDictionary(accent).then(
      (dict) => current && setLoaded({ accent, state: { status: 'ready', dict } }),
      (error: Error) => current && setLoaded({ accent, state: { status: 'error', message: error.message } }),
    )
    return () => {
      current = false
    }
  }, [accent])
  return loaded?.accent === accent ? loaded.state : { status: 'loading' }
}

let common: Promise<Set<string>> | null = null

/** Common English words (from Britfone), loaded once; empty until they arrive or if they can't load. */
export function useCommonWords(): ReadonlySet<string> | undefined {
  const [words, setWords] = useState<ReadonlySet<string>>()
  useEffect(() => {
    common ??= fetch(`${import.meta.env.BASE_URL}dict/common.json`)
      .then((r) => (r.ok ? (r.json() as Promise<string[]>) : []))
      .then((list) => new Set(list))
      .catch(() => new Set<string>())
    let current = true
    void common.then((set) => current && setWords(set))
    return () => {
      current = false
    }
  }, [])
  return words
}
