// Local development command only. No browser or public route can start Live.
import { existsSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { chromium } from '@playwright/test'
import express from 'express'
import { Gateway, liveLifetime } from '../../src/server/gateway.ts'
import { readKey } from '../../src/server/credential.ts'
import { thresholds } from '../../src/server/prism.ts'
import { practice } from '../../src/server/practice.ts'
import { serverSettings, trustedHost } from '../../src/server/hosting.ts'
import { button, capture, cue, monitor, recorderPolicy } from './capture.ts'
import { metered } from './limits.ts'
import { childEnv, preflight, render } from './render.ts'

const target = join(homedir(), 'Desktop', 'Wapas-Demo-Exports')
let step = 'preflight'

async function main() {
  process.umask(0o077)
  const settings = serverSettings(process.env, true)
  if (!process.stdin.isTTY || !process.stdout.isTTY || settings.host !== '127.0.0.1' ||
      process.env.DEBUG || process.env.NODE_DEBUG || process.env.WAPAS_PERSONAL_VOICE) {
    throw new Error('Local interactive recording only')
  }
  preflight(target, true)
  const usage = join(target, 'Wapas-Live-Usage.txt')
  if (existsSync(usage)) throw new Error('Review prior usage before a new run')
  console.log('Wapas · owner only · two private Chrome windows · five minutes of Live')
  console.log('Verify at least 105 existing credits in Indus. Protect 100. No competing usage, top-ups or billing.')
  console.log('At most five attempts and five estimated credits, including failures. Do not restart to retry.')
  console.log('Only your microphone and fictional lines. Transcribe sends audio. Translate, suggestions and Speak use credits.')
  console.log('The edit includes selected app screens and the played stock voice. No microphone audio. Ctrl+C stops.')
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  try {
    if (await terminal.question('Type verified-5 only after checking the allowance and agreeing to this recording, or Enter to cancel. ') !== 'verified-5') {
      console.log('Cancelled in Practice.')
      return
    }
    // The terminal owns this single grant throughout the recording.
    const app = express()
    app.disable('x-powered-by')
    app.use((req, res, next) => {
      if (!trustedHost(req)) return void res.sendStatus(403)
      res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': recorderPolicy })
      next()
    })
    const http = createServer(app)
    const measurements: string[] = []
    let complete = false
    const gateway = new Gateway(() => readKey(true), metered(fetch, row => {
      const line = [row.product, row.status ?? 'No response', row.ms, 'ms to headers'].join(' ')
      measurements.push(line)
      console.log(line)
    }), Date.now, thresholds(process.env))
    const { io, operator } = practice(app, http, Date.now, gateway, undefined, undefined, true)
    app.use(express.static('dist/client', { redirect: false }))
    app.use((_req, res) => { res.sendStatus(404) })
    step = 'Chrome and loopback'
    const browser = await chromium.launch({ channel: 'chrome', headless: false, env: childEnv })
    const stop = () => {
      operator('off')
      void browser.close()
    }
    const controls = (line: string) => {
      if (line.trim() === 'off') stop()
      if (line.trim() === 'status') console.log(operator('status'))
    }
    terminal.on('line', controls)
    terminal.on('SIGINT', stop)
    terminal.on('close', stop)
    try {
      await new Promise<void>((resolve, reject) => {
        http.once('error', reject)
        http.listen(0, '127.0.0.1', resolve)
      })
      const address = http.address()
      if (!address || typeof address === 'string') throw new Error('No loopback')
      const origin = 'http://127.0.0.1:' + address.port
      const open = async () => {
        const page = await browser.newPage({ viewport: { width: 520, height: 720 }, deviceScaleFactor: 2,
          locale: 'en-IN', serviceWorkers: 'block', reducedMotion: 'reduce' })
        page.setDefaultTimeout(95_000)
        await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
        return page
      }
      const p = await open()
      const f = await open()
      const playback = monitor(f)
      step = 'family opt-in'
      await p.goto(origin)
      await button(p, 'Create room').click()
      const link = await p.getByRole('textbox', { name: 'Family link' }).inputValue()
      if (!link.startsWith(origin + '/#')) throw new Error('Invalid pairing')
      await f.goto(link)
      await cue(f, 'Family · If you agree to stock voice playback, check the box and Join as family. Close to decline.')
      await button(f, 'New question').waitFor()
      step = 'local operator activation'
      const code = await p.locator('.operator code').textContent({ timeout: 4000 })
      if (!code || !/^[0-9a-f]{12}$/.test(code) || !operator('demo ' + code + ' verified-5').startsWith('Live')) {
        throw new Error('Activation unavailable')
      }
      console.log('Follow the green recorder prompts. Type status for totals or off to stop.')
      step = 'Live capture'
      const deadline = setTimeout(stop, liveLifetime)
      const take = await capture(p, f, playback, () => {
        operator('off')
        clearTimeout(deadline)
        step = 'Practice listener check'
      }).finally(() => clearTimeout(deadline))
      await Promise.all([p.close(), f.close()])
      step = 'local export'
      console.log('Live off. Encoding and checking the local edits…')
      try { await render(browser, take, target, true) }
      finally { take.pcm.fill(0) }
      complete = true
      console.log('Verified both MP4s, English subtitles and thumbnail in ~/Desktop/Wapas-Demo-Exports/.')
    } finally {
      operator('off')
      const totals = operator('status')
      console.log(totals)
      console.log('Reconcile actual account usage privately in Indus.')
      await browser.close()
      await io.close()
      if (gateway.status.attempts) {
        const summary = [complete ? 'Export verified' : 'Stopped during ' + step, ...measurements,
          totals, 'HTTP status alone does not confirm usable output. Actual billing requires Indus.']
        try { writeFileSync(usage, summary.join('\n') + '\n', { flag: 'wx', mode: 0o600 }) }
        catch { console.log('Usage file unavailable. Keep the totals above.') }
      }
    }
  } finally { terminal.close() }
}

main().catch(() => {
  // Playwright and network errors can include URLs or user text.
  console.error('Stopped during ' + step + '. No automatic retry. See docs/LIVE-DEMO.md.')
  process.exitCode = 1
})
