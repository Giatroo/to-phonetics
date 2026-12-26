import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

const output = (page: import('@playwright/test').Page) => page.locator('.output')

test('transcribes text in both accents', async ({ page }) => {
  await page.getByLabel('English', { exact: true }).fill('far away')
  await expect(output(page)).toHaveText('fɑːr əˈweɪ')
  await page.getByRole('button', { name: 'American' }).click()
  await expect(output(page)).toHaveText('fɑr əˈweɪ')
})

test('picks another pronunciation for a word', async ({ page }) => {
  await page.getByLabel('English', { exact: true }).fill('I read it')
  await page.getByRole('button', { name: 'riːd' }).click()
  await page.getByRole('button', { name: 'red' }).click()
  await expect(output(page)).toHaveText('aɪ red ɪt')
})

test('lets the sentence choose a pronunciation, unless turned off', async ({ page }) => {
  await page.getByLabel('English', { exact: true }).fill('I object to it. I read it yesterday.')
  await expect(output(page)).toContainText('əbˈdʒekt')
  await expect(output(page)).toContainText('red')
  await expect(page.getByRole('button', { name: 'red' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'Use sentence context' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'riːd' })).toBeVisible()
})

test('guesses words missing from the dictionary', async ({ page }) => {
  await page.getByLabel('English', { exact: true }).fill('quizzified')
  await expect(page.locator('.w-guess')).toHaveText('ˈkwɪzɪfaɪd', { timeout: 30_000 })
})

test('settings change theme and options, and are remembered', async ({ page }) => {
  await page.getByLabel('English', { exact: true }).fill('to the shop')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('combobox', { name: /Theme/ }).click()
  await page.getByRole('option', { name: 'Catppuccin Mocha' }).click()
  await page.getByRole('switch', { name: 'Weak forms' }).click()
  await page.getByRole('switch', { name: 'English words above IPA' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('.pair-en').first()).toHaveText('to')
  await expect(page.locator('.pair-ipa').first()).toHaveText('tə')
  await page.reload()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await expect(page.getByRole('switch', { name: 'Weak forms' })).toHaveCount(0)
})

test('starts in the Paper theme', async ({ page }) => {
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await expect(page.locator('html')).toHaveCSS('--bg', '#FAFAF8')
})

test('font settings change the fonts and text, and are remembered', async ({ page }) => {
  await page.getByLabel('English', { exact: true }).fill('far away')
  const textarea = page.getByLabel('English', { exact: true })
  const ipa = page.locator('.output .ipa')
  await expect(page.locator('body')).toHaveCSS('font-family', /Lexend/)
  await expect(textarea).toHaveCSS('font-family', /Nunito/)
  await expect(ipa).toHaveCSS('font-family', /Inter/)
  await expect(textarea).toHaveCSS('font-size', '19px')

  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('Interface', { exact: true }).selectOption('atkinson')
  await page.getByLabel('English text', { exact: true }).selectOption('literata')
  await page.getByLabel('IPA', { exact: true }).selectOption('doulos')
  // Fonts that lack IPA symbols are not offered for the IPA box.
  await expect(page.getByLabel('IPA', { exact: true }).locator('option', { hasText: 'Nunito' })).toHaveCount(0)
  await page.getByLabel('English text size', { exact: true }).fill('28')
  await page.getByLabel('IPA size', { exact: true }).fill('32')
  await page.getByLabel('Letter spacing', { exact: true }).fill('2.5')
  // The buttons and arrow keys step the value.
  await page.getByRole('button', { name: 'Increase word spacing' }).click()
  await page.getByLabel('Word spacing', { exact: true }).press('ArrowUp')
  await expect(page.getByLabel('Word spacing', { exact: true })).toHaveValue('2')
  // A typed value outside the range is brought back into it.
  await page.getByLabel('Line height', { exact: true }).fill('900')
  await page.getByLabel('Line height', { exact: true }).press('Enter')
  await expect(page.getByLabel('Line height', { exact: true })).toHaveValue('3')
  // Doulos and Literata have one width.
  await expect(page.getByLabel('Width', { exact: true })).toBeDisabled()
  await page.keyboard.press('Escape')

  await expect(page.locator('body')).toHaveCSS('font-family', /Atkinson/)
  await expect(textarea).toHaveCSS('font-family', /Literata/)
  await expect(ipa).toHaveCSS('font-family', /Doulos SIL/)
  await expect(textarea).toHaveCSS('font-size', '28px')
  await expect(ipa).toHaveCSS('font-size', '32px')
  await expect(ipa).toHaveCSS('letter-spacing', '2.5px')
  await expect(ipa).toHaveCSS('word-spacing', '2px')

  await page.reload()
  await expect(page.getByLabel('English', { exact: true })).toHaveCSS('font-family', /Literata/)
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Reset fonts' }).click()
  await expect(page.getByLabel('Interface', { exact: true })).toHaveValue('lexend')
  await expect(page.getByRole('button', { name: 'Reset fonts' })).toBeDisabled()
})

test('connected speech shows only the options for the chosen accent', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByRole('switch', { name: 'Linking r' })).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Flapping' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Settings' })).toHaveCount(0)
  await page.getByRole('button', { name: 'American', exact: true }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByRole('switch', { name: 'Flapping' })).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Linking r' })).toHaveCount(0)
  await expect(page.getByRole('switch', { name: 'Weak forms' })).toBeVisible()
})

