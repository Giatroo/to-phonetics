import { expect, test } from '@playwright/test'

test.use({ serviceWorkers: 'allow' })

test('the site can be installed as an app and works offline', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)

  const cdp = await context.newCDPSession(page)
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
  // Test browsers run in a private profile, which can't install anything; every other check must pass.
  expect(installabilityErrors.filter((error) => error.errorId !== 'in-incognito')).toEqual([])
  const { errors } = await cdp.send('Page.getAppManifest')
  expect(errors).toEqual([])

  // Load once under the service worker so it saves the page, then go offline.
  await page.reload()
  await page.getByRole('textbox', { name: 'English' }).fill('Hello.')
  await expect(page.locator('.ipa')).toContainText('ˈləʊ')
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('textbox', { name: 'English' }).fill('Hello.')
  await expect(page.locator('.ipa')).toContainText('ˈləʊ')
})

test('both text boxes fit on a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  await page.goto('/')
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  expect(height).toBeLessThanOrEqual(664)
  for (const name of ['English', 'IPA · British']) {
    const box = await page.getByText(name, { exact: true }).boundingBox()
    expect(box!.y + box!.height).toBeLessThan(664)
  }
})

test('on a phone the header keeps Settings on the right and the accent switch in Settings', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  await page.goto('/')
  await expect(page.getByRole('banner').getByRole('group', { name: 'Accent' })).toBeHidden()
  const settings = await page.getByRole('button', { name: 'Settings' }).boundingBox()
  const heading = await page.getByRole('heading', { level: 1 }).boundingBox()
  expect(settings!.x + settings!.width).toBeGreaterThan(390 - 24)
  expect(Math.abs(settings!.y + settings!.height / 2 - (heading!.y + heading!.height / 2))).toBeLessThan(4)

  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'American', exact: true }).click()
  await expect(page.getByText('IPA · American')).toBeVisible()
})
