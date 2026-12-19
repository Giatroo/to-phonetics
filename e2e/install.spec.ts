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
