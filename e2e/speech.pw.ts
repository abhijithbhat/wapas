import { createServer } from 'node:http'
import { expect, test, type Page } from '@playwright/test'
import express from 'express'
import { Gateway } from '../src/server/gateway.ts'
import { practice } from '../src/server/practice.ts'
import { deferred, ownerFixture, wav } from '../tests/wav.ts'
import { personalLine } from '../src/personal.ts'
import { copy } from '../src/client/copy.ts'
import { languages } from '../src/languages.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const label = 'Synthetic · Sarvam stock voice'
const draft = (page: Page) => page.getByRole('textbox', { name: 'Your draft' })
const response = () => Response.json({ request_id: null, audios: [wav(2205)] })

// The operator and HTTP substitute exist only in this test process. Use the compiled
// client with real sockets, separate browser contexts and silent PCM samples.
async function pair(page: Page, family: Page, send: typeof fetch, blocked = false, read?: () => Buffer, now = Date.now) {
  const app = express()
  const http = createServer(app)
  const { io, operator } = practice(app, http, now, new Gateway(() => 'fixture', send, now), undefined, read)
  app.use(express.static('dist/client'))
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
  const address = http.address()
  if (!address || typeof address === 'string') throw new Error()
  if (blocked) await family.addInitScript(() => {
    const Base = AudioContext
    class Suspended extends Base {
      allowed = false
      tried = false
      override get state() { return this.allowed ? super.state : 'suspended' as const }
      override resume() {
        if (!this.tried) {
          this.tried = true
          return Promise.reject(new DOMException('Blocked', 'NotAllowedError'))
        }
        this.allowed = true
        return super.resume()
      }
    }
    window.AudioContext = Suspended
  })
  await page.goto('http://127.0.0.1:' + address.port)
  await button(page, 'Create room').click()
  const link = await page.getByRole('textbox', { name: 'Family link' }).inputValue()
  await family.goto(link)
  const consent = family.getByRole('checkbox')
  await expect(consent).not.toBeChecked()
  await consent.check()
  await button(family, 'Join as family').click()
  await expect(button(family, 'New question')).toBeEnabled()
  await expect(page.getByText('Practice · Text only')).toBeVisible()
  await page.getByText('Local operator code').click()
  const code = await page.locator('.operator code').innerText()
  expect(operator(read ? 'personal ' + code + ' verified-5 own-voice' : 'live ' + code + ' verified-5')).toContain('Live')
  for (const screen of [page, family]) await expect(screen.getByText('Live · Sarvam voice')).toBeVisible()
  return { operator, close: () => io.close() }
}

async function ask(family: Page, text: string) {
  await button(family, 'New question').click()
  await family.locator('textarea').fill(text)
  await button(family, 'Send question').click()
}

test('Auto pairs the exact words with the matching voice in all three languages and supports keyboard Play', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  const requests: string[] = []
  const server = await pair(page, family, async (_, init) => {
    requests.push(JSON.parse(String(init?.body)).speaker)
    return response()
  }, true)
  try {
    for (const [language, speaker, reply, question] of [
      ['kn-IN', 'Chaitra', 'ಹೌದು.', 'Is Sunday good?'],
      ['ml-IN', 'Anagha', 'ചായ മതി.', 'Tea or coffee?'],
      ['en-IN', 'Sanchita', 'Blue, please.', 'Which colour?'],
    ] as const) {
      await ask(family, question)
      if (language !== 'kn-IN') await button(page, 'Reply to this').click()
      await expect(page.getByRole('combobox', { name: 'Reply language' })).toHaveValue('auto')
      await draft(page).fill(reply)
      await expect(draft(page)).toHaveAttribute('lang', language)
      await expect(page.locator('.selection')).toContainText('Detected')
      await expect(page.locator('header select')).toHaveValue('en-IN')
      await expect(page.locator('.voice-review')).toContainText(label)
      await expect(page.locator('.voice-review')).toContainText(speaker)
      await expect(family.getByText(reply, { exact: true })).toHaveCount(0)
      await button(page, 'Speak').click()
      if (language === 'kn-IN') {
        await expect(button(family, 'Play')).toBeVisible()
        await expect(family.getByText(label)).toBeVisible()
        await expect(family.getByText(reply)).toBeVisible()
        await expect(button(page, 'Play')).toHaveCount(0)
        await button(family, 'Play').press('Enter')
      }
      for (const screen of [page, family]) {
        const pair = screen.locator('article.pair').filter({ hasText: question })
        await expect(pair.locator('blockquote')).toHaveText(reply)
        await expect(pair.locator('blockquote')).toHaveAttribute('lang', language)
        await expect(pair).toContainText(speaker)
        await expect(pair).toContainText(label)
      }
      await expect(button(family, 'Play')).toHaveCount(0)
    }
    expect(requests).toEqual(['chaitra_kn_conversation', 'anagha_ml_companion', 'sanchita_en_companion'])
    expect(server.operator('status')).toContain('3/5 credits')
    server.operator('off')
    for (const screen of [page, family]) await expect(screen.getByText('Practice · Text only')).toBeVisible()
  } finally {
    await context.close()
    await server.close()
  }
})

