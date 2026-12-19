import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DrawerTransition } from './components/DrawerTransition.tsx'
import { Output } from './components/Output.tsx'
import { SettingsDrawer } from './components/SettingsDrawer.tsx'
import { SpeedSlider } from './components/SpeedSlider.tsx'
import { ShortcutHelp } from './components/ShortcutHelp.tsx'
import { CopyIcon, CloseIcon, PlayIcon, SettingsIcon, StopIcon, UKFlag, USFlag } from './components/icons.tsx'
import { transcribe, type Accent, type Result } from './core/transcribe.ts'
import { useCommonWords, useDictionary } from './dictionary.ts'
import { guessPronunciations } from './fallback/espeak.ts'
import { useSettings } from './settings.ts'
import { formatKey, stepRate, withKey } from './shortcuts.ts'
import { speak, speechSupported, stopSpeaking, type SpeechProgress } from './speech.ts'
import { useTagger } from './tagger.ts'
import { spokenText } from './core/spoken.ts'
import { applyTheme } from './themes.ts'
import { applyFonts } from './fonts.ts'
import { useShortcuts } from './useShortcuts.ts'

const MAX_CHARS = 5000
const SAMPLE = 'I read the book about the weather in Bath. Either way, my tomato salad was quizzified.'

const ACCENTS: { id: Accent; label: string; Flag: () => React.JSX.Element }[] = [
  { id: 'uk', label: 'British', Flag: UKFlag },
  { id: 'us', label: 'American', Flag: USFlag },
]

/** Plain IPA for the clipboard; missing words keep their spelling. */
const toPlainIpa = (results: Result[]): string =>
  results.map((r) => (r.kind === 'gap' ? r.ipa : r.ipa || r.text)).join('')

export default function App() {
  const [settings, update] = useSettings()
  const [text, setText] = useState(SAMPLE)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const settingsButton = useRef<HTMLButtonElement>(null)
  // Stable, so the drawer's focus effect doesn't rerun on every render.
  const closeSettings = useCallback(() => {
    setSettingsOpen(false)
    settingsButton.current?.focus()
  }, [])
  const [speaking, setSpeaking] = useState(false)
  const [progress, setProgress] = useState<SpeechProgress | null>(null)
  const [copied, setCopied] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const dictionary = useDictionary(settings.accent)
  const commonWords = useCommonWords()
  const [guesses, setGuesses] = useState<Record<Accent, Record<string, string>>>({ uk: {}, us: {} })
  const accentGuesses = guesses[settings.accent]
  const tagger = useTagger(settings.sentenceContext)

  useEffect(() => applyTheme(settings.theme), [settings.theme])
  useEffect(() => applyFonts(settings.fonts), [settings.fonts])
  useEffect(() => stopSpeaking, [])

  const results = useMemo(
    () =>
      dictionary.status === 'ready'
        ? transcribe(
            text,
            dictionary.dict,
            settings.accent,
            settings.phonetics,
            settings.choices[settings.accent],
            accentGuesses,
            settings.sentenceContext ? { tagger } : undefined,
          )
        : [],
    [text, dictionary, settings.accent, settings.phonetics, settings.choices, accentGuesses, settings.sentenceContext, tagger],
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

  const stop = () => {
    stopSpeaking()
    setSpeaking(false)
    setProgress(null)
  }

  const togglePlay = () => {
    if (speaking) return stop()
    if (dictionary.status !== 'ready') return
    setSpeaking(true)
    // Respelt where needed so the voice says what the transcription shows; progress maps back to the typed text.
    const spoken = spokenText(results, dictionary.dict, settings.choices[settings.accent], commonWords)
    const back = (i: number) => spoken.toOriginal[Math.min(i, spoken.toOriginal.length - 1)]
    speak(spoken.text, {
      accent: settings.accent,
      rate: settings.rate,
      voiceURI: settings.voice[settings.accent],
      onProgress: (p) =>
        setProgress({ sentence: { start: back(p.sentence.start), end: back(p.sentence.end) }, word: p.word === null ? null : back(p.word) }),
      onEnd: () => {
        setSpeaking(false)
        setProgress(null)
      },
    })
  }

  // Editing the text while it is read aloud would move the highlight off the words: stop instead.
  const editText = (value: string) => {
    if (speaking) stop()
    setText(value)
    setCleared(null)
  }

  // Clearing keeps the old text until the next edit, so an accidental clear can be undone.
  const [cleared, setCleared] = useState<string | null>(null)
  const clearText = () => {
    if (!text) return
    editText('')
    setCleared(text)
  }
  const undoClear = () => {
    if (cleared === null) return
    setText(cleared)
    setCleared(null)
    textRef.current?.focus()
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
          clearText,
          toggleEnglishAbove: () => update({ showEnglish: !settings.showEnglish }),
          speedUp: () => update({ rate: stepRate(settings.rate, 1) }),
          speedDown: () => update({ rate: stepRate(settings.rate, -1) }),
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
                <a.Flag />
                {a.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            ref={settingsButton}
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
            onChange={(e) => editText(e.target.value)}
          />
          <footer className="panel-foot">
            {cleared !== null ? (
              <span className="undo" role="status">
                Text cleared.{' '}
                <button type="button" className="text-link" onClick={undoClear}>Undo</button>
              </span>
            ) : (
              <span>{text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}</span>
            )}
            <button type="button" className="icon-button" aria-label="Clear text" title={withKey('Clear text', keys.clearText)} onClick={clearText} disabled={!text}>
              <CloseIcon />
            </button>
          </footer>
        </section>

        <section className="panel">
          <h2 className="panel-label">IPA · {settings.accent === 'uk' ? 'British' : 'American'}</h2>
          {dictionary.status === 'ready' && (
            <Output results={results} showEnglish={settings.showEnglish} onChoose={choose} progress={progress} />
          )}
          {dictionary.status === 'loading' && <p className="status">Loading dictionary…</p>}
          {dictionary.status === 'error' && <p className="status" role="alert">{dictionary.message}</p>}
          <footer className="panel-foot panel-foot-end">
            {copied && <span role="status">Copied</span>}
            {speechSupported() && (
              <SpeedSlider
                rate={settings.rate}
                onChange={(rate) => update({ rate })}
                title={`Reading speed (${[keys.speedDown, keys.speedUp].filter(Boolean).map(formatKey).join(' / ') || 'no keys'})`}
              />
            )}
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
      <DrawerTransition open={settingsOpen}>
        <SettingsDrawer settings={settings} onChange={update} onClose={closeSettings} />
      </DrawerTransition>
    </div>
  )
}
