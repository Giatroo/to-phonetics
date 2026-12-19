import { useEffect, useState } from 'react'
import {
  ACTIONS,
  DEFAULT_SHORTCUTS,
  formatKey,
  normaliseKey,
  rebind,
  resolveBindings,
  type ActionId,
  type ShortcutSettings,
} from '../shortcuts.ts'
import { Switch } from './Switch.tsx'
import '../shortcuts.css'

interface Props {
  value: ShortcutSettings
  onChange: (value: ShortcutSettings) => void
}

const labelOf = (id: ActionId): string => ACTIONS.find((a) => a.id === id)?.label ?? id

/** Settings section: turn shortcuts on or off, and change each action's key. */
export function ShortcutsSection({ value, onChange }: Props) {
  const [capturing, setCapturing] = useState<ActionId | null>(null)
  const [note, setNote] = useState('')
  const bindings = resolveBindings(value.bindings)

  useEffect(() => {
    if (!capturing) return
    // Capture phase, ahead of every other key handler: the next key press is the new binding.
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault()
      e.stopPropagation()
      if (e.key === 'Escape') {
        setCapturing(null)
        setNote('')
        return
      }
      if (e.key === 'Tab') {
        setNote('Tab moves between controls, so it can’t be a shortcut. Press another key, or Esc to cancel.')
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) {
        setNote('Shortcuts are single keys, without Ctrl, Alt or ⌘. Press another key, or Esc to cancel.')
        return
      }
      const key = e.key === 'Backspace' ? '' : normaliseKey(e.key)
      if (key === null) return
      const { bindings: next, swapped } = rebind(value.bindings, capturing, key)
      onChange({ ...value, bindings: next })
      setCapturing(null)
      setNote(
        swapped
          ? `${formatKey(key)} was used by “${labelOf(swapped)}”, which now uses ${bindings[capturing] ? formatKey(bindings[capturing]) : 'no key'}.`
          : key
            ? ''
            : `“${labelOf(capturing)}” has no key now.`,
      )
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [capturing, value, onChange, bindings])

  return (
    <>
      <Switch
        label="Use keyboard shortcuts"
        checked={value.enabled}
        onChange={(enabled) => {
          setCapturing(null)
          onChange({ ...value, enabled })
        }}
      />
      {value.enabled && (
        <>
          <ul className="shortcut-list">
            {ACTIONS.map((a) => (
              <li key={a.id} className="shortcut-row">
                <span className="shortcut-label">{a.label}</span>
                {capturing === a.id ? (
                  <span className="shortcut-none">Press a key…</span>
                ) : bindings[a.id] ? (
                  <kbd>{formatKey(bindings[a.id])}</kbd>
                ) : (
                  <span className="shortcut-none">None</span>
                )}
                <button
                  type="button"
                  className="text-button"
                  aria-pressed={capturing === a.id}
                  onClick={() => {
                    setNote(capturing === a.id ? '' : 'Press the new key. Esc cancels, Backspace removes the key.')
                    setCapturing(capturing === a.id ? null : a.id)
                  }}
                  onBlur={() => {
                    if (capturing !== a.id) return
                    setCapturing(null)
                    setNote('')
                  }}
                >
                  Change<span className="sr-only"> key for {a.label}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="shortcut-reset">
            <button
              type="button"
              className="text-button"
              disabled={Object.keys(value.bindings).length === 0}
              onClick={() => {
                setCapturing(null)
                setNote('Shortcuts are back to their defaults.')
                onChange({ ...value, bindings: DEFAULT_SHORTCUTS.bindings })
              }}
            >
              Reset shortcuts
            </button>
          </div>
          <p className="shortcut-note" role="status">{note}</p>
        </>
      )}
    </>
  )
}