test('Auto handles completed and interrupted composition without sending or speaking', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  const server = await pair(page, family, async () => response())
  try {
    await ask(family, 'Tea?')
    const text = draft(page)
    await text.dispatchEvent('compositionstart')
    await text.fill('ಚಹಾ ಸಾಕು.')
    await expect(button(page, 'Speak')).toBeDisabled()
    await expect(button(page, 'Send text')).toBeDisabled()
    await text.dispatchEvent('compositionend')
    await expect(page.locator('.selection')).toContainText('Chaitra')
    await text.dispatchEvent('compositionstart')
    await text.fill('ചായ മതി.')
    await ask(family, 'Or coffee?')
    await button(page, 'Continue reply').click()
    await expect(text).toHaveValue('ചായ മതി.')
    await expect(page.locator('.selection')).toContainText('Detected · മലയാളം · Anagha')
    await expect(button(page, 'Speak')).toBeEnabled()
    await expect(family.locator('blockquote')).toHaveCount(0)
    expect(server.operator('status')).toContain('0/5 attempts')
  } finally {
    await context.close()
    await server.close()
  }
})

test('a blocked clip vanishes immediately on new input and cannot follow the next question', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  const server = await pair(page, family, async () => response(), true)
  try {
    await ask(family, 'Sunday?')
    await draft(page).fill('Only Sunday.')
    await button(page, 'Speak').click()
    await expect(button(family, 'Play')).toBeVisible()
    await button(family, 'New question').click()
    await expect(button(family, 'Play')).toHaveCount(0)
    await family.locator('textarea').fill('Monday?')
    await button(family, 'Send question').click()
    await expect(page.getByText('Monday?')).toBeVisible()
    await button(page, 'Continue reply').click()
    await expect(draft(page)).toHaveValue('Only Sunday.')
    await expect(family.getByText('Only Sunday.')).toHaveCount(0)
    expect(server.operator('status')).toContain('1/5 attempts')
  } finally {
    await context.close()
    await server.close()
  }
})

test('editing in flight cancels, double tapping bills once, a provider failure keeps Send text', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  const delayed = deferred<Response>()
  const called = deferred<AbortSignal>()
  let count = 0
  const server = await pair(page, family, async (_, init) => {
    if (++count > 1) return new Response('private provider detail', { status: 402 })
    called.resolve(init!.signal!)
    return delayed.promise
  })
  try {
    await ask(family, 'Tea or coffee?')
    await draft(page).fill('ಕ'.repeat(81))
    await expect(button(page, 'Speak')).toBeDisabled()
    await expect(button(page, 'Send text')).toBeEnabled()
    await draft(page).fill('Tea.')
    await button(page, 'Speak').evaluate(el => {
      if (el instanceof HTMLButtonElement) {
        el.click()
        el.click()
      }
    })
    const signal = await called.promise
    await draft(page).fill('Coffee.')
    await expect.poll(() => signal.aborted).toBe(true)
    delayed.resolve(response())
    expect(count).toBe(1)
    await expect(family.locator('blockquote')).toHaveCount(0)
    await button(page, 'Speak').click()
    await expect(page.getByRole('alert')).toContainText('Speech unavailable')
    await expect(draft(page)).toHaveValue('Coffee.')
    await expect(button(page, 'Send text')).toBeEnabled()
    for (const screen of [page, family]) await expect(screen.getByText('private provider detail')).toHaveCount(0)
    await expect(family.locator('blockquote')).toHaveCount(0)
    await button(page, 'Send text').click()
    await expect(family.locator('blockquote')).toHaveText('Coffee.')
    await expect(family.getByText(label)).toHaveCount(0)
    expect(count).toBe(2)
  } finally {
    await context.close()
    await server.close()
  }
})

