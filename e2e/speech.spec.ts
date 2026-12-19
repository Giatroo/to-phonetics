import { expect, test, type Page } from '@playwright/test'

// Headless Chrome has no voices: replace speechSynthesis with a fake the test drives.
async function mockSpeech(page: Page) {
  await page.addInitScript(() => {
    type Fake = { text: string; voice: { name: string } | null; onstart?: () => void; onend?: () => void; onerror?: () => void; onboundary?: (e: { name: string; charIndex: number }) => void }
    const voices = [
      { name: 'Microsoft Hazel - English (United Kingdom)', lang: 'en-GB', localService: true, voiceURI: 'hazel', default: true },
      { name: 'Google UK English Female', lang: 'en-GB', localService: false, voiceURI: 'google-uk', default: false },
      { name: 'Microsoft Sonia Online (Natural) - English (United Kingdom)', lang: 'en-GB', localService: false, voiceURI: 'sonia', default: false },
      { name: 'Google US English', lang: 'en-US', localService: false, voiceURI: 'google-us', default: false },
    ]
    const queue: Fake[] = []
    const spoken: { text: string; voice: string | undefined }[] = []
    let current: Fake | undefined
    const next = () => {
      current = queue.shift()
      current?.onstart?.()
    }
    const synth = Object.assign(new EventTarget(), {
      getVoices: () => voices,
      speak(u: Fake) {
        spoken.push({ text: u.text, voice: u.voice?.name })
        queue.push(u)
        if (!current) next()
      },
      cancel() {
        const dropped = [current, ...queue.splice(0)].filter((u): u is Fake => !!u)
        current = undefined
        for (const u of dropped) u.onerror?.()
      },
    })
    class Utterance {
      text: string
      voice: Fake['voice'] = null
      constructor(text: string) {
        this.text = text
      }
    }
    Object.defineProperty(globalThis, 'speechSynthesis', { value: synth, configurable: true })
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', { value: Utterance, configurable: true })
    Object.assign(globalThis, {
      fakeSpeech: {
        spoken,
        boundary: (charIndex: number) => current?.onboundary?.({ name: 'word', charIndex }),
        finish: () => {
          const u = current
          u?.onend?.()
          next()
        },
      },
    })
  })
}

type FakeSpeech = { spoken: { text: string; voice?: string }[]; boundary: (i: number) => void; finish: () => void }
const fake = (page: Page, fn: (s: FakeSpeech) => unknown) =>
  page.evaluate(`(${fn.toString()})(window.fakeSpeech)`)

test.beforeEach(async ({ page }) => {
  await mockSpeech(page)
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('reads aloud with the most natural voice, highlighting the word being spoken', async ({ page }) => {
  await page.getByLabel('English', { exact: true }).fill('I read it. Then we left.')
  await expect(page.locator('.output')).toHaveText('aɪ riːd ɪt. ðen wiː left.')
  await page.getByRole('button', { name: 'Play', exact: true }).click()

  expect(await fake(page, (s) => s.spoken)).toEqual([
    { text: 'I read it.', voice: 'Microsoft Sonia Online (Natural) - English (United Kingdom)' },
    { text: 'Then we left.', voice: 'Microsoft Sonia Online (Natural) - English (United Kingdom)' },
  ])

  // A voice that reports words does so at once: the sentence isn't lit up meanwhile.
  await page.waitForTimeout(300)
  await expect(page.locator('.is-spoken-sentence')).toHaveCount(0)
  // A voice that reports no words gets the sentence faintly highlighted, after a second.
  await expect(page.locator('.is-spoken-sentence')).toHaveText(['aɪ', 'riːd', 'ɪt'])
  await fake(page, (s) => s.boundary(2))
  await expect(page.locator('.is-spoken')).toHaveText('riːd')
  await expect(page.locator('.is-spoken-sentence')).toHaveCount(0)

  await fake(page, (s) => s.finish())
  await fake(page, (s) => s.boundary(5))
  await expect(page.locator('.is-spoken')).toHaveText('wiː')

  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(page.locator('.is-spoken, .is-spoken-sentence')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
})

test('highlights only the IPA when English is shown above, and clears when reading ends', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'English words above IPA' }).click()
  await page.keyboard.press('Escape')
  await page.getByLabel('English', { exact: true }).fill('Far away')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await fake(page, (s) => s.boundary(4))
  await expect(page.locator('.pair-ipa .is-spoken')).toHaveText('əˈweɪ')
  await expect(page.locator('.pair-en.is-spoken')).toHaveCount(0)
  await fake(page, (s) => s.finish())
  await expect(page.locator('.is-spoken, .is-spoken-sentence')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
})

test('a chosen voice is used and remembered', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings' }).click()
  const select = page.getByLabel('Voice (British)')
  await expect(select.locator('option')).toHaveText([
    'Automatic (best available)',
    'Microsoft Sonia Online (Natural) - English (United Kingdom)',
    'Google UK English Female',
    'Microsoft Hazel - English (United Kingdom)',
  ])
  await select.selectOption({ label: 'Google UK English Female' })
  await page.reload()
  await page.getByLabel('English', { exact: true }).fill('Hello.')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  expect(await fake(page, (s) => s.spoken.at(-1)?.voice)).toBe('Google UK English Female')
})

test('says the pronunciation picked and an intrusive r', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('switch', { name: 'Intrusive r' }).click()
  await page.keyboard.press('Escape')
  await page.getByLabel('English', { exact: true }).fill('I read your idea and law and order.')
  await page.locator('.w-variant', { hasText: 'riːd' }).click()
  await page.getByRole('button', { name: 'red', exact: true }).click()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  expect(await fake(page, (s) => s.spoken.at(-1)?.text)).toBe('I red your idear and lawr and order.')
})
