import { expect, test, type Page } from '@playwright/test'
import { ask, pair } from './pair.ts'
import { copy } from '../src/client/copy.ts'
import { languages, htmlLang } from '../src/languages.ts'
import { familyLocales } from './fixtures.ts'
import { questionCopy } from '../src/client/question-copy.ts'
import { questionWave } from '../src/question-audio.ts'
import { chat, prism } from '../tests/ideas.ts'
import { lines, metered, type Measurement } from '../scripts/demo/limits.ts'
import { render } from '../scripts/demo/render.ts'
import { capture, monitor, stages } from '../scripts/demo/capture.ts'
import { wav } from '../tests/wav.ts'

const en = questionCopy['en-IN']
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const text = (page: Page) => page.locator('textarea')

// Never use a real input device. The native case creates a disconnected
// Web Audio destination to exercise actual encoding and decoding in each engine.
async function microphone(page: Page, mode: 'native' | 'stub' | 'denied' | 'unsupported' | 'empty' | 'delayed' = 'stub') {
  await page.addInitScript(({ mode, bytes }) => {
    const log = () => document.documentElement.dataset
    window.addEventListener('pointerdown', e => { log().pointer = String(e.pointerId) }, true)
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: {
      getUserMedia: async () => {
        log().requested = 'yes'
        if (mode === 'denied') throw new DOMException('denied', 'NotAllowedError')
        if (mode === 'delayed') await new Promise(resolve => window.addEventListener('grant', resolve, { once: true }))
        const context = new AudioContext()
        const destination = context.createMediaStreamDestination()
        const source = context.createOscillator()
        source.connect(destination)
        source.start()
        void context.resume()
        const stream = destination.stream
        const track = stream.getAudioTracks()[0]!
        const stop = track.stop.bind(track)
        log().track = 'live'
        track.stop = () => {
          stop()
          log().track = track.readyState
          source.stop()
          void context.close()
        }
        if (mode === 'native') log().format = ['audio/webm;codecs=opus', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm']
          .find(type => MediaRecorder.isTypeSupported(type)) ?? 'unsupported'
        return stream
      },
    } })
    if (mode === 'native') return
    class FakeRecorder {
      static isTypeSupported(type: string) { return mode !== 'unsupported' && type === 'audio/mp4' }
      state = 'inactive'
      onstop?: () => void
      ondataavailable?: (e: { data: Blob }) => void
      onerror?: () => void
      start() {
        this.state = 'recording'
        window.addEventListener('device-error', () => this.onerror?.(), { once: true })
      }
      stop() {
        this.state = 'inactive'
        setTimeout(() => {
          if (mode !== 'empty') this.ondataavailable?.({ data: new Blob([new Uint8Array(bytes)], { type: 'audio/mp4' }) })
          this.onstop?.()
        }, 0)
      }
    }
    Object.defineProperty(window, 'MediaRecorder', { value: FakeRecorder })
  }, { mode, bytes: Array.from(questionWave(new Float32Array(4000).fill(.1))) })
}

async function openMic(family: Page) {
  await button(family, en.voice).click()
  await expect(button(family, en.start)).toBeDisabled()
  await family.locator('.mic input').check()
}

async function record(family: Page) {
  await button(family, en.start).click()
  await expect(family.getByText(en.recording, { exact: true })).toBeVisible()
  await button(family, en.stop).click()
  await expect(family.locator('html')).toHaveAttribute('data-track', 'ended')
  await expect(family.getByText(en.review)).toBeVisible()
}