test('operator off stops active audio and a reload restores only the labelled text', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  await family.addInitScript(() => {
    const stop = AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.stop = function (when) {
      document.documentElement.dataset.stopped = 'yes'
      return stop.call(this, when)
    }
  })
  const server = await pair(page, family, async () => Response.json({ audios: [wav(220500)] }))
  try {
    await ask(family, 'Which train?')
    await draft(page).fill('The morning train.')
    await button(page, 'Speak').click()
    await expect(family.locator('article.pair')).toContainText(label)
    expect(server.operator('off')).toBe('Practice')
    await expect(family.locator('html')).toHaveAttribute('data-stopped', 'yes')
    await expect(page.getByText('Practice · Text only')).toBeVisible()
    await family.reload()
    await expect(family.locator('article.pair')).toContainText('The morning train.')
    await expect(family.locator('article.pair')).toContainText(label)
    await expect(button(family, 'Play')).toHaveCount(0)
    expect(server.operator('status')).toContain('1/5 attempts')
  } finally {
    await context.close()
    await server.close()
  }
})

test('native review and Play controls fit at 200% text and changing reply language cancels the waiting clip', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  const server = await pair(page, family, async () => response(), true)
  try {
    await ask(family, 'ಭಾನುವಾರ ಬರಲಾ?')
    await page.locator('article select').selectOption('kn-IN')
    await draft(page).fill('ಭಾನುವಾರ ಬನ್ನಿ.')
    for (const screen of [page, family]) {
      await screen.setViewportSize({ width: 320, height: 920 })
      await screen.addStyleTag({ content: ':root { font-size: 200% }' })
    }
    await page.locator('header select').selectOption('kn-IN')
    await family.locator('header select').selectOption('ml-IN')
    await expect(page.locator('.voice-review')).toContainText('ಕೃತಕ ಧ್ವನಿ')
    await button(page, 'ಮಾತನಾಡಿ').click()
    await expect(button(family, 'കേൾക്കുക')).toBeVisible()
    await expect(family.getByText('കൃത്രിമ ശബ്ദം · Sarvam സ്റ്റോക്ക് ശബ്ദം')).toBeVisible()
    for (const screen of [page, family]) {
      expect(await screen.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    await page.locator('article select').selectOption('en-IN')
    await expect(button(family, 'കേൾക്കുക')).toHaveCount(0)
    await expect(page.locator('textarea')).toHaveValue('ಭಾನುವಾರ ಬನ್ನಿ.')
    await expect(page.locator('.voice-review')).toContainText('Sanchita')
    await expect(button(page, 'ಪಠ್ಯ ಕಳುಹಿಸಿ')).toBeEnabled()
    await expect(family.locator('article.pair')).toHaveCount(0)
    expect(server.operator('status')).toContain('1/5 attempts')
  } finally {
    await context.close()
    await server.close()
  }
})

test('unavailable audio output reports the failure to both people and preserves the draft', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  await family.addInitScript(() => { Object.defineProperty(window, 'AudioContext', { value: undefined }) })
  const server = await pair(page, family, async () => response())
  try {
    await ask(family, 'Which fruit?')
    await draft(page).fill('Mango.')
    await button(page, 'Speak').click()
    await button(family, 'Play').click()
    await expect(family.getByRole('alert')).toContainText('Playback unavailable')
    await expect(page.getByRole('alert')).toContainText('Speech unavailable')
    await expect(draft(page)).toHaveValue('Mango.')
    await expect(button(page, 'Send text')).toBeEnabled()
    await expect(family.locator('article.pair')).toHaveCount(0)
    expect(server.operator('status')).toContain('1/5 attempts')
  } finally {
    await context.close()
    await server.close()
  }
})

