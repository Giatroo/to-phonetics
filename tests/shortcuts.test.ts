import { describe, expect, it } from 'vitest'
import {
  DEFAULT_BINDINGS,
  formatKey,
  matchShortcut,
  stepRate,
  normaliseKey,
  rebind,
  resolveBindings,
  withKey,
  type Press,
} from '../src/shortcuts.ts'

const press = (key: string, extra: Partial<Press> = {}): Press => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  repeat: false,
  isComposing: false,
  ...extra,
})

const defaults = resolveBindings()

describe('matchShortcut', () => {
  it('matches the default keys', () => {
    expect(matchShortcut(defaults, press(','), 'other')).toBe('toggleSettings')
    expect(matchShortcut(defaults, press('t'), 'other')).toBe('toggleAccent')
    expect(matchShortcut(defaults, press('Enter'), 'other')).toBe('playStop')
    expect(matchShortcut(defaults, press('Escape'), 'other')).toBe('blur')
    expect(matchShortcut(defaults, press('?', {}), 'other')).toBe('showHelp')
  })

  it('ignores letter case, so Shift+T still switches accent', () => {
    expect(matchShortcut(defaults, press('T'), 'other')).toBe('toggleAccent')
  })

  it('leaves Ctrl, ⌘ and Alt presses to the browser', () => {
    expect(matchShortcut(defaults, press('c', { ctrlKey: true }), 'other')).toBeUndefined()
    expect(matchShortcut(defaults, press('c', { metaKey: true }), 'other')).toBeUndefined()
    expect(matchShortcut(defaults, press('t', { altKey: true }), 'other')).toBeUndefined()
  })

  it('only lets Escape through while typing', () => {
    expect(matchShortcut(defaults, press('t'), 'editable')).toBeUndefined()
    expect(matchShortcut(defaults, press('Enter'), 'editable')).toBeUndefined()
    expect(matchShortcut(defaults, press('Delete'), 'editable')).toBeUndefined()
    expect(matchShortcut(defaults, press('Escape'), 'editable')).toBe('blur')
  })

  it('leaves Enter and Space to a focused button', () => {
    expect(matchShortcut(defaults, press('Enter'), 'control')).toBeUndefined()
    expect(matchShortcut(defaults, press('t'), 'control')).toBe('toggleAccent')
  })

  it('ignores held-down repeats, IME composition and lone modifiers', () => {
    expect(matchShortcut(defaults, press('t', { repeat: true }), 'other')).toBeUndefined()
    expect(matchShortcut(defaults, press('t', { isComposing: true }), 'other')).toBeUndefined()
    expect(matchShortcut(defaults, press('Shift'), 'other')).toBeUndefined()
  })

  it('never matches an unbound action', () => {
    const bindings = resolveBindings({ toggleAccent: '' })
    expect(matchShortcut(bindings, press('t'), 'other')).toBeUndefined()
  })
})

describe('normaliseKey and formatKey', () => {
  it('normalises keys', () => {
    expect(normaliseKey('A')).toBe('a')
    expect(normaliseKey('Enter')).toBe('Enter')
    expect(normaliseKey('Control')).toBeNull()
    expect(normaliseKey('Tab')).toBeNull()
    expect(normaliseKey('Dead')).toBeNull()
  })

  it('shows keys readably', () => {
    expect(formatKey('t')).toBe('T')
    expect(formatKey(',')).toBe(',')
    expect(formatKey(' ')).toBe('Space')
    expect(formatKey('Escape')).toBe('Esc')
    expect(withKey('Settings', ',')).toBe('Settings (,)')
    expect(withKey('Settings', '')).toBe('Settings')
  })
})

describe('resolveBindings', () => {
  it('fills in defaults', () => {
    expect(resolveBindings({})).toEqual(DEFAULT_BINDINGS)
    expect(resolveBindings({ toggleAccent: 'u' }).toggleAccent).toBe('u')
  })

  it('unbinds a default that clashes with a chosen key', () => {
    const b = resolveBindings({ toggleAccent: ',' })
    expect(b.toggleAccent).toBe(',')
    expect(b.toggleSettings).toBe('')
  })

  it('ignores unknown actions from old saved settings', () => {
    expect(resolveBindings({ nonsense: 'x' } as never)).toEqual(DEFAULT_BINDINGS)
  })
})

describe('rebind', () => {
  it('gives an action a free key', () => {
    const { bindings, swapped } = rebind({}, 'toggleAccent', 'u')
    expect(bindings).toEqual({ toggleAccent: 'u' })
    expect(swapped).toBeUndefined()
  })

  it('swaps keys when the new key is taken', () => {
    const { bindings, swapped } = rebind({}, 'toggleAccent', ',')
    expect(swapped).toBe('toggleSettings')
    const b = resolveBindings(bindings)
    expect(b.toggleAccent).toBe(',')
    expect(b.toggleSettings).toBe('t')
  })

  it('forgets a choice that is back to the default', () => {
    const first = rebind({}, 'toggleAccent', 'u').bindings
    expect(rebind(first, 'toggleAccent', 't').bindings).toEqual({})
  })

  it('swapping back restores the defaults', () => {
    const first = rebind({}, 'toggleAccent', ',').bindings
    expect(rebind(first, 'toggleAccent', 't').bindings).toEqual({})
  })

  it('can remove a key', () => {
    const b = resolveBindings(rebind({}, 'clearText', '').bindings)
    expect(b.clearText).toBe('')
  })

  it('leaves things alone when the key is already the action’s', () => {
    expect(rebind({}, 'toggleAccent', 't')).toEqual({ bindings: {} })
  })
})

describe('stepRate', () => {
  it('steps through 0.5× to 1.5× and stops at the ends', () => {
    expect(stepRate(1, 1)).toBe(1.25)
    expect(stepRate(1.25, 1)).toBe(1.5)
    expect(stepRate(1.5, 1)).toBe(1.5)
    expect(stepRate(0.75, -1)).toBe(0.5)
    expect(stepRate(0.5, -1)).toBe(0.5)
    expect(stepRate(2, 1)).toBe(1)
  })
})