test('native recording pauses blocked speech, requires confirmation, keeps edits private and revises only after sending', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  await microphone(family, 'native')
  const transcript = questionCopy['kn-IN'].fixture
  const edited = 'ಭಾನುವಾರದ ಬದಲು Tuesday ಬರಲಾ?'
  let calls = 0
  let leaked = false
  page.on('websocket', ws => ws.on('framereceived', ({ payload }) => {
    if (String(payload).includes(transcript)) leaked = true
  }))
  const server = await pair(page, family, async (url, init) => {
    if (String(url).endsWith('text-to-speech')) return Response.json({ audios: [wav(2205)] })
    calls++
    const body = init!.body as FormData
    expect(body.get('language_code')).toBe('kn-IN')
    expect(body.get('mode')).toBe('codemix')
    return Response.json({ transcript })
  }, true, 'listen')
  try {
    await ask(family, 'Sunday?')
    await text(page).fill('ഞായറാഴ്ച വരൂ.')
    await button(page, 'Speak').click()
    await expect(button(family, 'Play')).toBeVisible()
    await openMic(family)
    await expect(button(family, 'Play')).toHaveCount(0)
    await expect(page.getByText(copy['en-IN'].paused)).toBeVisible()
    await expect(family.locator('html')).not.toHaveAttribute('data-requested', 'yes')
    await family.locator('.mic select').selectOption('kn-IN')
    await button(family, en.start).press('Enter')
    await expect(family.getByText(en.recording, { exact: true })).toBeVisible()
    await expect(family.locator('html')).toHaveAttribute('data-format', /^audio\/(webm|mp4)/)
    await expect(family.locator('[role="timer"]')).toContainText('1 /')
    await button(family, en.stop).click()
    await expect(family.locator('html')).toHaveAttribute('data-track', 'ended')
    await button(family, en.listen).click()
    await expect(button(family, en.pause)).toBeVisible()
    expect(calls).toBe(0)
    await button(family, en.transcribe).click()
    await expect(text(family)).toHaveValue(transcript)
    await expect(text(family)).toHaveAttribute('lang', 'kn-IN')
    await text(family).fill(edited)
    await expect(page.getByText(edited)).toHaveCount(0)
    await button(family, 'Send question').click()
    await expect(page.getByText(edited)).toBeVisible()
    expect(leaked).toBe(false)
    expect(calls).toBe(1)
    await button(page, 'Continue reply').click()
    await expect(text(page)).toHaveValue('ഞായറാഴ്ച വരൂ.')
    await expect(button(family, 'Play')).toHaveCount(0)
    await family.locator('article').filter({ hasText: edited }).getByRole('button', { name: 'Correct' }).click()
    await expect(text(family)).toHaveValue(edited)
    await text(family).fill('ಬುಧವಾರ ಬರಲಾ?')
    await button(family, 'Save correction').click()
    await expect(page.getByText('ಬುಧವಾರ ಬರಲಾ?')).toBeVisible()
    await expect(page.getByText('Corrected')).toBeVisible()
  } finally { await context.close(); await server.close() }
})

test('retry keeps Malayalam-English speech separate from Kannada-English and English', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  await microphone(family)
  const lines = ['ഇന്ന് lunch കഴിച്ചോ?', 'ಇಂದು lunch ಆಯಿತಾ?', 'Did you eat lunch?']
  const requests: string[] = []
  const server = await pair(page, family, async (_, init) => {
    const body = init!.body as FormData
    requests.push([body.get('language_code'), body.get('mode')].join(' '))
    return Response.json({ transcript: lines[requests.length - 1] })
  }, false, 'listen')
  try {
    await openMic(family)
    for (const [i, language] of ['ml-IN', 'kn-IN', 'en-IN'].entries()) {
      if (i) {
        await button(family, en.retry).click()
        await family.locator('.mic input').check()
      }
      await family.locator('.mic select').selectOption(language)
      await record(family)
      await button(family, en.transcribe).click()
      await expect(text(family)).toHaveValue(lines[i]!)
      await expect(text(family)).toHaveAttribute('lang', language)
      await expect(page.locator('article')).toHaveCount(0)
    }
    expect(requests).toEqual(['ml-IN codemix', 'kn-IN codemix', 'en-IN transcribe'])
    await button(family, 'Cancel').click()
    await expect(family.getByText(en.cancelled)).toBeVisible()
    await expect(page.locator('article')).toHaveCount(0)
  } finally { await context.close(); await server.close() }
})

async function practice(page: Page, family: Page) {
  await page.goto('/')
  await button(page, 'Create room').click()
  await family.goto(await page.getByRole('textbox', { name: 'Family link' }).inputValue())
  await button(family, 'Join as family').click()
  await expect(button(family, en.voice)).toBeEnabled()
}

