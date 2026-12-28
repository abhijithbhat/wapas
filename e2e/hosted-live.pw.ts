import { expect, test, type Browser, type Page } from '@playwright/test'
import { createServer } from 'node:http'
import express from 'express'
import { hostedLive } from '../src/server/hosted-live.ts'
import { serverSettings } from '../src/server/hosting.ts'
import { practice } from '../src/server/practice.ts'
import { deferred, wav } from '../tests/wav.ts'
import { microphone } from './microphone.ts'
import { ask } from './pair.ts'
import { translationCopy } from '../src/client/translation-copy.ts'
import { questionCopy } from '../src/client/question-copy.ts'

const t = translationCopy['en-IN']
const mic = questionCopy['en-IN']
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

// Production client on loopback. The Render configuration and provider are injected
// only in this test process. Neither account credentials nor a device mic are used.
async function room(page: Page, browser: Browser, send: typeof fetch, run: (family: Page, tick: (ms: number) => void) => Promise<void>) {
  const context = await browser.newContext({ viewport: { width: 320, height: 780 } })
  const family = await context.newPage()
  let time = Date.now()
  const now = () => time
  const app = express()
  const http = createServer(app)
  const origin = 'https://example.onrender.com'
  const env = { RENDER: 'true', RENDER_EXTERNAL_URL: origin, NODE_ENV: 'production', WAPAS_HOSTED_LIVE: origin,
    WAPAS_OWNER_TOKEN: 'a'.repeat(64), SARVAM_API_KEY: 'fixture-only' }
  const host = hostedLive(serverSettings(env, false), env, send, now)
  const { io } = practice(app, http, now, undefined, undefined, undefined, false, host)
  app.use(express.static('dist/client'))
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
  try {
    const address = http.address()
    if (!address || typeof address === 'string') throw new Error()
    await microphone(family)
    await page.goto('http://127.0.0.1:' + address.port)
    await button(page, 'Create room').click()
    const link = page.getByRole('textbox', { name: 'Family link' })
    const old = await link.inputValue()
    await page.getByText('Owner · Invite to Live').click()
    await page.getByLabel('Owner token').fill(env.WAPAS_OWNER_TOKEN)
    await button(page, 'Create Live invitation').click()
    await expect(link).toHaveValue(/#live=/)
    expect(await link.inputValue()).not.toContain(old.split('=')[1])
    expect(await page.evaluate(() => JSON.stringify([sessionStorage, localStorage, location.href]))).not.toContain(env.WAPAS_OWNER_TOKEN)
    await family.goto(await link.inputValue())
    await family.getByRole('checkbox').check()
    await button(family, 'Join as family').click()
    await expect(page.locator('.live-panel code')).toBeVisible()
    await expect(family.locator('.live-panel code')).toHaveText(await page.locator('.live-panel code').innerText())
    await expect(button(page, 'Activate Live')).toBeDisabled()
    await expect(button(family, 'Activate Live')).toHaveCount(0)
    await page.locator('.live-panel input').check()
    await button(page, 'Activate Live').click()
    for (const tab of [page, family]) {
      await expect(tab.locator('.mode.live')).toBeVisible()
      await expect(tab.locator('.presence')).toHaveText('Connected')
      expect(await tab.locator('.presence').evaluate(el => el.clientHeight < 36 &&
        document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    await button(family, t.allow).click()
    await run(family, ms => { time += ms })
  } finally {
    await context.close()
    await io.close()
  }
}

async function record(page: Page, manual = false) {
  await button(page, mic.voice).click()
  if (manual) {
    await page.getByLabel('Detect language automatically').uncheck()
    await page.locator('.mic select').selectOption('hi-IN')
  }
  await page.getByLabel(mic.consent).check()
  await button(page, mic.start).click()
  await expect(page.getByText(mic.recording, { exact: true })).toBeVisible()
  await button(page, mic.stop).click()
  await expect(button(page, mic.listen)).toBeVisible()
  await expect(button(page, mic.example)).toHaveCount(0)
  await button(page, mic.transcribe).click()
}

async function choose(page: Page, target: 'reading' | 'spoken') {
  const panel = page.locator('.translation.' + target)
  await panel.locator('.language-toggle').click()
  await panel.getByRole('button', { name: target === 'reading' ? 'తెలుగు' : 'हिन्दी', exact: true }).click()
}

test('hosted Live fixture · Hindi speech, Telugu reading, Kannada reply, approved Hindi audio twice', async ({ page, browser }) => {
  test.setTimeout(65_000)
  const examples = [
    ['मैं कल आ रही हूँ।', 'నేను రేపు వస్తున్నాను.', 'ನಾನು ಕಾಯುತ್ತೇನೆ.', 'मैं इंतज़ार करूँगा।'],
    ['मेरी किताब कहाँ है?', 'నా పుస్తకం ఎక్కడ ఉంది?', 'ಮೇಜಿನ ಮೇಲೆ ಇದೆ.', 'मेज़ पर है।'],
  ] as const
  const calls: unknown[] = []
  let index = 0
  await room(page, browser, async (url, init) => {
    const [question, reading, , reply] = examples[index]!
    if (init?.body instanceof FormData) {
      const body = init.body
      calls.push([body.get('model'), body.get('language_code'), body.get('mode'), (body.get('file') as File).type])
      return Response.json({ language_code: 'hi-IN', transcript: question + '…' })
    }
    const body = JSON.parse(String(init?.body))
    if (String(url).endsWith('/translate')) {
      calls.push([body.model, body.input, body.source_language_code, body.target_language_code])
      return Response.json({ source_language_code: body.source_language_code,
        translated_text: body.target_language_code === 'te-IN' ? reading : reply })
    }
    calls.push([body.model, body.text, body.language_code, body.speaker])
    return Response.json({ audios: [wav(44100)] })
  }, async (family, tick) => {
    for (const [question, reading, draft, reply] of examples) {
      await record(family, index > 0)
      await expect(family.locator('#question')).toHaveValue(question + '…')
      await expect(family.locator('.ask-panel select')).toHaveValue('hi-IN')
      await expect(page.getByText(question + '…', { exact: true })).toHaveCount(0)
      await family.locator('#question').fill(question)
      await button(family, 'Send question').click()
      if (index) await button(page, 'Reply to this').click()
      await expect(page.locator('.source h2')).toHaveText(question)
      await choose(page, 'reading')
      await expect(page.getByLabel(t.note)).toHaveValue(reading)
      await expect(page.locator('.source h2')).toHaveText(question)
      await page.locator('article.compose select').selectOption('kn-IN')
      await page.locator('#draft').fill(draft)
      await expect(page.locator('.spoken .language-toggle')).toContainText('Send in')
      await choose(page, 'spoken')
      await button(page, t.translate).click()
      await expect(page.getByLabel(t.preview)).toHaveValue(reply)
      await expect(button(page, 'Speak')).toBeDisabled()
      await button(page, 'Change voice').click()
      await button(page, 'Kavya').click()
      await expect(page.getByLabel(t.preview)).toHaveValue(reply)
      const exact = reply.replace('।', '!')
      await page.getByLabel(t.preview).fill(exact)
      await expect(family.getByText(exact)).toHaveCount(0)
      for (const check of await page.locator('.verification input').all()) await check.check()
      await button(page, 'Speak').click()
      await expect(family.locator('#to-play')).toHaveText(exact)
      await button(family, 'Play').click()
      await button(family, 'Stop audio').click()
      await button(family, 'Replay').click()
      await expect(button(family, 'Stop audio')).toBeVisible()
      await expect(button(family, 'Replay')).toBeVisible()
      expect(calls.slice(index * 4)).toEqual([
        ['saaras:v4', index ? 'hi-IN' : 'unknown', 'codemix', 'audio/wav'],
        ['sarvam-translate:v1', question, 'hi-IN', 'te-IN'],
        ['sarvam-translate:v1', draft, 'kn-IN', 'hi-IN'],
        ['bulbul:v4-flash', exact, 'hi-IN', 'kavya_hi_conversational'],
      ])
      await expect(family.locator('.pair blockquote').filter({ hasText: exact })).toHaveCount(1)
      tick(12_000)
      index++
    }
    await expect(page.locator('.live-panel small')).toContainText('8/10')
    await button(family, 'New question').click()
    await expect(button(family, 'Replay')).toHaveCount(0)
    await button(family, 'Stop Live').click()
    await expect(page.locator('.mode.live')).toHaveCount(0)
    await expect(button(family, 'Stop Live')).toHaveCount(0)
    expect(calls).toHaveLength(8)
  })
})

test('hosted Live fixture · cancel recognition, interrupt reading and fail closed on provider error', async ({ page, browser }) => {
  const clip = deferred<Response>()
  const reading = deferred<Response>()
  let count = 0
  await room(page, browser, async () => {
    count++
    return count === 1 ? clip.promise : count === 2 ? reading.promise : new Response('', { status: 503 })
  }, async family => {
    await record(family)
    await expect.poll(() => count).toBe(1)
    await button(family, 'Cancel').click()
    clip.resolve(Response.json({ transcript: 'निजी', language_code: 'hi-IN' }))
    await ask(family, 'मैं कल आ रही हूँ।')
    await expect(page.locator('.source h2')).toHaveAttribute('lang', 'hi-IN')
    await choose(page, 'reading')
    await expect.poll(() => count).toBe(2)
    await ask(family, 'Where is the bus?')
    reading.resolve(Response.json({ translated_text: 'నేను రేపు వస్తున్నాను.', source_language_code: 'hi-IN' }))
    await page.locator('article').filter({ hasText: 'Where is the bus?' }).getByRole('button', { name: 'Reply to this' }).click()
    await expect(page.locator('.source h2')).toHaveText('Where is the bus?')
    await expect(page.getByLabel(t.note)).toHaveCount(0)
    await choose(page, 'reading')
    await expect(page.locator('.mode.live')).toHaveCount(0)
    await expect(page.locator('.source h2')).toHaveText('Where is the bus?')
    await expect(page.getByText('निजी')).toHaveCount(0)
    expect(count).toBe(3)
  })
})

test('hosted retry stays on the confirmed question and Stop Live cancels pending speech', async ({ page, browser }) => {
  const result = deferred<Response>()
  const clip = deferred<Response>()
  let calls = 0
  let stopped = false
  await room(page, browser, async (url, init) => {
    calls++
    if (String(url).endsWith('/translate')) {
      if (calls === 1) return result.promise
      return Response.json({ translated_text: 'రైలు ఎక్కడ ఉంది?', source_language_code: 'en-IN' })
    }
    init?.signal?.addEventListener('abort', () => { stopped = true })
    return clip.promise
  }, async family => {
    await ask(family, 'Where is the train?')
    await choose(page, 'reading')
    await expect(page.getByText(t.loading)).toBeVisible()
    result.resolve(Response.json({ translated_text: 'wrong script', source_language_code: 'en-IN' }))
    await expect(page.getByText(t.unavailable)).toBeVisible()
    await button(page, 'Retry').click()
    await expect(page.getByLabel(t.note)).toHaveValue('రైలు ఎక్కడ ఉంది?')
    await button(page, 'Original').click()
    await expect(page.getByLabel(t.note)).toHaveCount(0)
    await page.locator('#draft').fill('At the station.')
    await button(page, 'Speak').click()
    await expect.poll(() => calls).toBe(3)
    await button(page, 'Stop Live').click()
    await expect.poll(() => stopped).toBe(true)
    clip.resolve(Response.json({ audios: [wav()] }))
    await expect(family.locator('.mode.live')).toHaveCount(0)
    await expect(button(family, 'Play')).toHaveCount(0)
    await expect(family.getByText('At the station.')).toHaveCount(0)
    await expect(page.locator('#draft')).toHaveValue('At the station.')
    await button(page, 'Send text').click()
    await expect(family.locator('.pair blockquote')).toHaveText('At the station.')
    expect(calls).toBe(3)
  })
})
