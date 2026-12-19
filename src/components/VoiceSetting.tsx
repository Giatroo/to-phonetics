import type { Settings } from '../settings.ts'
import { speechSupported, useVoices, voicesFor } from '../speech.ts'

interface Props {
  settings: Settings
  onChange: (change: Partial<Settings>) => void
}

/** Choose the read-aloud voice for the current accent, most natural voices first. */
export function VoiceSetting({ settings, onChange }: Props) {
  const voices = voicesFor(useVoices(), settings.accent)
  if (!speechSupported()) return null
  const accent = settings.accent
  const chosen = voices.some((v) => v.voiceURI === settings.voice[accent]) ? settings.voice[accent] : ''
  return (
    <section>
      <h3>
        <label htmlFor="voice-select">Voice ({accent === 'uk' ? 'British' : 'American'})</label>
      </h3>
      <select
        id="voice-select"
        className="voice-select"
        value={chosen}
        onChange={(e) => onChange({ voice: { ...settings.voice, [accent]: e.target.value } })}
      >
        <option value="">Automatic (best available)</option>
        {voices.map((v) => (
          <option key={v.voiceURI} value={v.voiceURI}>
            {v.name}
          </option>
        ))}
      </select>
      {voices.length === 0 && <p className="setting-note">This browser has no {accent === 'uk' ? 'British' : 'American'} voices.</p>}
    </section>
  )
}