for (const mode of ['denied', 'unsupported', 'empty', 'insecure'] as const) {
  test(mode + ' microphone keeps typing available without uploading', async ({ page, browser }) => {
    const context = await browser.newContext()
    const family = await context.newPage()
    if (mode === 'insecure') await family.addInitScript(() => Object.defineProperty(window, 'isSecureContext', { value: false }))
    await microphone(family, mode === 'insecure' ? 'stub' : mode)
    const server = await pair(page, family, async () => Response.error(), false, 'listen')
    try {
      if (mode === 'unsupported' || mode === 'insecure') {
        await button(family, en.voice).click()
        await expect(family.locator('html')).not.toHaveAttribute('data-requested', 'yes')
      } else {
        await openMic(family)
        await button(family, en.start).click()
        if (mode === 'empty') {
          await expect(family.getByText(en.recording, { exact: true })).toBeVisible()
          await button(family, en.stop).click()
          await expect(family.locator('html')).toHaveAttribute('data-track', 'ended')
        }
      }
      await expect(family.getByText(en[mode])).toBeVisible()
      await button(family, en.type).click()
      await text(family).fill('Which book should I bring?')
      await button(family, 'Send question').click()
      await expect(page.getByText('Which book should I bring?')).toBeVisible()
      expect(server.operator('status')).toContain('0/5 attempts')
    } finally { await context.close(); await server.close() }
  })
}

test('release while permission is pending drops the late stream and keeps the old reply paused', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  await microphone(family, 'delayed')
  const server = await pair(page, family, async () => Response.json({ audios: [wav(4410)] }), true, 'listen')
  try {
    await ask(family, 'ಭಾನುವಾರ ಬರಲಾ?')
    await text(page).fill('വരൂ.')
    await button(page, 'Speak').click()
    await expect(button(family, 'Play')).toBeVisible()
    await openMic(family)
    const hold = button(family, en.hold)
    await hold.hover()
    await family.mouse.down()
    await expect(family.getByText(en.opening)).toBeVisible()
    await family.mouse.move(1, 1)
    await family.mouse.up()
    await expect(family.getByText(en.cancelled)).toBeVisible()
    await family.evaluate(() => window.dispatchEvent(new Event('grant')))
    await expect(family.locator('html')).toHaveAttribute('data-track', 'ended')
    await expect(button(family, 'Play')).toHaveCount(0)
    await expect(button(page, 'Speak')).toHaveCount(0)
    await button(page, 'Continue reply').click()
    await expect(text(page)).toHaveValue('വരൂ.')
    expect(server.operator('status')).toContain('1/5 attempts')
  } finally { await context.close(); await server.close() }
})

test('hold, pointer cancellation, background, page exit, recorder error and lost connection close every track', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  await microphone(family)
  try {
    await practice(page, family)
    for (const action of ['release', 'cancel', 'hidden', 'pagehide', 'error', 'offline']) {
      await openMic(family)
      const hold = button(family, en.hold)
      if (action === 'release' || action === 'cancel') {
        await hold.hover()
        await family.mouse.down()
      } else await button(family, en.start).click()
      await expect(family.getByText(en.recording, { exact: true })).toBeVisible()
      if (action === 'cancel') {
        await hold.evaluate(el => el.dispatchEvent(new PointerEvent('pointercancel', {
          bubbles: true, pointerId: Number(document.documentElement.dataset.pointer),
        })))
        await family.mouse.up()
      }
      if (action === 'release') {
        await family.mouse.up()
        await expect(family.getByText(en.review)).toBeVisible()
        await button(family, 'Cancel').click()
      }
      if (action === 'hidden') await family.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: true })
        document.dispatchEvent(new Event('visibilitychange'))
        Reflect.deleteProperty(document, 'hidden')
      })
      if (action === 'pagehide' || action === 'error') {
        await family.evaluate(name => window.dispatchEvent(new Event(name)), action === 'error' ? 'device-error' : 'pagehide')
      }
      if (action === 'offline') await context.setOffline(true)
      await expect(family.locator('html')).toHaveAttribute('data-track', 'ended')
      if (action === 'error') {
        await expect(family.getByText(en.unavailable)).toBeVisible()
        await button(family, 'Cancel').click()
      }
      if (action !== 'offline') {
        await expect(family.getByText(en.cancelled)).toBeVisible()
        await expect(button(family, en.voice)).toBeEnabled()
      }
      await expect(page.locator('article')).toHaveCount(0)
    }
  } finally { await context.close() }
})

