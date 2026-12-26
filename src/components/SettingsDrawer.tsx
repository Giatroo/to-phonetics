import { useEffect, useRef, useState } from 'react'
import type { PhoneticOptions } from '../core/transcribe.ts'
import { DEFAULT_SETTINGS, type Settings } from '../settings.ts'
import { AccentToggle } from './AccentToggle.tsx'
import { ConfirmDialog } from './ConfirmDialog.tsx'
import { SettingsSection } from './SettingsSection.tsx'
import { CloseIcon, HomeIcon } from './icons.tsx'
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
  const resetRef = useRef<HTMLButtonElement>(null)
  const [confirming, setConfirming] = useState(false)
  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const setPhonetic = (key: keyof PhoneticOptions, value: boolean) =>
    onChange({ phonetics: { ...settings.phonetics, [key]: value } })

  const fold = (id: string, folded: boolean) =>
    onChange({ folded: folded ? [...settings.folded, id] : settings.folded.filter((f) => f !== id) })
  const section = (id: string, title: string, children: React.ReactNode) => (
    <SettingsSection id={id} title={title} folded={settings.folded.includes(id)} onToggle={fold}>
      {children}
    </SettingsSection>
  )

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

        <AccentToggle className="drawer-accent" value={settings.accent} onChange={(accent) => onChange({ accent })} />

        {section('display', 'Display', (
          <Switch label="English words above IPA" checked={settings.showEnglish} onChange={(v) => onChange({ showEnglish: v })} />
        ))}

        {section('connected-speech', 'Connected speech', (
          <>
            <Switch
              label="Use sentence context"
              hint="I read it yesterday /red/, the object /ˈɒbdʒekt/"
              checked={settings.sentenceContext}
              onChange={(v) => onChange({ sentenceContext: v })}
            />
            {PHONETIC_OPTIONS.filter((o) => !o.accent || o.accent === settings.accent).map((o) => (
              <Switch key={o.key} label={o.label} hint={o.hint} checked={settings.phonetics[o.key]} onChange={(v) => setPhonetic(o.key, v)} />
            ))}
          </>
        ))}

        {section('reading-speed', 'Reading speed', <SpeedSlider rate={settings.rate} onChange={(rate) => onChange({ rate })} />)}

        {section('voice', 'Voice', <VoiceSetting settings={settings} onChange={onChange} />)}

        {section('theme', 'Theme', <ThemePicker value={settings.theme} onChange={(theme) => onChange({ theme })} />)}

        {section('fonts', 'Fonts', <FontSettings value={settings.fonts} onChange={(fonts) => onChange({ fonts })} />)}

        {section('shortcuts', 'Keyboard shortcuts', <ShortcutsSection value={settings.shortcuts} onChange={(shortcuts) => onChange({ shortcuts })} />)}

        <div className="drawer-foot">
          <button ref={resetRef} type="button" className="text-button danger-button" onClick={() => setConfirming(true)}>
            Reset all settings
          </button>
        </div>

        <a className="drawer-home" href="https://giatroo.github.io/">
          <HomeIcon />
          All projects
        </a>
      </div>
      {confirming && (
        <ConfirmDialog
          title="Reset all settings?"
          message="Accent, display, connected speech, reading speed, voice, theme, fonts, shortcuts and the pronunciations you picked all go back to their defaults. Your text stays."
          confirmLabel="Reset everything"
          onConfirm={() => {
            onChange(DEFAULT_SETTINGS)
            setConfirming(false)
            closeRef.current?.focus()
          }}
          onCancel={() => {
            setConfirming(false)
            resetRef.current?.focus()
          }}
        />
      )}
    </>
  )
}
