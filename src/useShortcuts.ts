import { useEffect, useMemo, useRef } from 'react'
import { matchShortcut, resolveBindings, type ActionId, type Bindings, type FocusKind, type ShortcutSettings } from './shortcuts.ts'

const CONTROLS = 'button, a[href], summary, [role="button"], [role="switch"], [role="checkbox"], [role="option"], [role="menuitem"], [role="tab"]'

/** Text boxes and other fields take keys for themselves; buttons take Enter and Space. */
export function focusKind(target: EventTarget | null): FocusKind {
  if (!(target instanceof HTMLElement)) return 'other'
  // A slider only takes arrow keys, so letters still work as shortcuts there.
  if (target instanceof HTMLInputElement && target.type === 'range') return 'control'
  if (target.isContentEditable || target.closest('input, textarea, select')) return 'editable'
  if (target.closest(CONTROLS)) return 'control'
  return 'other'
}

export type ShortcutHandlers = Partial<Record<ActionId, () => void>>

/**
 * Run `handlers` when their keys are pressed anywhere on the page. Returns the
 * current bindings (all unbound when shortcuts are off), for key hints.
 */
export function useShortcuts(settings: ShortcutSettings, handlers: ShortcutHandlers): Bindings {
  const bindings = useMemo(() => resolveBindings(settings.bindings), [settings.bindings])
  const handlersRef = useRef(handlers)
  useEffect(() => {
    handlersRef.current = handlers
  })

  useEffect(() => {
    if (!settings.enabled) return
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return
      const action = matchShortcut(bindings, e, focusKind(e.target))
      const run = action && handlersRef.current[action]
      if (!run) return
      // Keep the key itself from also typing into a box that the shortcut focuses.
      if (action !== 'blur') e.preventDefault()
      run()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [bindings, settings.enabled])

  return useMemo(
    () => (settings.enabled ? bindings : (Object.fromEntries(Object.keys(bindings).map((k) => [k, ''])) as Bindings)),
    [bindings, settings.enabled],
  )
}