test('starts with an empty text box and shows the logo beside the name', async ({ page }) => {
  await expect(page.getByLabel('English', { exact: true })).toHaveValue('')
  await expect(page.locator('.wordmark .logo')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('/tə fəˈnetɪks/')
})

test('settings: accent at the top, sections in order, folding is remembered', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings' }).click()
  const drawer = page.getByRole('dialog', { name: 'Settings' })
  await expect(drawer.locator('summary')).toHaveText(['Display', 'Connected speech', 'Reading speed', 'Voice', 'Theme', 'Fonts', 'Keyboard shortcuts'])
  await drawer.getByRole('button', { name: 'American', exact: true }).click()
  await expect(drawer.getByRole('switch', { name: 'Flapping' })).toBeVisible()

  await drawer.locator('summary', { hasText: 'Fonts' }).click()
  await expect(drawer.getByLabel('Interface', { exact: true })).toBeHidden()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('to-phonetics:settings'))).toContain('"folded":["fonts"]')
  await page.reload()
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByLabel('Interface', { exact: true })).toBeHidden()
  await expect(page.getByRole('button', { name: 'American', pressed: true }).first()).toBeVisible()
  await page.locator('summary', { hasText: 'Fonts' }).press('Enter')
  await expect(page.getByLabel('Interface', { exact: true })).toBeVisible()
})

test('reset all settings asks first, then restores the defaults', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'Weak forms' }).click()
  await page.getByLabel('Interface', { exact: true }).selectOption('inter')
  await page.getByRole('button', { name: 'Reset all settings' }).click()
  const confirm = page.getByRole('alertdialog', { name: 'Reset all settings?' })
  await expect(confirm).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  // Escape and Cancel keep everything, and leave the settings open.
  await page.keyboard.press('Escape')
  await expect(confirm).toHaveCount(0)
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible()
  await expect(page.getByRole('switch', { name: 'Weak forms' })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Reset all settings' }).click()
  await confirm.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByLabel('Interface', { exact: true })).toHaveValue('inter')

  await page.getByRole('button', { name: 'Reset all settings' }).click()
  await confirm.getByRole('button', { name: 'Reset everything' }).click()
  await expect(page.getByRole('switch', { name: 'Weak forms' })).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByLabel('Interface', { exact: true })).toHaveValue('lexend')
})

test('has no accessibility violations, with settings closed and open', async ({ page }) => {
  await page.getByLabel('English', { exact: true }).fill('far away')
  await expect(output(page)).not.toBeEmpty()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Settings' }).click()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('settings drawer slides out before unmounting and returns focus', async ({ page }) => {
  const settings = page.getByRole('button', { name: 'Settings' })
  await settings.click()
  const dialog = page.getByRole('dialog', { name: 'Settings' })
  await expect(dialog).toBeVisible()
  await expect(page.getByRole('button', { name: 'Close settings', exact: true })).toBeFocused()
  await page.keyboard.press('Escape')
  // While sliding out it is inert: gone from the accessibility tree, then from the DOM.
  await expect(dialog).toHaveCount(0)
  await expect(page.locator('.drawer')).toHaveCount(0)
  await expect(settings).toBeFocused()

  await settings.click()
  await page.locator('.scrim').click({ position: { x: 10, y: 10 } })
  await expect(page.locator('.drawer')).toHaveCount(0)
  await settings.click()
  await page.getByRole('button', { name: 'Close settings', exact: true }).click()
  await expect(page.locator('.drawer')).toHaveCount(0)
  await expect(settings).toBeFocused()
})

