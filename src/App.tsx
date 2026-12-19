import { useEffect, useMemo, useRef, useState } from 'react'
import { Output } from './components/Output.tsx'
import { SettingsDrawer } from './components/SettingsDrawer.tsx'
import { ShortcutHelp } from './components/ShortcutHelp.tsx'
import { CopyIcon, CloseIcon, PlayIcon, SettingsIcon, StopIcon } from './components/icons.tsx'
import { transcribe, type Accent, type Result } from './core/transcribe.ts'
import { useDictionary } from './dictionary.ts'
import { guessPronunciations } from './fallback/espeak.ts'
import { useSettings } from './settings.ts'
import { nextRate, withKey } from './shortcuts.ts'
import { speak, speechSupported, stopSpeaking } from './speech.ts'
import { applyTheme } from './themes.ts'
import { useShortcuts } from './useShortcuts.ts'

const MAX_CHARS = 5000
const SAMPLE = 'I read the book about the weather in Bath. Either way, my tomato salad was quizzified.'

const ACCENTS: { id: Accent; label: string }[] = [
  { id: 'uk', label: 'British' },
  { id: 'us', label: 'American' },
]

/** Plain IPA for the clipboard; missing words keep their spelling. */
const toPlainIpa = (results: Result[]): string =>
  results.map((r) => (r.kind === 'gap' ? r.ipa : r.ipa || r.text)).join('')

export default function App() {
  const [settings, update] = useSettings()
  const [text, setText] = useState(SAMPLE)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [copied, setCopied] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const dictionary = useDictionary(settings.accent)
  const [guesses, setGuesses] = useState<Record<Accent, Record<string, string>>>({ uk: {}, us: {} })
  const accentGuesses = guesses[settings.accent]

  useEffect(() => applyTheme(settings.theme), [settings.theme])
  useEffect(() => stopSpeaking, [])

  const results = useMemo(
    () =>
      dictionary.status === 'ready'
        ? transcribe(text, dictionary.dict, settings.accent, settings.phonetics, settings.choices[settings.accent], accentGuesses)
        : [],
    [text, dictionary, settings.accent, settings.phonetics, settings.choices, accentGuesses],
  )

  // Ask eSpeak NG for words the dictionary lacks, once typing pauses.
  const missingKey = results
    .filter((r) => r.kind === 'word' && r.status === 'missing')
    .map((r) => (r.kind === 'word' ? r.key : ''))
    .join(' ')
  useEffect(() => {
    if (!missingKey) return
    const accent = settings.accent
    const timer = setTimeout(() => {
      guessPronunciations([...new Set(missingKey.split(' '))], accent).then(
        (found) => setGuesses((g) => ({ ...g, [accent]: { ...g[accent], ...found } })),
        (error: unknown) => console.warn('Could not guess pronunciations', error),
      )
    }, 400)
    return () => clearTimeout(timer)
  }, [missingKey, settings.accent])

  const choose = (key: string, choice: number) =>
    update({ choices: { ...settings.choices, [settings.accent]: { ...settings.choices[settings.accent], [key]: choice } } })

  const togglePlay = () => {
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    setSpeaking(true)
    speak(text, settings.accent, settings.rate, () => setSpeaking(false))
  }

  const copy = async () => {
    await navigator.clipboard.writeText(toPlainIpa(results))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const showHelp = () => {
    setSettingsOpen(false)
    setHelpOpen((o) => !o)
  }
  const keys = useShortcuts(
    settings.shortcuts,
    helpOpen
      ? { showHelp }
      : {
          toggleSettings: () => setSettingsOpen((o) => !o),
          toggleAccent: () => update({ accent: settings.accent === 'uk' ? 'us' : 'uk' }),
          playStop: () => {
            if (speechSupported() && text.trim()) togglePlay()
          },
          focusInput: () => {
            setSettingsOpen(false)
            textRef.current?.focus()
          },
          blur: () => {
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
            setSettingsOpen(false)
          },
          copyIpa: () => {
            if (results.length) copy().catch((error: unknown) => console.warn('Could not copy IPA', error))
          },
          clearText: () => setText(''),
          toggleEnglishAbove: () => update({ showEnglish: !settings.showEnglish }),
          cycleSpeed: () => update({ rate: nextRate(settings.rate) }),
          showHelp,
        },
  )

  return (
    <div className="page">
      <header className="top">
        <h1 className="wordmark">/tə fəˈnetɪks/</h1>
        <div className="top-actions">
          <div className="segmented" role="group" aria-label="Accent">
            {ACCENTS.map((a) => (
              <button key={a.id} type="button" aria-pressed={settings.accent === a.id} title={withKey('Switch accent', keys.toggleAccent)} onClick={() => update({ accent: a.id })}>
                {a.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="icon-button"
            aria-label="Settings"
            aria-expanded={settingsOpen}
            title={withKey('Settings', keys.toggleSettings)}
            onClick={() => setSettingsOpen(true)}
          >
            <SettingsIcon />
          </button>
        </div>
      </header>

      <main className="panels">
        <section className="panel">
          <label htmlFor="text" className="panel-label">English</label>
          <textarea
            id="text"
            ref={textRef}
            value={text}
            maxLength={MAX_CHARS}
            placeholder="Type or paste English…"
            spellCheck
            onChange={(e) => setText(e.target.value)}
          />
          <footer className="panel-foot">
            <span>{text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}</span>
            <button type="button" className="icon-button" aria-label="Clear text" title={withKey('Clear text', keys.clearText)} onClick={() => setText('')} disabled={!text}>
              <CloseIcon />
            </button>
          </footer>
        </section>

        <section className="panel">
          <h2 className="panel-label">IPA · {settings.accent === 'uk' ? 'British' : 'American'}</h2>
          {dictionary.status === 'ready' && (
            <Output results={results} showEnglish={settings.showEnglish} onChoose={choose} />
          )}
          {dictionary.status === 'loading' && <p className="status">Loading dictionary…</p>}
          {dictionary.status === 'error' && <p className="status" role="alert">{dictionary.message}</p>}
          <footer className="panel-foot panel-foot-end">
            {copied && <span role="status">Copied</span>}
            {speechSupported() && (
              <button type="button" className="icon-button" aria-label={speaking ? 'Stop' : 'Play'} title={withKey(speaking ? 'Stop' : 'Play', keys.playStop)} onClick={togglePlay} disabled={!text.trim()}>
                {speaking ? <StopIcon /> : <PlayIcon />}
              </button>
            )}
            <button type="button" className="icon-button" aria-label="Copy IPA" title={withKey('Copy IPA', keys.copyIpa)} onClick={copy} disabled={!results.length}>
              <CopyIcon />
            </button>
          </footer>
        </section>
      </main>

      {helpOpen && <ShortcutHelp bindings={keys} onClose={() => setHelpOpen(false)} />}
      {settingsOpen && <SettingsDrawer settings={settings} onChange={update} onClose={() => setSettingsOpen(false)} />}
    </div>
  )
}