test('15-second limit stops capture automatically and requires review', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  await microphone(family)
  try {
    await practice(page, family)
    await openMic(family)
    await button(family, en.start).click()
    await expect(family.getByText(en.recording, { exact: true })).toBeVisible()
    await expect(family.locator('html')).toHaveAttribute('data-track', 'ended', { timeout: 18_000 })
    await expect(button(family, en.example)).toBeVisible()
    await expect(page.getByText(copy['en-IN'].paused)).toBeVisible()
    await expect(page.locator('article')).toHaveCount(0)
  } finally { await context.close() }
})

test('a delayed first transcript cannot overwrite an edited second one or a typed fallback', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  await microphone(family)
  // Simulate a response that already crossed the server boundary when cancelled.
  await family.addInitScript(() => {
    const original = window.fetch
    let count = 0
    window.fetch = async (url, init) => {
      if (url !== '/api/transcribe' || ++count !== 1) return original(url, init)
      const result = await original(url, init)
      const text = await result.text()
      document.documentElement.dataset.blocked = 'yes'
      await new Promise(resolve => window.addEventListener('late', resolve, { once: true }))
      document.documentElement.dataset.blocked = 'no'
      return new Response(text)
    }
  })
  let calls = 0
  const server = await pair(page, family, async () => Response.json({ transcript: ++calls === 1 ? 'Old' : 'New' }), false, 'listen')
  try {
    await openMic(family)
    await record(family)
    await button(family, en.transcribe).click()
    await expect(family.getByText(en.pending)).toBeVisible()
    await expect(family.locator('html')).toHaveAttribute('data-blocked', 'yes')
    await button(family, en.type).click()
    await text(family).fill('Typed instead')
    await button(family, 'Send question').click()
    await expect(page.getByText('Typed instead')).toBeVisible()
    await openMic(family)
    await record(family)
    await button(family, en.transcribe).click()
    await expect(text(family)).toHaveValue('New')
    await text(family).fill('New wording')
    await family.evaluate(() => window.dispatchEvent(new Event('late')))
    await expect(family.locator('html')).toHaveAttribute('data-blocked', 'no')
    await expect(text(family)).toHaveValue('New wording')
    await expect(page.getByText('New wording')).toHaveCount(0)
    await button(family, 'Send question').click()
    await expect(page.getByText('New wording')).toBeVisible()
    expect(calls).toBe(2)
  } finally { await context.close(); await server.close() }
})

test('recognition provider failure closes Live with a typed fallback and no Practice substitution', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  await microphone(family)
  const server = await pair(page, family, async () => new Response('ignored', { status: 503 }), false, 'listen')
  try {
    await openMic(family)
    await record(family)
    await button(family, en.transcribe).click()
    await expect(family.getByText(en.failed)).toBeVisible()
    await expect(family.locator('.mode')).toContainText('Practice')
    await expect(button(family, en.example)).toHaveCount(0)
    await button(family, en.type).click()
    await expect(text(family)).toHaveValue('')
    await text(family).fill('Tea?')
    await button(family, 'Send question').click()
    await expect(page.getByText('Tea?')).toBeVisible()
    expect(server.operator('status')).toContain('1/5 attempts')
  } finally { await context.close(); await server.close() }
})

