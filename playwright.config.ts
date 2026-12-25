import { existsSync } from 'node:fs'
import { chromium, defineConfig } from '@playwright/test'

const existing = process.env.E2E_BASE_URL
const baseURL = existing ?? 'http://127.0.0.1:4173'
if (!/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(baseURL)) throw new Error('Use a local Practice server')
const systemChrome = !existsSync(chromium.executablePath()) && existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
const webkit = process.env.WAPAS_TEST_BROWSER === 'webkit'

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pw.ts',
  workers: 1,
  reporter: 'list',
  use: {
    baseURL, viewport: { width: 390, height: 844 },
    ...(webkit ? { browserName: 'webkit' as const } : systemChrome ? { channel: 'chrome' } : {}),
    trace: 'off', video: 'off', screenshot: 'off',
  },
  ...(!existing ? { webServer: {
    command: 'npm run build && npm start',
    env: { PORT: '4173', HOST: '127.0.0.1' },
    url: baseURL + '/api/health',
    reuseExistingServer: false,
  } } : {}),
})
