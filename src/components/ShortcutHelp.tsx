import { useEffect, useRef } from 'react'
import { ACTIONS, formatKey, type Bindings } from '../shortcuts.ts'
import { CloseIcon } from './icons.tsx'
import '../shortcuts.css'

interface Props {
  bindings: Bindings
  onClose: () => void
}

/** The list of keyboard shortcuts, opened with '?'. */
export function ShortcutHelp({ bindings, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      onCloseRef.current()
    }
    // Capture, so Escape closes this dialog before the page's own shortcuts see it.
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      previous?.focus()
    }
  }, [])

  return (
    <>
      <div className="help-scrim" onClick={onClose} />
      <div className="help-dialog" role="dialog" aria-modal="true" aria-labelledby="help-title">
        <div className="help-head">
          <h2 id="help-title">Keyboard shortcuts</h2>
          <button ref={closeRef} type="button" className="icon-button" aria-label="Close keyboard shortcuts" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <dl className="help-list">
          {ACTIONS.map((a) => (
            <div key={a.id} className="help-row">
              <dt>{a.label}</dt>
              <dd>{bindings[a.id] ? <kbd>{formatKey(bindings[a.id])}</kbd> : <span className="shortcut-none">None</span>}</dd>
            </div>
          ))}
        </dl>
        <p className="help-note">Shortcuts don’t act while you type, except Esc. Change them in Settings.</p>
      </div>
    </>
  )
}