for (const { code: user } of languages) {
  test('private Practice samples at 200% with family languages and participant ' + user, async ({ page, browser }) => {
    const context = await browser.newContext({ hasTouch: true })
    const family = await context.newPage()
    await microphone(family)
    let uploads = 0
    family.on('request', request => { if (request.url().endsWith('/api/transcribe')) uploads++ })
    async function fits(screen: Page) {
      expect(await screen.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    try {
      await practice(page, family)
      await page.locator('header select').selectOption(user)
      for (const screen of [page, family]) {
        await screen.setViewportSize({ width: 320, height: 900 })
        await screen.addStyleTag({ content: ':root { font-size: 200% }' })
      }
      for (const { code: language } of familyLocales(user)) {
        const t = questionCopy[language]
        await family.locator('header select').selectOption(language)
        await expect(family.locator('html')).toHaveAttribute('lang', htmlLang(language))
        await expect(page.locator('html')).toHaveAttribute('lang', htmlLang(user))
        await button(family, t.voice).tap()
        await expect(page.getByText(copy[user].paused)).toBeVisible()
        await expect(family.getByText(t.practice)).toBeVisible()
        await fits(family)
        await fits(page)
        await family.locator('.mic input').check()
        await button(family, t.start).tap()
        await expect(family.getByText(t.recording, { exact: true })).toBeVisible()
        await fits(family)
        await button(family, t.stop).tap()
        await expect(button(family, t.example)).toBeVisible()
        await fits(family)
        await button(family, t.example).tap()
        await expect(family.getByText(t.sample)).toBeVisible()
        await expect(text(family)).toHaveValue(t.fixture)
        await expect(text(family)).toHaveAttribute('lang', htmlLang(language))
        await fits(family)
        await expect(page.getByText(t.fixture, { exact: true })).toHaveCount(0)
        await button(family, copy[language].confirm).tap()
        await expect(page.getByText(t.fixture, { exact: true })).toBeVisible()
        await fits(page)
      }
      expect(uploads).toBe(0)
      await button(page, copy[user].end).click()
      await page.locator('button.end').click()
      await expect(button(page, copy[user].home)).toBeVisible()
    } finally { await context.close() }
  })
}

test('keyboard hold stops active playback before mic access and disabling Live discards the review', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  await microphone(family)
  await family.addInitScript(() => {
    const original = AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.stop = function (when) {
      document.documentElement.dataset.stoppedBeforeMic = String(!document.documentElement.dataset.requested)
      original.call(this, when)
    }
  })
  const playback = monitor(family)
  const server = await pair(page, family, async () => Response.json({ audios: [wav(220500)] }), false, 'listen')
  try {
    await ask(family, 'Tea?')
    await text(page).fill('Yes, please.')
    await button(page, 'Speak').click()
    await button(family, 'Play').click()
    await expect(family.locator('article.pair')).toContainText('Yes, please.')
    await openMic(family)
    await expect(family.locator('html')).toHaveAttribute('data-stopped-before-mic', 'true')
    expect(playback).toThrow('No completed stock playback')
    await button(family, en.hold).focus()
    await family.keyboard.down('Space')
    await expect(family.getByText(en.recording, { exact: true })).toBeVisible()
    await family.keyboard.up('Space')
    await expect(family.locator('html')).toHaveAttribute('data-track', 'ended')
    await expect(button(family, en.transcribe)).toBeVisible()
    server.operator('off')
    await expect(family.getByText(en.failed)).toBeVisible()
    await expect(button(family, en.transcribe)).toHaveCount(0)
    await expect(button(family, en.example)).toHaveCount(0)
    expect(server.operator('status')).toContain('1/5 attempts')
  } finally { await context.close(); await server.close() }
})

test('the listener can correct a private microphone interpretation before review and send', async ({ page, browser }) => {
  const family = await browser.newPage()
  await microphone(family)
  let calls = 0
  const server = await pair(page, family, async () => {
    calls++
    return Response.json({ transcript: 'So come Tuesday?' })
  }, false, 'listen')
  try {
    await ask(family, 'Sunday?')
    await text(page).fill('Yes.')
    await button(page, 'Send text').click()
    await button(family, 'Check my understanding').click()
    await openMic(family)
    await record(family)
    expect(calls).toBe(0)
    await button(family, en.transcribe).click()
    await expect(text(family)).toHaveValue('So come Tuesday?')
    await text(family).fill('So come Sunday?')
    await button(family, 'Review').click()
    await expect(page.locator('.check-request')).toHaveCount(0)
    await button(family, 'Send my understanding').click()
    await expect(page.locator('.check-request')).toContainText('So come Sunday?')
    await expect(page.locator('main')).not.toContainText('Tuesday')
    expect(calls).toBe(1)
  } finally { await family.close(); await server.close() }
})

test('owner rehearsal with one allowance, five fixture calls and text-only listener repair', async ({ page, browser }) => {
  test.setTimeout(150_000)
  const family = await browser.newPage({ viewport: { width: 520, height: 750 }, deviceScaleFactor: 2 })
  await page.setViewportSize({ width: 520, height: 750 })
  await microphone(family)
  const playback = monitor(family)
  const records: Measurement[] = []
  const pcm = Buffer.from(wav(11025), 'base64')
  for (let i = 44; i < pcm.length; i += 2) pcm.writeInt16LE(i % 4 ? 64 : -64, i)
  const replies = [
    { transcript: 'ಅಪ್ಪಾ, ನಾನು ಶನಿವಾರ ಬರಲಾ?' },
    { source_language_code: 'kn-IN', translated_text: 'അച്ഛാ, ഞായറാഴ്ച ഞാൻ വരട്ടേ?' },
    prism('yes_no'), chat(['ಯಾವ ಸಮಯ ಯೋಚಿಸಿದ್ದೀರಿ?', 'ಇನ್ನಷ್ಟು ಹೇಳುತ್ತೀರಾ?']),
    { audios: [pcm.toString('base64')] },
  ]
  const server = await pair(page, family, metered(async () => Response.json(replies.shift()),
    row => records.push(row)), false, 'demo')
  for (const p of [page, family]) p.setDefaultTimeout(8000)
  const cue = (p: Page, words: string) => p.locator('#demo-guide').filter({ hasText: words }).waitFor()
  const exercise = async () => {
    await cue(family, 'permissions')
    await button(family, 'Allow translation of questions and checks').click()
    await button(family, 'Allow reply suggestions').click()
    await cue(family, 'Consent')
    await family.locator('.mic input').check()
    await record(family)
    await cue(family, 'Transcribe')
    await button(family, en.transcribe).click()
    await cue(family, 'Compare the Saaras transcript')
    await expect(family.locator('#question')).toHaveValue('ಅಪ್ಪಾ, ನಾನು ಶನಿವಾರ ಬರಲಾ?')
    await family.locator('#demo-guide button').click()
    await cue(family, 'final Kannada')
    await expect(family.locator('#question')).toHaveValue(lines.question)
    await button(family, 'Send question').click()
    await cue(page, 'Press Translate')
    await button(page, 'Translate').click()
    await cue(page, 'Get suggestions')
    await button(page, 'Get suggestions').click()
    await page.locator('#demo-guide button').click()
    await cue(page, 'Hold my turn')
    await button(page, 'Hold my turn').click()
    await cue(family, 'English interruption')
    await expect(family.locator('main')).not.toContainText(lines.reply)
    await button(family, 'Send question').click()
    await cue(page, 'Continue reply')
    await button(page, 'Continue reply').click()
    await cue(page, 'press Speak')
    await button(page, 'Speak').click()
    await cue(family, 'Press Play')
    await expect(family.locator('.ready-audio')).toContainText('Chaitra')
    await button(family, 'Play').click()
    await cue(family, 'Press Review')
    await button(family, 'Review').click()
    await button(family, 'Send my understanding').click()
    await cue(page, 'Let me clarify')
    await button(page, 'Let me clarify').click()
    await cue(page, 'scripted correction')
    await button(page, 'Send text').click()
    await button(family, 'Approve local export').click()
  }
  try {
    const [take] = await Promise.all([capture(page, family, playback, () => server.operator('off')), exercise()])
    expect(take.options).toBe(true)
    expect([...take.frames.keys()]).toEqual(stages)
    expect(take.pcm.equals(pcm.subarray(44))).toBe(true)
    expect(records.map(r => r.product)).toEqual(['Saaras', 'Translate', 'Prism', '105B', 'Bulbul'])
    expect(server.operator('status')).toContain('Practice · 5/5 attempts')
    expect(server.operator('status')).toContain('5/5 credits reserved')
    expect(server.operator('status')).toContain('validated 1')
    await expect(page.locator('.pair.clarification')).toContainText(lines.fix)
    await expect(family.locator('.pair.clarification')).toContainText(lines.check)
    await expect(family.locator('main')).toContainText(lines.monday)
    const rehearsal = process.env.WAPAS_REHEARSAL_DIR
    if (rehearsal) await render(browser, take, rehearsal, false)
  } finally { await family.close(); await server.close() }
})
