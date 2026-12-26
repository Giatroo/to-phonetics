/** The user's own Google API key. Kept apart from the settings, in this browser only: the site is public and has no server to hide a key in. */
import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'to-phonetics:google-key'

const read = (): string => {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

let current = typeof window === 'undefined' ? '' : read()
const listeners = new Set<() => void>()

export function setGoogleKey(key: string): void {
  current = key
  try {
    if (key) localStorage.setItem(STORAGE_KEY, key)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage can be unavailable; the key then lasts for this visit only.
  }
  listeners.forEach((l) => l())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useGoogleKey = (): string => useSyncExternalStore(subscribe, () => current)
