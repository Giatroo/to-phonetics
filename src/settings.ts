import { useEffect, useState } from 'react'
import type { Accent, PhoneticOptions } from './core/transcribe.ts'
import { DEFAULT_FONTS, normaliseFonts, type FontSettings } from './fonts.ts'
import { DEFAULT_SHORTCUTS, type ShortcutSettings } from './shortcuts.ts'
import { DEFAULT_THEME } from './themes.ts'

export interface Settings {
  accent: Accent
  theme: string
  /** Fonts of the interface and the two text boxes, and how the text is set */
  fonts: FontSettings
  showEnglish: boolean
  rate: number
  /** Read-aloud voice per accent, by voiceURI; empty picks the most natural one available. */
  voice: Record<Accent, string>
  phonetics: PhoneticOptions
  /** Let the sentence pick the pronunciation of words like read, object, live. */
  sentenceContext: boolean
  /** Chosen pronunciation per word, per accent */
  choices: Record<Accent, Record<string, number>>
  /** Keyboard shortcuts: on or off, and keys the user changed */
  shortcuts: ShortcutSettings
  /** Settings sections the user folded away, by id */
  folded: string[]
}

export const DEFAULT_SETTINGS: Settings = {
  accent: 'uk',
  theme: DEFAULT_THEME,
  fonts: DEFAULT_FONTS,
  showEnglish: false,
  rate: 1,
  voice: { uk: '', us: '' },
  phonetics: { linkingR: true, intrusiveR: false, weakForms: false, linkingMarks: false, flapping: false },
  sentenceContext: true,
  choices: { uk: {}, us: {} },
  shortcuts: DEFAULT_SHORTCUTS,
  folded: [],
}

const STORAGE_KEY = 'to-phonetics:settings'

function load(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Settings>
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      fonts: normaliseFonts(saved.fonts),
      phonetics: { ...DEFAULT_SETTINGS.phonetics, ...saved.phonetics },
      choices: { ...DEFAULT_SETTINGS.choices, ...saved.choices },
      voice: { ...DEFAULT_SETTINGS.voice, ...saved.voice },
      shortcuts: { ...DEFAULT_SHORTCUTS, ...saved.shortcuts, bindings: { ...saved.shortcuts?.bindings } },
      folded: Array.isArray(saved.folded) ? saved.folded.filter((id) => typeof id === 'string') : [],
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