test('the participant remembers a different voice for each language and both people see the actual sent voice', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  const requests: string[] = []
  const server = await pair(page, family, async (_, init) => {
    requests.push(JSON.parse(String(init?.body)).speaker)
    return response()
  })
  const selection = page.locator('.selection')
  const cases = [
    ['ಭಾನುವಾರ ಬನ್ನಿ.', 'Chaitra', 'Chetan'],
    ['The morning train.', 'Sanchita', 'Dev'],
    ['ചായ മതി.', 'Anagha', 'Midhun'],
  ] as const
  try {
    await ask(family, 'Tea?')
    for (const [text, original, alternate] of cases) {
      await draft(page).fill(text)
      await expect(selection).toContainText(original)
      await button(page, 'Change voice').click()
      await button(page, alternate).click()
      await expect(selection).toContainText(alternate)
      await expect(draft(page)).toHaveValue(text)
    }
    expect(requests).toHaveLength(0)
    await expect(family.locator('blockquote')).toHaveCount(0)
    await button(page, 'Speak').click()
    for (const screen of [page, family]) {
      await expect(screen.locator('article.pair')).toContainText('Midhun')
      await expect(screen.locator('article.pair')).not.toContainText('Anagha')
    }
    expect(requests).toEqual(['midhun_ml_companion'])
    await ask(family, 'Tomorrow?')
    await button(page, 'Reply to this').click()
    await draft(page).fill('ചായ മതി.')
    await expect(selection).toContainText('Midhun')
    await page.reload()
    await expect(page.getByText('Connected', { exact: true })).toBeVisible()
    await expect(page.getByText('Practice · Text only')).toBeVisible()
    await expect(draft(page)).toHaveValue('')
    for (const [text, , alternate] of cases) {
      await draft(page).fill(text)
      await expect(selection).toContainText(alternate)
    }
    await expect(page.locator('article.pair')).toContainText('Midhun')
    expect(requests).toHaveLength(1)
  } finally {
    await context.close()
    await server.close()
  }
})

test('manual language stays pinned and a speaker change aborts waiting playback without rebilling', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  const server = await pair(page, family, async () => response(), true)
  try {
    await ask(family, 'Which day?')
    const picker = page.getByRole('combobox', { name: 'Reply language' })
    await picker.selectOption('en-IN')
    await draft(page).fill('ಭಾನುವಾರ ಬನ್ನಿ.')
    await expect(page.locator('.selection')).toContainText('Manual · English · Sanchita')
    await picker.selectOption('auto')
    await expect(page.locator('.selection')).toContainText('Detected · ಕನ್ನಡ · Chaitra')
    await expect(draft(page)).toHaveValue('ಭಾನುವಾರ ಬನ್ನಿ.')
    expect(server.operator('status')).toContain('0/5 attempts')
    await button(page, 'Speak').click()
    await expect(button(family, 'Play')).toBeVisible()
    await button(page, 'Change voice').click()
    await button(page, 'Chetan').click()
    await expect(button(family, 'Play')).toHaveCount(0)
    await expect(page.locator('.selection')).toContainText('Chetan')
    await expect(draft(page)).toHaveValue('ಭಾನುವಾರ ಬನ್ನಿ.')
    await expect(button(page, 'Speak')).toBeEnabled()
    expect(server.operator('status')).toContain('1/5 attempts')
    await expect(family.locator('article.pair')).toHaveCount(0)
  } finally {
    await context.close()
    await server.close()
  }
})

// A single minimal nonzero sample differentiates this stub from digital silence.
function cloneResponse(frames = 2205) {
  const raw = Buffer.from(wav(frames), 'base64')
  raw.writeInt16LE(1, 44)
  return Response.json({ audio_b64: raw.toString('base64') })
}

