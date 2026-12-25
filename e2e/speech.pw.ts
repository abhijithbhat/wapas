import { createServer } from 'node:http'
import { expect, test, type Page } from '@playwright/test'
import express from 'express'
import { Gateway } from '../src/server/gateway.ts'
import { practice } from '../src/server/practice.ts'
import { deferred, wav } from '../tests/wav.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const label = 'Synthetic · Sarvam stock voice'
const draft = (page: Page) => page.getByRole('textbox', { name: 'Your draft' })
const response = () => Response.json({ request_id: null, audios: [wav(2205)] })

// The operator and HTTP substitute exist only in this test process. Use the compiled
// client with real sockets, separate browser contexts and silent PCM samples.
async function pair(page: Page, family: Page, send: typeof fetch, blocked = false) {
  const app = express()
  const http = createServer(app)
  const { io, operator } = practice(app, http, Date.now, new Gateway(() => 'fixture', send))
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
  expect(operator('live ' + code + ' verified-5')).toContain('Live')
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
