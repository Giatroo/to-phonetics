import { useEffect, useId, useRef, useState } from 'react'
import { getTheme, THEMES, type Theme } from '../themes.ts'

interface Props {
  value: string
  onChange: (id: string) => void
}

/** A theme's look in four dots: background, text, variant words, guessed words. */
function Swatch({ theme }: { theme: Theme }) {
  return (
    <span className="swatch" style={{ background: theme.bg, borderColor: theme.rule }} aria-hidden="true">
      {[theme.text, theme.variant, theme.guess].map((c, i) => (
        <span key={i} style={{ background: c }} />
      ))}
    </span>
  )
}

const GROUPS = [
  { scheme: 'light', label: 'Light' },
  { scheme: 'dark', label: 'Dark' },
] as const
// The order the list shows, for moving with the arrow keys.
const ORDER = GROUPS.flatMap((g) => THEMES.filter((t) => t.scheme === g.scheme))

/**
 * A dropdown of themes with a colour preview beside each name, which a native
 * select can't show. Follows the select-only combobox pattern: arrow keys,
 * Home/End, Enter or Space to choose, Escape to close, typing a letter jumps.
 */
export function ThemePicker({ value, onChange }: Props) {
  const current = getTheme(value)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(current.id)
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)

  const show = () => {
    setActive(current.id)
    setOpen(true)
  }
  const close = (refocus = true) => {
    setOpen(false)
    if (refocus) button.current?.focus()
  }
  const choose = (theme: string) => {
    onChange(theme)
    close()
  }

  // Keep the active option in view.
  useEffect(() => {
    if (!open) return
    list.current?.querySelector(`[data-id="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  // Escape closes the list, not the settings panel around it; a click elsewhere closes it too.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      e.preventDefault()
      close()
    }
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (!list.current?.contains(target) && !button.current?.contains(target)) close(false)
    }
    window.addEventListener('keydown', onKey, true)
    document.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.removeEventListener('mousedown', onDown)
    }
  })

  const move = (to: number) => setActive(ORDER[Math.max(0, Math.min(ORDER.length - 1, to))].id)

  const onKeyDown = (e: React.KeyboardEvent) => {
    const at = ORDER.findIndex((t) => t.id === active)
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        show()
      }
      return
    }
    if (e.key === 'ArrowDown') move(at + 1)
    else if (e.key === 'ArrowUp') move(at - 1)
    else if (e.key === 'Home') move(0)
    else if (e.key === 'End') move(ORDER.length - 1)
    else if (e.key === 'Enter' || e.key === ' ') choose(active)
    else if (e.key === 'Tab') return close(false)
    else if (e.key.length === 1 && /\S/.test(e.key)) {
      // Jump to the next theme starting with that letter.
      const letter = e.key.toLowerCase()
      const next = [...ORDER.slice(at + 1), ...ORDER.slice(0, at + 1)].find((t) => t.name.toLowerCase().startsWith(letter))
      if (next) setActive(next.id)
    } else return
    e.preventDefault()
  }

  return (
    <div className="theme-picker">
      <button
        ref={button}
        id={`${id}-button`}
        type="button"
        role="combobox"
        className="theme-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={`${id}-label ${id}-button`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={onKeyDown}
      >
        <Swatch theme={current} />
        <span className="theme-name">{current.name}</span>
      </button>
      <span id={`${id}-label`} hidden>
        Theme
      </span>
      {open && (
        <div ref={list} id={`${id}-list`} role="listbox" className="theme-list" aria-labelledby={`${id}-label`}>
          {GROUPS.map((g) => (
            <div key={g.scheme} role="group" aria-labelledby={`${id}-${g.scheme}`}>
              <div id={`${id}-${g.scheme}`} className="theme-group" role="presentation">
                {g.label}
              </div>
              {THEMES.filter((t) => t.scheme === g.scheme).map((t) => (
                <div
                  key={t.id}
                  id={`${id}-${t.id}`}
                  data-id={t.id}
                  role="option"
                  aria-selected={t.id === current.id}
                  className={`theme-option${t.id === active ? ' is-active' : ''}`}
                  // Only a real move: the list opening or scrolling under a resting mouse must not undo a key press.
                  onMouseMove={(e) => (e.movementX || e.movementY) && setActive(t.id)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(t.id)}
                >
                  <Swatch theme={t} />
                  <span className="theme-name">{t.name}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
