import { useEffect, useRef } from 'react'
import type { PhoneticOptions } from '../core/transcribe.ts'
import type { Settings } from '../settings.ts'
import { CloseIcon } from './icons.tsx'
import { ThemePicker } from './ThemePicker.tsx'
import { FontSettings } from './FontSettings.tsx'
import { SpeedSlider } from './SpeedSlider.tsx'
import { ShortcutsSection } from './ShortcutsSection.tsx'
import { Switch } from './Switch.tsx'
import { VoiceSetting } from './VoiceSetting.tsx'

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
          <ThemePicker value={settings.theme} onChange={(theme) => onChange({ theme })} />
        </section>

        <FontSettings value={settings.fonts} onChange={(fonts) => onChange({ fonts })} />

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
          <SpeedSlider rate={settings.rate} onChange={(rate) => onChange({ rate })} />
        </section>

        <VoiceSetting settings={settings} onChange={onChange} />
        <ShortcutsSection value={settings.shortcuts} onChange={(shortcuts) => onChange({ shortcuts })} />
      </div>
    </>
  )
}
