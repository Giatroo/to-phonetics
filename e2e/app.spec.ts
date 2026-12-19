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
  await page.getByLabel('Theme').selectOption({ label: 'Paper' })
  await page.getByRole('switch', { name: 'Weak forms' }).click()
  await page.getByRole('switch', { name: 'English words above IPA' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('.pair-en').first()).toHaveText('to')
  await expect(page.locator('.pair-ipa').first()).toHaveText('tə')
  await page.reload()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
  await expect(page.getByRole('switch', { name: 'Weak forms' })).toHaveCount(0)
})

test('has no accessibility violations, with settings closed and open', async ({ page }) => {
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
