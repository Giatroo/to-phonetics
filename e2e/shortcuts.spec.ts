import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByLabel('English', { exact: true })).toBeVisible()
})

const american = (page: Page) => page.locator('header').getByRole('button', { name: 'American', exact: true })
const textBox = (page: Page) => page.getByLabel('English', { exact: true })
const settings = (page: Page) => page.getByRole('dialog', { name: 'Settings' })

test(', opens and closes the settings', async ({ page }) => {
  await page.keyboard.press(',')
  await expect(settings(page)).toBeVisible()
  await page.keyboard.press(',')
  await expect(settings(page)).toHaveCount(0)
})

test('t switches accent', async ({ page }) => {
  await expect(american(page)).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('t')
  await expect(american(page)).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('T')
  await expect(american(page)).toHaveAttribute('aria-pressed', 'false')
})

test('i focuses the text box, keys then type, and Escape leaves it', async ({ page }) => {
  await textBox(page).fill('')
  await page.locator('body').click({ position: { x: 5, y: 5 } })
  await page.keyboard.press('i')
  await expect(textBox(page)).toBeFocused()
  await expect(textBox(page)).toHaveValue('')
  await page.keyboard.type('tea, ice')
  await expect(textBox(page)).toHaveValue('tea, ice')
  await expect(american(page)).toHaveAttribute('aria-pressed', 'false')
  await expect(settings(page)).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(textBox(page)).not.toBeFocused()
  await page.keyboard.press('t')
  await expect(american(page)).toHaveAttribute('aria-pressed', 'true')
})

test('Ctrl and Enter on a focused button are left alone', async ({ page }) => {
  await page.keyboard.press('Control+t').catch(() => {})
  await expect(american(page)).toHaveAttribute('aria-pressed', 'false')
  await american(page).focus()
  await page.keyboard.press('Enter')
  await expect(american(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveCount(0)
})

test('e shows English above IPA', async ({ page }) => {
  await textBox(page).fill('to the shop')
  await page.keyboard.press('Escape')
  await page.keyboard.press('e')
  await expect(page.locator('.pair-en').first()).toHaveText('to')
})

test('a shortcut can be changed, swapped, and is remembered', async ({ page }) => {
  await page.keyboard.press(',')
  await page.getByRole('button', { name: 'Change key for Switch British / American' }).click()
  await page.keyboard.press('u')
  await expect(page.getByRole('status').filter({ hasText: /./ })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(settings(page)).toHaveCount(0)

  await page.keyboard.press('t')
  await expect(american(page)).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('u')
  await expect(american(page)).toHaveAttribute('aria-pressed', 'true')

  await page.reload()
  await expect(page.getByLabel('English', { exact: true })).toBeVisible()
  await page.keyboard.press('u')
  await expect(american(page)).toHaveAttribute('aria-pressed', 'false')
  await expect(american(page)).toHaveAttribute('title', 'Switch accent (U)')

  // Taking a key in use swaps the two, and says so.
  await page.keyboard.press(',')
  await page.getByRole('button', { name: 'Change key for Switch British / American' }).click()
  await page.keyboard.press(',')
  await expect(settings(page).getByRole('status')).toContainText('now uses U')
  await expect(settings(page)).toBeVisible()
  await page.keyboard.press('u')
  await expect(settings(page)).toHaveCount(0)

  // Escape cancels a change without closing the settings.
  await page.keyboard.press('u')
  await page.getByRole('button', { name: 'Change key for Clear text' }).click()
  await page.keyboard.press('Escape')
  await expect(settings(page)).toBeVisible()
  await page.getByRole('button', { name: 'Reset shortcuts' }).click()
  await page.keyboard.press('Escape')
  await page.keyboard.press(',')
  await expect(settings(page)).toBeVisible()
})

test('shortcuts can be turned off', async ({ page }) => {
  await page.keyboard.press(',')
  await page.getByRole('switch', { name: 'Use keyboard shortcuts' }).click()
  await page.getByRole('button', { name: 'Close settings', exact: true }).click()
  await page.keyboard.press('t')
  await expect(american(page)).toHaveAttribute('aria-pressed', 'false')
  await expect(page.getByRole('button', { name: 'Settings', exact: true })).toHaveAttribute('title', 'Settings')
})

test('? lists the shortcuts in an accessible dialog', async ({ page }) => {
  await page.keyboard.press('?')
  const help = page.getByRole('dialog', { name: 'Keyboard shortcuts' })
  await expect(help).toBeVisible()
  await expect(help).toHaveAttribute('aria-modal', 'true')
  await expect(help).toContainText('Open or close settings')
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.keyboard.press('t')
  await expect(american(page)).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Escape')
  await expect(help).toHaveCount(0)
})

test('the shortcuts section has no accessibility violations', async ({ page }) => {
  await page.keyboard.press(',')
  await page.getByRole('button', { name: 'Change key for Copy IPA' }).click()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})
