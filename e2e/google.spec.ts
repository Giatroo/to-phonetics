import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const ENDPOINT = 'https://texttospeech.googleapis.com/**'

/** Silence as WAV: browsers go by the content, not the MP3 label. */
function silence(seconds: number): string {
  const size = 8000 * seconds
  const wav = Buffer.alloc(44 + size, 0x80)
  wav.write('RIFF', 0)
  wav.writeUInt32LE(36 + size, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(8000, 24)
  wav.writeUInt32LE(8000, 28)
  wav.writeUInt16LE(1, 32)
  wav.writeUInt16LE(8, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(size, 40)
  return wav.toString('base64')
}

interface Body {
  input: { text: string; customPronunciations?: { pronunciations: { phrase: string; pronunciation: string }[] } }
  voice: { name: string }
}

/** Stand in for Google: accepts only "good-key", and records what it was asked to say. */
async function mockGoogle(page: Page): Promise<Body[]> {
  const requests: Body[] = []
  await page.route(ENDPOINT, async (route) => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 200, headers })
    if (route.request().headers()['x-goog-api-key'] !== 'good-key')
      return route.fulfill({ status: 400, headers, json: { error: { message: 'API key not valid. Please pass a valid API key.' } } })
    requests.push(route.request().postDataJSON() as Body)
    return route.fulfill({ status: 200, headers, json: { audioContent: silence(3) } })
  })
  return requests
}

const openVoice = (page: Page) => page.getByRole('button', { name: 'Settings' }).click()
const play = (page: Page) => page.getByRole('button', { name: 'Play', exact: true })

test('a refused key is explained and not kept', async ({ page }) => {
  await mockGoogle(page)
  await page.goto('/')
  await openVoice(page)
  await page.getByLabel('Google API key').fill('bad-key')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Google refused the key')).toBeVisible()
  await expect(page.getByLabel(/^Voice \(/).locator('option', { hasText: 'Erinome' })).toHaveCount(0)
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('bad-key')
})

test('with a key, Google reads the IPA shown, word by word, and can be removed', async ({ page }) => {
  const requests = await mockGoogle(page)
  await page.goto('/')
  await openVoice(page)
  await page.getByLabel('Google API key').fill('good-key')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Google key saved in this browser')).toBeVisible()
  expect((await new AxeBuilder({ page }).include('.drawer').analyze()).violations).toEqual([])
  await page.getByLabel('Voice (British)').selectOption({ label: 'Google Algenib (male)' })
  await page.reload()

  await page.getByLabel('English', { exact: true }).fill('The river is red. We left.')
  await expect(page.locator('.output')).toContainText('red')
  requests.length = 0
  await play(page).click()
  await expect(page.locator('.is-spoken')).toHaveText('ˈrɪvər')
  await expect(page.locator('.is-spoken')).toHaveText('left')
  await expect(play(page)).toBeVisible()
  await expect(page.locator('.is-spoken')).toHaveCount(0)

  expect(requests.map((r) => r.input.text)).toEqual(['The river is red.', 'We left.'])
  expect(requests[0].voice.name).toBe('en-GB-Chirp3-HD-Algenib')
  expect(requests[0].input.customPronunciations?.pronunciations).toContainEqual({ phrase: 'red', phoneticEncoding: 'PHONETIC_ENCODING_IPA', pronunciation: 'ɹɛd' })

  // Playing it again asks Google for nothing new.
  await play(page).click()
  await expect(page.locator('.is-spoken')).toHaveText('left')
  expect(requests).toHaveLength(2)
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(play(page)).toBeVisible()

  await openVoice(page)
  await page.getByRole('button', { name: 'Remove Google key' }).click()
  await expect(page.getByLabel('Google API key')).toBeVisible()
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('good-key')
})

test('falls back to the browser and says why when Google fails', async ({ page }) => {
  await page.route(ENDPOINT, (route) => route.abort())
  await page.addInitScript(() => localStorage.setItem('to-phonetics:google-key', 'good-key'))
  await page.goto('/')
  await page.getByLabel('English', { exact: true }).fill('Hello.')
  await expect(page.locator('.output')).toContainText('ləʊ')
  await play(page).click()
  await expect(page.getByText('Google’s voices can’t be reached')).toBeVisible()
  await expect(page.getByText('Using a browser voice')).toBeVisible()
})
