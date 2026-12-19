import { useEffect, useState } from 'react'
import type { Tagger } from './core/context.ts'

let loading: Promise<Tagger> | undefined

function loadTagger(): Promise<Tagger> {
  loading ??= import('./core/tagger.ts').then((m) => m.tag)
  loading.catch(() => (loading = undefined))
  return loading
}

/** The part-of-speech tagger, loaded in the background once enabled; undefined until then. */
export function useTagger(enabled: boolean): Tagger | undefined {
  const [tagger, setTagger] = useState<Tagger>()
  useEffect(() => {
    if (!enabled || tagger) return
    let current = true
    loadTagger().then(
      (t) => current && setTagger(() => t),
      (error: unknown) => console.warn('Could not load the sentence tagger', error),
    )
    return () => {
      current = false
    }
  }, [enabled, tagger])
  return tagger
}
