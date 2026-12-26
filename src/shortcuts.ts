/**
 * Keyboard shortcuts: the actions, their default keys, and the pure logic for
 * matching key presses and rebinding. React wiring lives in useShortcuts.ts.
 */

export type ActionId =
  | 'toggleSettings'
  | 'toggleAccent'
  | 'playStop'
  | 'focusInput'
  | 'blur'
  | 'copyIpa'
  | 'sendToShadowing'
  | 'clearText'
  | 'toggleEnglishAbove'
  | 'speedUp'
  | 'speedDown'
  | 'showHelp'

export const ACTIONS: readonly { id: ActionId; label: string }[] = [
  { id: 'toggleSettings', label: 'Open or close settings' },
  { id: 'toggleAccent', label: 'Switch British / American' },
  { id: 'playStop', label: 'Play or stop reading aloud' },
  { id: 'focusInput', label: 'Type in the text box' },
  { id: 'blur', label: 'Leave the text box or close' },
  { id: 'copyIpa', label: 'Copy IPA' },
  { id: 'sendToShadowing', label: 'Send to Shadowing' },
  { id: 'clearText', label: 'Clear text' },
  { id: 'toggleEnglishAbove', label: 'English words above IPA' },
  { id: 'speedUp', label: 'Read faster' },
  { id: 'speedDown', label: 'Read slower' },
  { id: 'showHelp', label: 'Show keyboard shortcuts' },
]

/** Keys are KeyboardEvent.key values; single characters are lower case. '' means unbound. */
export type Bindings = Record<ActionId, string>

export const DEFAULT_BINDINGS: Bindings = {
  toggleSettings: ',',
  toggleAccent: 't',
  playStop: 'Enter',
  focusInput: 'i',
  blur: 'Escape',
  copyIpa: 'c',
  sendToShadowing: 's',
  clearText: 'Delete',
  toggleEnglishAbove: 'e',
  speedUp: '+',
  speedDown: '-',
  showHelp: '?',
}

export interface ShortcutSettings {
  enabled: boolean
  /** Keys the user changed; actions left out keep their default key. */
  bindings: Partial<Bindings>
}

export const DEFAULT_SHORTCUTS: ShortcutSettings = { enabled: true, bindings: {} }

export const RATES = [0.5, 0.75, 1, 1.25, 1.5] as const

/** The reading speed one step faster (+1) or slower (-1) than `rate`, stopping at the ends. */
export const stepRate = (rate: number, step: 1 | -1): number => {
  const i = RATES.findIndex((r) => r === rate)
  if (i === -1) return 1
  return RATES[Math.max(0, Math.min(RATES.length - 1, i + step))]
}

const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'OS', 'CapsLock', 'Fn', 'FnLock', 'Hyper', 'Super', 'NumLock', 'ScrollLock'])
const UNUSABLE = new Set(['Dead', 'Unidentified', 'Process', 'Tab'])

/** The key a press stands for, or null for presses that can't be shortcuts. */
export function normaliseKey(key: string): string | null {
  if (!key || MODIFIERS.has(key) || UNUSABLE.has(key)) return null
  return key.length === 1 ? key.toLowerCase() : key
}

const KEY_NAMES: Record<string, string> = {
  ' ': 'Space',
  Escape: 'Esc',
  Delete: 'Del',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
}

/** How a key is shown to people: "T", ",", "Enter", "Esc". */
export const formatKey = (key: string): string => KEY_NAMES[key] ?? (key.length === 1 ? key.toUpperCase() : key)

/**
 * Every action's key: the user's choices over the defaults. Should a default
 * collide with a key the user picked, the default gives way and is unbound.
 */
export function resolveBindings(custom: Partial<Bindings> = {}): Bindings {
  const result = { ...DEFAULT_BINDINGS }
  const taken = new Set<string>()
  for (const action of Object.keys(custom) as ActionId[]) {
    if (!(action in DEFAULT_BINDINGS)) continue
    const key = custom[action] ?? ''
    result[action] = taken.has(key) ? '' : key
    if (key) taken.add(key)
  }
  for (const action of Object.keys(DEFAULT_BINDINGS) as ActionId[]) {
    if (action in custom) continue
    if (taken.has(result[action])) result[action] = ''
    else if (result[action]) taken.add(result[action])
  }
  return result
}

export const actionForKey = (bindings: Bindings, key: string): ActionId | undefined =>
  (Object.keys(bindings) as ActionId[]).find((a) => bindings[a] !== '' && bindings[a] === key)

/**
 * Give `action` the key `key`. If another action had that key, the two swap,
 * and `swapped` names it so the change can be pointed out.
 */
export function rebind(
  custom: Partial<Bindings>,
  action: ActionId,
  key: string,
): { bindings: Partial<Bindings>; swapped?: ActionId } {
  const current = resolveBindings(custom)
  const other = key ? actionForKey(current, key) : undefined
  if (other === action) return { bindings: custom }
  const next: Partial<Bindings> = { ...custom, [action]: key }
  if (other) next[other] = current[action]
  // Drop choices that are back to the default, so later changes to the defaults still reach them.
  for (const a of Object.keys(next) as ActionId[]) {
    if (next[a] !== DEFAULT_BINDINGS[a]) continue
    const rest = { ...next }
    delete rest[a]
    if (sameBindings(resolveBindings(rest), resolveBindings(next))) delete next[a]
  }
  return other ? { bindings: next, swapped: other } : { bindings: next }
}

const sameBindings = (a: Bindings, b: Bindings): boolean => (Object.keys(a) as ActionId[]).every((k) => a[k] === b[k])

/** Where keyboard focus is, as far as shortcuts care. */
export type FocusKind = 'editable' | 'control' | 'other'

export interface Press {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  repeat: boolean
  isComposing: boolean
}

/**
 * The action a key press triggers, if any. Presses with Ctrl, ⌘ or Alt are
 * left to the browser; while typing only Escape counts; and on a focused
 * button Enter and Space press that button.
 */
export function matchShortcut(bindings: Bindings, press: Press, focus: FocusKind): ActionId | undefined {
  if (press.ctrlKey || press.metaKey || press.altKey || press.repeat || press.isComposing) return undefined
  const key = normaliseKey(press.key)
  if (!key) return undefined
  if (focus === 'editable' && key !== 'Escape') return undefined
  if (focus === 'control' && (key === 'Enter' || key === ' ')) return undefined
  return actionForKey(bindings, key)
}

/** A label with its key, for tooltips: "Settings (,)". */
export const withKey = (label: string, key: string | undefined): string => (key ? `${label} (${formatKey(key)})` : label)
