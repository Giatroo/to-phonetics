import { useState, type FormEvent } from 'react'
import { setGoogleKey, useGoogleKey } from '../google-key.ts'
import { GoogleError, testGoogleKey } from '../google-speech.ts'

/** Add or remove the user's Google API key, trying it with Google before keeping it. */
export function GoogleKeyField() {
  const saved = useGoogleKey()
  const [value, setValue] = useState('')
  const [checking, setChecking] = useState(false)
  const [note, setNote] = useState('')

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const key = value.trim()
    if (!key || checking) return
    setChecking(true)
    setNote('')
    try {
      await testGoogleKey(key)
      setGoogleKey(key)
      setValue('')
    } catch (error) {
      setNote(error instanceof GoogleError ? error.message : 'The key could not be checked. Try again.')
    } finally {
      setChecking(false)
    }
  }

  if (saved) {
    return (
      <div className="google-key">
        <div className="google-key-row">
          <p role="status">Google key saved in this browser</p>
          <button type="button" className="text-button" onClick={() => setGoogleKey('')}>
            Remove<span className="sr-only"> Google key</span>
          </button>
        </div>
      </div>
    )
  }
  return (
    <form className="google-key" onSubmit={save}>
      <label htmlFor="google-key">Google API key</label>
      <div className="google-key-row">
        <input
          id="google-key"
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={value}
          aria-describedby="google-key-note"
          onChange={(e) => setValue(e.target.value)}
        />
        <button type="submit" className="text-button" disabled={!value.trim() || checking}>
          {checking ? 'Checking…' : 'Save'}
        </button>
      </div>
      <p id="google-key-note" className="setting-note">
        Adds two natural voices that say the IPA shown. The key stays in this browser and goes only to Google.
      </p>
      {note && <p className="setting-note" role="alert">{note}</p>}
    </form>
  )
}