test('copies the English text or the IPA', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText())
  const copyEnglish = page.getByRole('button', { name: 'Copy English' })
  await expect(copyEnglish).toBeDisabled()
  await page.getByLabel('English', { exact: true }).fill('Far away.\nToday?')
  await copyEnglish.click()
  await expect(page.getByRole('status')).toHaveText('Copied')
  expect(await clipboard()).toBe('Far away.\nToday?')
  await page.getByRole('button', { name: 'Copy IPA' }).click()
  await expect.poll(clipboard).toContain('əˈweɪ')
})

test('clearing the text can be undone', async ({ page }) => {
  await page.goto('/')
  const box = page.getByLabel('English', { exact: true })
  await box.fill('Keep this text.')
  await page.getByRole('button', { name: 'Clear text' }).click()
  await expect(box).toHaveValue('')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(box).toHaveValue('Keep this text.')
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0)
})

test('English above IPA keeps linking marks, and selecting copies only the IPA', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'English words above IPA' }).click()
  await page.getByRole('switch', { name: 'Word linking marks' }).click()
  await page.keyboard.press('Escape')
  await page.getByLabel('English', { exact: true }).fill('an apple')
  await expect(page.locator('.pair-ipa').first()).toHaveText(/^[æə]n‿$/)
  await expect(page.locator('.pair-en').first()).toHaveCSS('user-select', 'none')
  const copied = await page.locator('.ipa-interlinear').evaluate((el) => {
    window.getSelection()!.selectAllChildren(el)
    let text = ''
    const onCopy = (e: ClipboardEvent) => (text = e.clipboardData!.getData('text/plain'))
    document.addEventListener('copy', onCopy)
    document.execCommand('copy')
    document.removeEventListener('copy', onCopy)
    return text
  })
  expect(copied).toMatch(/^[æə]n‿ ˈæpəl$/)
})

test('reading speed slider beside Play, with + and - keys', async ({ page }) => {
  await page.goto('/')
  const slider = page.locator('.panel-foot .speed input')
  await expect(slider).toHaveAttribute('aria-valuetext', '1×')
  await page.locator('body').click({ position: { x: 5, y: 5 } })
  await page.keyboard.press('+')
  await expect(slider).toHaveAttribute('aria-valuetext', '1.25×')
  await page.keyboard.press('+')
  await page.keyboard.press('+')
  await expect(slider).toHaveAttribute('aria-valuetext', '1.5×')
  for (let i = 0; i < 5; i++) await page.keyboard.press('-')
  await expect(slider).toHaveAttribute('aria-valuetext', '0.5×')
  await expect(page.locator('.panel-foot .speed-value')).toHaveText('0.5×')
})

test('theme picker shows colour previews and works from the keyboard', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  const picker = page.getByRole('combobox', { name: /Theme/ })
  await picker.click()
  await expect(page.getByRole('listbox').getByRole('option')).toHaveCount(18)
  await expect(page.locator('.theme-option .swatch').first()).toBeVisible()
  // Escape closes the list but leaves settings open.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible()
  await picker.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('d')
  await page.keyboard.press('Enter')
  await expect(picker).toContainText('Dracula')
  await expect(page.locator('html')).toHaveCSS('--bg', '#282A36')
  // The phone's system bars follow the theme.
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#282A36')
})

test('settings keep a link to the projects homepage in view at the bottom', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  const drawer = page.getByRole('dialog', { name: 'Settings' })
  await drawer.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
  const home = drawer.getByRole('link', { name: 'All projects' })
  await expect(home).toHaveAttribute('href', 'https://giatroo.github.io/')
  const gap = () => home.evaluate((el) => Math.round(window.innerHeight - el.getBoundingClientRect().bottom))
  expect(await gap()).toBe(0)
  await drawer.evaluate((el) => el.scrollTo(0, el.scrollHeight))
  expect(await gap()).toBe(0)
  await expect(drawer.getByRole('button', { name: 'Reset all settings' })).toBeInViewport({ ratio: 1 })
})
