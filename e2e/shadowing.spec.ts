import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const TEXT = 'Rock & roll?\n100% fun.'
const LINK = `https://giatroo.github.io/shadowing/#text=${encodeURIComponent(TEXT)}`

test.beforeEach(async ({ page, context }) => {
  // The tests check what is sent, not the other site.
  await context.route('https://giatroo.github.io/**', (route) => route.fulfill({ contentType: 'text/html', body: 'Shadowing' }))
  await page.goto('/')
})

test('opens the text in Shadowing, in a new tab', async ({ page }) => {
  const link = page.getByRole('link', { name: 'Send to Shadowing' })
  await expect(link).toHaveCount(0)
  await page.getByLabel('English', { exact: true }).fill(TEXT)
  const opened = page.waitForEvent('popup')
  await link.click()
  await expect(await opened).toHaveURL(LINK)
  await expect(page.getByLabel('English', { exact: true })).toHaveValue(TEXT)
})

test('opens the text with a shortcut', async ({ page, context }) => {
  await page.getByLabel('English', { exact: true }).fill(TEXT)
  await page.keyboard.press('Escape')
  const opened = context.waitForEvent('page')
  await page.keyboard.press('s')
  await expect(await opened).toHaveURL(LINK)
})

test('fits a small phone and stays accessible', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.getByLabel('English', { exact: true }).fill(TEXT)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByLabel('English', { exact: true }).fill('a'.repeat(5000))
  await expect(page.getByRole('link', { name: 'Send to Shadowing' })).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Clear text' })).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