for (const [language, reply, other] of [
  ['kn-IN', 'ಹೌದು.', 'Tea, please.'],
  ['ml-IN', 'ചായ മതി.', 'ಬನ್ನಿ.'],
  ['en-IN', 'The morning train.', 'ഞായറാഴ്ച വരൂ.'],
] as const) {
  for (const { code } of languages) test('owner approval in ' + language + ' and family playback in ' + code, async ({ page, browser }) => {
    const context = await browser.newContext()
    const family = await context.newPage()
    const requests: [string, string][] = []
    const file = ownerFixture()
    let reads = 0
    const server = await pair(page, family, async (_, init) => {
      const form = init?.body
      if (!(form instanceof FormData)) throw new Error('Expected an inline reference')
      requests.push([String(form.get('language_code')), String(form.get('text'))])
      return cloneResponse()
    }, true, () => { reads++; return file })
    try {
      const t = copy[language]
      const f = copy[code]
      await page.locator('header select').selectOption(language)
      await page.setViewportSize({ width: 320, height: 780 })
      await page.addStyleTag({ content: 'html { font-size: 200% !important }' })
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
      await expect(button(page, t.allow)).toBeDisabled()
      expect(await fits()).toBe(true)
      await page.getByRole('checkbox').check()
      expect(reads).toBe(0)
      await button(page, t.allow).click()
      await expect(button(page, t.revokeVoice)).toBeVisible()
      expect(reads).toBe(1)
      await expect(family.getByRole('checkbox')).toHaveCount(0)
      await expect(family.locator('.voice-bar')).toContainText(copy['en-IN'].stockMode)
      await ask(family, 'Which one?')
      await family.locator('header select').selectOption(code)
      await family.setViewportSize({ width: 320, height: 780 })
      await family.addStyleTag({ content: 'html { font-size: 200% !important }' })
      const text = page.getByRole('textbox', { name:t.draft })
      await text.fill(reply)
      await expect(button(page, t.usePersonal)).toHaveCount(0)
      await expect(page.locator('.voice-options blockquote')).toHaveText(personalLine[language])
      expect(await fits()).toBe(true)
      expect(requests).toHaveLength(0)
      await button(page, t.checkVoice).click()
      await expect(button(page, t.clearVoice)).toBeVisible()
      await expect(text).toHaveValue(reply)
      await expect(family.getByText(personalLine[language])).toHaveCount(0)
      await expect(family.locator('article.pair')).toHaveCount(0)
      await expect(button(family, f.play)).toHaveCount(0)
      await button(page, t.clearVoice).click()
      await expect(page.locator('.voice-bar')).toContainText(t.stockMode)
      await button(page, t.usePersonal).click()
      await expect(page.locator('.voice-bar')).toContainText(t.personalMode)
      await expect(family.locator('.voice-bar')).toContainText(f.personalMode)
      await text.fill(other)
      await expect(button(page, t.speak)).toBeDisabled()
      await expect(button(page, t.send)).toBeEnabled()
      await expect(family.locator('.voice-bar')).toContainText(f.personalMode)
      await text.fill(reply)
      await expect(button(page, t.speak)).toBeEnabled()
      expect(requests).toEqual([[language, personalLine[language]]])
      await button(page, t.speak).click()
      await expect(button(family, f.play)).toBeVisible()
      await expect(family.locator('blockquote')).toHaveText(reply)
      expect(await family.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await button(family, f.play).press('Enter')
      for (const screen of [page, family]) {
        await expect(screen.locator('article.pair blockquote')).toHaveText(reply)
        await expect(screen.locator('article.pair')).toContainText(screen === page ? t.personalMode : f.personalMode)
      }
      expect(requests).toEqual([[language, personalLine[language]], [language, reply]])
      await button(page, t.revokeVoice).click()
      await expect(page.getByText(t.lostVoice)).toBeVisible()
      await expect(family.locator('.voice-bar')).toContainText(f.voiceUnavailable)
      expect(file.every(byte => byte === 0)).toBe(true)
    } finally {
      await context.close()
      await server.close()
    }
  })
}

test('unclear check requires a new stock choice and never sends the draft', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  const file = ownerFixture()
  const paths: string[] = []
  const server = await pair(page, family, async url => {
    const path = new URL(String(url)).pathname
    paths.push(path)
    return path === '/voices/clone' ? cloneResponse() : response()
  }, false, () => file)
  try {
    await ask(family, 'Can we talk?')
    await draft(page).fill('Please call later.')
    await page.getByRole('checkbox').check()
    await button(page, 'Allow for this room').click()
    await button(page, 'Play private check').click()
    await button(page, 'Unclear · revoke').click()
    await expect(button(page, 'Speak')).toBeDisabled()
    await expect(button(page, 'Send text')).toBeEnabled()
    await expect(draft(page)).toHaveValue('Please call later.')
    await expect(family.getByText('Please call later.')).toHaveCount(0)
    expect(file.every(byte => byte === 0)).toBe(true)
    expect(paths).toEqual(['/voices/clone'])
    await button(page, 'Change voice').click()
    await button(page, 'Dev').click()
    await button(page, 'Speak').click()
    await expect(family.locator('article.pair')).toContainText('Dev')
    await expect(family.locator('article.pair')).toContainText(label)
    expect(paths).toEqual(['/voices/clone', '/text-to-speech'])
  } finally {
    await context.close()
    await server.close()
  }
})

