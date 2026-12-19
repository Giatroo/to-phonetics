import { useEffect, useRef } from 'react'
import type { PhoneticOptions } from '../core/transcribe.ts'
import type { Settings } from '../settings.ts'
import { THEMES } from '../themes.ts'
import { CheckIcon, CloseIcon } from './icons.tsx'
import { Switch } from './Switch.tsx'

interface Props {
  settings: Settings
  onChange: (change: Partial<Settings>) => void
  onClose: () => void
}

const PHONETIC_OPTIONS: { key: keyof PhoneticOptions; label: string; hint: string; accent?: 'uk' | 'us' }[] = [
  { key: 'linkingR', label: 'Linking r', hint: 'far away /fɑːr əˈweɪ/', accent: 'uk' },
  { key: 'intrusiveR', label: 'Intrusive r', hint: 'law and order /lɔːr ən ˈɔːdə/', accent: 'uk' },
  { key: 'weakForms', label: 'Weak forms', hint: 'to the shop /tə ðə ʃɒp/' },
  { key: 'linkingMarks', label: 'Word linking marks', hint: 'an apple /ən‿ˈæpəl/' },
  { key: 'flapping', label: 'Flapping', hint: 'water /ˈwɔɾɚ/', accent: 'us' },
]

const RATES = [0.75, 1, 1.25]

export function SettingsDrawer({ settings, onChange, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const setPhonetic = (key: keyof PhoneticOptions, value: boolean) =>
    onChange({ phonetics: { ...settings.phonetics, [key]: value } })

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="drawer" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        <div className="drawer-head">
          <h2 id="settings-title">Settings</h2>
          <button ref={closeRef} type="button" className="icon-button" aria-label="Close settings" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <section>
          <h3>Theme</h3>
          <div className="themes">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                className="theme-row"
                aria-pressed={settings.theme === t.id}
                onClick={() => onChange({ theme: t.id })}
              >
                <span className="theme-chip" style={{ background: t.bg }}>
                  <span style={{ background: t.variant }} />
                  <span style={{ background: t.guess }} />
                </span>
                <span className="theme-name">{t.name}</span>
                {settings.theme === t.id && <CheckIcon />}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3>Display</h3>
          <Switch label="English words above IPA" checked={settings.showEnglish} onChange={(v) => onChange({ showEnglish: v })} />
        </section>

        <section>
          <h3>Connected speech</h3>
          <Switch
            label="Use sentence context"
            hint="I read it yesterday /red/, the object /ˈɒbdʒekt/"
            checked={settings.sentenceContext}
            onChange={(v) => onChange({ sentenceContext: v })}
          />
          {PHONETIC_OPTIONS.map((o) => (
            <Switch
              key={o.key}
              label={o.label + (o.accent ? (o.accent === 'uk' ? ' (British)' : ' (American)') : '')}
              hint={o.hint}
              checked={settings.phonetics[o.key]}
              onChange={(v) => setPhonetic(o.key, v)}
            />
          ))}
        </section>

        <section>
          <h3>Reading speed</h3>
          <div className="segmented" role="group" aria-label="Reading speed">
            {RATES.map((r) => (
              <button key={r} type="button" aria-pressed={settings.rate === r} onClick={() => onChange({ rate: r })}>
                {r}×
              </button>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
