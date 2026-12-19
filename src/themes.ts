export interface Theme {
  id: string
  name: string
  bg: string
  /** Settings panel and popovers */
  surface: string
  text: string
  muted: string
  /** Thin borders */
  rule: string
  /** Words with several pronunciations */
  variant: string
  /** Words not in the dictionary */
  guess: string
}

export const THEMES: readonly Theme[] = [
  { id: 'paper', name: 'Paper', bg: '#FAFAF8', surface: '#FFFFFF', text: '#1A1A1A', muted: '#66665F', rule: '#DDDBD4', variant: '#1F4FC7', guess: '#B45309' },
  { id: 'latte', name: 'Catppuccin Latte', bg: '#EFF1F5', surface: '#E6E9EF', text: '#4C4F69', muted: '#5C5F77', rule: '#BCC0CC', variant: '#1E66F5', guess: '#D20F39' },
  { id: 'mocha', name: 'Catppuccin Mocha', bg: '#1E1E2E', surface: '#181825', text: '#CDD6F4', muted: '#A6ADC8', rule: '#45475A', variant: '#89B4FA', guess: '#FAB387' },
  { id: 'onedark', name: 'One Dark', bg: '#282C34', surface: '#21252B', text: '#ABB2BF', muted: '#8B929E', rule: '#3E4451', variant: '#61AFEF', guess: '#D19A66' },
  { id: 'gruvbox', name: 'Gruvbox Dark', bg: '#282828', surface: '#1D2021', text: '#EBDBB2', muted: '#A89984', rule: '#504945', variant: '#83A598', guess: '#FE8019' },
  { id: 'nord', name: 'Nord', bg: '#2E3440', surface: '#3B4252', text: '#ECEFF4', muted: '#D8DEE9', rule: '#4C566A', variant: '#88C0D0', guess: '#D08770' },
]

export const DEFAULT_THEME = 'mocha'

export function applyTheme(id: string): void {
  const theme = THEMES.find((t) => t.id === id) ?? THEMES[0]
  const root = document.documentElement.style
  for (const key of ['bg', 'surface', 'text', 'muted', 'rule', 'variant', 'guess'] as const) {
    root.setProperty(`--${key}`, theme[key])
  }
  document.documentElement.style.colorScheme = ['paper', 'latte'].includes(theme.id) ? 'light' : 'dark'
}