test('Revoke stops active personal playback and a family reload cannot replay it', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  await family.addInitScript(() => {
    const stop = AudioBufferSourceNode.prototype.stop
    AudioBufferSourceNode.prototype.stop = function (when) {
      document.documentElement.dataset.stopped = 'yes'
      return stop.call(this, when)
    }
  })
  const file = ownerFixture()
  let calls = 0
  const server = await pair(page, family, async () => cloneResponse(++calls === 1 ? 2205 : 220500), false, () => file)
  try {
    await ask(family, 'Which day?')
    await draft(page).fill('Come on Sunday.')
    await page.getByRole('checkbox').check()
    await button(page, 'Allow for this room').click()
    await button(page, 'Play private check').click()
    await button(page, 'I understood every word').click()
    await button(page, 'Use my synthetic voice').click()
    await button(page, 'Speak').click()
    await expect(family.locator('article.pair')).toContainText(copy['en-IN'].personalMode)
    await button(page, 'Revoke personal voice').click()
    await expect(family.locator('html')).toHaveAttribute('data-stopped', 'yes')
    expect(file.every(byte => byte === 0)).toBe(true)
    await family.reload()
    await expect(family.locator('article.pair blockquote')).toHaveText('Come on Sunday.')
    await expect(button(family, 'Play')).toHaveCount(0)
    expect(calls).toBe(2)
  } finally {
    await context.close()
    await server.close()
  }
})

test('an inaccessible clone endpoint closes Live, keeps the draft and offers text', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  const file = ownerFixture()
  let calls = 0
  const server = await pair(page, family, async () => {
    calls++
    return new Response('sensitive provider detail', {status:403})
  }, false, () => file)
  try {
    await ask(family, 'When?')
    await draft(page).fill('Tomorrow morning.')
    await page.getByRole('checkbox').check()
    await button(page, 'Allow for this room').click()
    await button(page, 'Play private check').click()
    await expect(page.getByRole('alert')).toContainText(copy['en-IN'].lostVoice)
    await expect(page.getByText('Practice · Text only')).toBeVisible()
    await expect(draft(page)).toHaveValue('Tomorrow morning.')
    await expect(family.getByText('Tomorrow morning.')).toHaveCount(0)
    await expect(button(page, 'Speak')).toHaveCount(0)
    expect(file.every(byte => byte === 0)).toBe(true)
    await button(page, 'Send text').click()
    await expect(family.locator('article.pair blockquote')).toHaveText('Tomorrow morning.')
    expect(calls).toBe(1)
  } finally {
    await context.close()
    await server.close()
  }
})

test('three language checks followed by the same Kannada line in stock and personal modes use one allowance', async ({ page, browser }) => {
  const context = await browser.newContext()
  const family = await context.newPage()
  const file = ownerFixture()
  const calls: string[][] = []
  let now = Date.now()
  const server = await pair(page, family, async (_, init) => {
    const body = init?.body
    if (body instanceof FormData) {
      calls.push(['personal', String(body.get('language_code')), String(body.get('text'))])
      return cloneResponse()
    }
    const { language_code, text } = JSON.parse(String(body))
    calls.push(['stock', language_code, text])
    return response()
  }, false, () => file, () => now)
  try {
    await ask(family, 'When should I visit?')
    await page.getByRole('checkbox').check()
    await button(page, 'Allow for this room').click()
    const line = personalLine['kn-IN']
    const language = page.getByRole('combobox', {name:'Reply language'})
    for (const { code } of languages) {
      now += 3000
      await language.selectOption(code)
      await button(page, 'Play private check').click()
      await button(page, 'I understood every word').click()
      await expect(button(page, 'Use my synthetic voice')).toBeEnabled()
      await expect(family.locator('article.pair')).toHaveCount(0)
    }
    await language.selectOption('kn-IN')
    await draft(page).fill(line)
    await button(page, 'Speak').click()
    await expect(family.locator('article.pair')).toContainText(label)
    await ask(family, 'Which day should I come?')
    await button(page, 'Reply to this').click()
    await draft(page).fill(line)
    await button(page, 'Use my synthetic voice').click()
    await button(page, 'Speak').click()
    await expect(family.locator('article.pair blockquote')).toHaveText([line, line])
    await expect(family.locator('article.pair').first()).toContainText(copy['en-IN'].personalMode)
    await expect(page.getByText('Practice · Text only')).toBeVisible()
    expect(server.operator('status')).toContain('5/5 credits')
    expect(file.every(byte => byte === 0)).toBe(true)
    expect(calls).toEqual([
      ...languages.map(({code}) => ['personal', code, personalLine[code]]),
      ['stock', 'kn-IN', line], ['personal', 'kn-IN', line],
    ])
  } finally {
    await context.close()
    await server.close()
  }
})
