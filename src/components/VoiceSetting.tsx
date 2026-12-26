import { GOOGLE_VOICES } from '../core/google.ts'
import { useGoogleKey } from '../google-key.ts'
import type { Settings } from '../settings.ts'
import { useVoices, voicesFor } from '../speech.ts'
import { GoogleKeyField } from './GoogleKeyField.tsx'

interface Props {
  settings: Settings
  onChange: (change: Partial<Settings>) => void
}

/** Choose the read-aloud voice for the current accent: Google's when there is a key, then the browser's, most natural first. */
export function VoiceSetting({ settings, onChange }: Props) {
  const voices = voicesFor(useVoices(), settings.accent)
  const google = useGoogleKey() !== ''
  const accent = settings.accent
  const ids = [...(google ? GOOGLE_VOICES.map((v) => v.id) : []), ...voices.map((v) => v.voiceURI)] as string[]
  const chosen = ids.includes(settings.voice[accent]) ? settings.voice[accent] : ''
  return (
    <>
      <select
        id="voice-select"
        className="voice-select"
        aria-label={`Voice (${accent === 'uk' ? 'British' : 'American'})`}
        value={chosen}
        onChange={(e) => onChange({ voice: { ...settings.voice, [accent]: e.target.value } })}
      >
        <option value="">Automatic (best available)</option>
        {google &&
          GOOGLE_VOICES.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        {voices.map((v) => (
          <option key={v.voiceURI} value={v.voiceURI}>
            {v.name}
          </option>
        ))}
      </select>
      {voices.length === 0 && !google && <p className="setting-note">This browser has no {accent === 'uk' ? 'British' : 'American'} voices.</p>}
      <GoogleKeyField />
    </>
  )
}
