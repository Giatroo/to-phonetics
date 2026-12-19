import { defineConfig, devices } from '@playwright/test'

// PORT lets several copies of the suite run side by side.
const port = Number(process.env.PORT ?? 4173)

export default defineConfig({
  testDir: 'e2e',
  use: {
    baseURL: `http://localhost:${port}`,
    // Set CHROME_PATH to use an installed Chrome instead of Playwright's own browser.
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
    // The offline service worker would cache between reloads; e2e/install.spec.ts turns it back on.
    serviceWorkers: 'block',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
