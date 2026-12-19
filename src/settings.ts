import { useEffect, useState } from 'react'
import type { Accent, PhoneticOptions } from './core/transcribe.ts'
import { DEFAULT_SHORTCUTS, type ShortcutSettings } from './shortcuts.ts'
import { DEFAULT_THEME } from './themes.ts'

export interface Settings {
  accent: Accent
  theme: string
  showEnglish: boolean
  rate: number
  phonetics: PhoneticOptions
  /** Chosen pronunciation per word, per accent */
  choices: Record<Accent, Record<string, number>>
  /** Keyboard shortcuts: on or off, and keys the user changed */
  shortcuts: ShortcutSettings
}

export const DEFAULT_SETTINGS: Settings = {
  accent: 'uk',
  theme: DEFAULT_THEME,
  showEnglish: false,
  rate: 1,
  phonetics: { linkingR: true, intrusiveR: false, weakForms: false, linkingMarks: false, flapping: false },
  choices: { uk: {}, us: {} },
  shortcuts: DEFAULT_SHORTCUTS,
}

const STORAGE_KEY = 'to-phonetics:settings'

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Settings>
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      phonetics: { ...DEFAULT_SETTINGS.phonetics, ...saved.phonetics },
      choices: { ...DEFAULT_SETTINGS.choices, ...saved.choices },
      shortcuts: { ...DEFAULT_SHORTCUTS, ...saved.shortcuts, bindings: { ...saved.shortcuts?.bindings } },
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

/** Settings kept in localStorage, so they survive a reload. */
export function useSettings(): [Settings, (change: Partial<Settings>) => void] {
  const [settings, setSettings] = useState<Settings>(load)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch {
      // Storage can be unavailable (private mode, sandboxed frames); settings then last for this visit only.
    }
  }, [settings])
  return [settings, (change) => setSettings((s) => ({ ...s, ...change }))]
}
