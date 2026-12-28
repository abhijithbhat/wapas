import { expect, test, type Page } from '@playwright/test'
import { copy } from '../src/client/copy.ts'
import { familyLocales } from './fixtures.ts'
import { interview, visitQuestion, yes } from '../src/translation.ts'
import { languages, htmlLang, type Language } from '../src/languages.ts'
import { deferred, ownerFixture, wav } from '../tests/wav.ts'
import { ask, pair } from './pair.ts'

const en = copy['en-IN']
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const card = (page: Page, text: string) => page.locator('article').filter({ hasText: text })
const mic = (page: Page) => page.locator('main .choices button.secondary')
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true }
test.use(phone)

async function practice(page: Page, family: Page) {
  await page.goto('/')
  await button(page, en.create).click()
  await family.goto(await page.getByRole('textbox', { name: en.link }).inputValue())
  await button(family, en.join).click()
  await expect(button(family, en.ask)).toBeEnabled()
}

async function question(family: Page, text: string, language: Language, locale: Language = 'en-IN') {
  await button(family, copy[locale].ask).click()
  await family.locator('main select').selectOption(language)
  await family.locator('textarea').fill(text)
  await button(family, copy[locale].confirm).click()
}

for (const [first, second, draft, answer, message, language] of [
  ['ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?', 'Actually, should I come on Monday instead?',
    'ಭಾನುವಾರ ಬೆಳಿಗ್ಗೆ', 'ಭಾನುವಾರ ಬಾ, ಮಗಳೇ.', 'How was your interview today?', 'kn-IN'],
  ['പുസ്തകങ്ങൾ എവിടെ വെക്കണം?', 'Is the shelf dry yet?',
    'നീല അലമാരയിൽ', 'മേശപ്പുറത്ത് വെക്കൂ.', 'The bus route changed today.', 'ml-IN'],
] as const) test('hold through an interruption, return and start a separate conversation · ' + language,
  async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    const outgoing: string[] = []
    const incoming: string[] = []
    page.on('websocket', socket => socket.on('framesent', frame => outgoing.push(String(frame.payload))))
    family.on('websocket', socket => socket.on('framereceived', frame => incoming.push(String(frame.payload))))
    try {
      await practice(page, family)
      await question(family, first, language)
      await page.locator('.quick summary').press('Enter')
      await button(page, en.moment).click()
      await expect(page.locator('textarea')).toHaveValue(en.moment)
      await page.locator('textarea').fill(draft)
      await expect(family.locator('.holding')).toHaveCount(0)
      await button(page, en.hold).press('Enter')
      await expect(button(page, en.release)).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('textarea')).toHaveValue(draft)
      const held = family.locator('.holding [role=status]')
      await expect(held).toContainText(en.answering)
      await expect(held.locator('h3')).toHaveText(first)
      await expect(held.locator('h3')).toHaveAttribute('lang', language)
      await expect(mic(family)).toBeEnabled()
      await button(family, en.ask).tap()
      await expect(button(page, en.release)).toBeEnabled()
      await family.locator('textarea').fill(second)
      await button(family, en.confirm).tap()
      await expect(card(page, second)).toBeVisible()
      await expect(held.locator('h3')).toHaveText(first)
      await expect(card(page, first)).toContainText(draft)
      await expect(family.locator('article.pair')).toHaveCount(0)
      for (const frames of [outgoing, incoming]) {
        expect(frames.some(f => f.includes('hold'))).toBe(true)
        expect(frames.some(f => f.includes(draft) || f.includes(en.moment))).toBe(false)
      }
      await button(page, en.back).tap()
      await expect(page.locator('textarea')).toHaveValue(draft)
      await page.locator('textarea').fill(answer)
      await expect(family.getByText(answer)).toHaveCount(0)
      await button(page, en.send).tap()
      await expect(held).toHaveCount(0)
      const reply = family.locator('article.pair.reply')
      await expect(reply.locator('h3')).toHaveText(first)
      await expect(reply.locator('blockquote')).toHaveText(answer)
      await expect(reply.locator('blockquote')).toHaveAttribute('lang', language)
      await button(page, en.initiate).tap()
      await expect(button(page, en.moment)).toHaveCount(0)
      await expect(page.locator('textarea')).toBeEmpty()
      await page.getByRole('textbox', { name: en.myMessage }).fill(message)
      await expect(family.getByText(message)).toHaveCount(0)
      await button(page, en.send).press('Enter')
      const separate = family.locator('article.pair.message')
      await expect(separate.locator('h3')).toHaveText(en.newMessage)
      await expect(separate.locator('blockquote')).toHaveText(message)
      await expect(separate.getByRole('button')).toHaveText(['Check my understanding'])
      await expect(card(family, second).getByRole('button', { name: en.correct })).toBeEnabled()
      await expect(card(page, second).getByRole('button', { name: en.answer })).toBeEnabled()
      await expect(family.locator('.pair.reply')).toHaveCount(1)
    } finally { await context.close() }
  })

test('release, discard, switch, cancel and reconnect preserve the right private drafts', async ({ page, browser }) => {
  const context = await browser.newContext(phone)
  const family = await context.newPage()
  try {
    await practice(page, family)
    const first = 'Which fabric?'
    const second = 'Which colour?'
    const draft = 'The cotton one.'
    const secret = 'A different idea'
    await ask(family, first)
    await page.locator('textarea').fill(draft)
    const held = family.locator('.holding')
    await button(page, en.hold).click()
    await expect(held).toContainText(first)
    await button(page, en.release).click()
    await expect(held).toHaveCount(0)
    await expect(page.locator('textarea')).toHaveValue(draft)
    await button(page, en.hold).click()
    await expect(held).toContainText(first)
    await button(page, en.initiate).click()
    await expect(held).toHaveCount(0)
    await page.locator('textarea').fill(secret)
    await button(page, en.changeVoice).click()
    await button(page, 'Dev').click()
    await button(page, en.cancelMessage).click()
    await expect(page.locator('textarea')).toHaveValue(draft)
    await expect(page.locator('.selection')).toContainText('Sanchita')
    await button(page, en.hold).click()
    await expect(held).toContainText(first)
    await ask(family, second)
    await button(page, en.answer).click()
    await expect(held).toHaveCount(0)
    await expect(page.locator('textarea')).toBeEmpty()
    await button(page, en.back).click()
    await button(page, en.hold).click()
    await expect(held).toContainText(first)
    await context.setOffline(true)
    await expect(held).toHaveCount(0)
    await expect(page.getByText(en.disconnected)).toBeVisible()
    await context.setOffline(false)
    await expect(button(family, en.ask)).toBeEnabled()
    await expect(held).toHaveCount(0)
    await expect(family.getByText(draft)).toHaveCount(0)
    await expect(family.getByText(secret)).toHaveCount(0)
    await button(page, en.back).click()
    await expect(page.locator('textarea')).toHaveValue(draft)
    await button(page, en.hold).click()
    await expect(held).toContainText(first)
    await button(page, en.discard).click()
    await expect(held).toHaveCount(0)
    await expect(page.locator('textarea')).toBeEmpty()
    await expect(family.locator('.pair')).toHaveCount(0)
  } finally { await context.close() }
})

test('the first question pauses an independent message and a later send leaves an unfinished reply intact',
  async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    try {
      await practice(page, family)
      const message = 'ಚಹಾ ಸಿದ್ಧವಾಗಿದೆ.'
      const draft = 'Near the blue door'
      await button(page, en.initiate).click()
      await page.locator('textarea').fill(message)
      await button(family, en.ask).click()
      await expect(page.getByText(en.paused)).toBeVisible()
      await expect(page.locator('textarea')).toHaveCount(0)
      await expect(page.locator('blockquote')).toHaveText(message)
      await family.locator('textarea').fill('Where are the keys?')
      await button(family, en.confirm).click()
      await button(page, en.answer).click()
      await expect(page.locator('textarea')).toBeEmpty()
      await page.locator('textarea').fill(draft)
      await button(page, en.continueMessage).click()
      await expect(page.locator('textarea')).toHaveValue(message)
      await expect(family.getByText(message)).toHaveCount(0)
      await expect(family.getByText(draft)).toHaveCount(0)
      await button(page, en.send).click()
      await expect(family.locator('.pair.message blockquote')).toHaveText(message)
      await button(page, en.back).click()
      await expect(page.locator('textarea')).toHaveValue(draft)
      await expect(family.locator('.pair.reply')).toHaveCount(0)
    } finally { await context.close() }
  })

const samples = {
  'kn-IN': ['ಹೂಗಳಿಗೆ ನೀರು ಹಾಕಲಾ?', 'ಸಂಜೆ ಹಾಕಿ.', 'ಬೇಲಿಯ ಬಳಿ ಹೂ ಅರಳಿದೆ.'],
  'ml-IN': ['വിത്തുകൾ വേണോ?', 'വേണം.', 'നമുക്ക് തോട്ടത്തിൽ പോകാം.'],
  'en-IN': ['Is the soil dry?', 'Yes, a little.', 'I have time to plant the seeds today.'],
} as const

for (const { code } of languages) test('localized hold and independent composition with family locales · ' + code,
  async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    const t = copy[code]
    try {
      await practice(page, family)
      await page.locator('header select').selectOption(code)
      for (const screen of [page, family]) {
        await screen.setViewportSize({ width: 320, height: 800 })
        await screen.addStyleTag({ content: ':root {font-size: 200%}' })
      }
      let count = 0
      for (const { code: other } of familyLocales(code)) {
        const guest = copy[other]
        const [prompt, reply, message] = samples[other as keyof typeof samples] ??
          [visitQuestion[other], yes[other], interview[other]]
        await family.locator('header select').selectOption(other)
        await question(family, prompt, other, other)
        if (count++) await button(page, t.answer).click()
        await page.getByRole('textbox', { name: t.draft }).fill(reply)
        await button(page, t.hold).tap()
        await expect(page.getByText(t.holding)).toBeVisible()
        await expect(family.locator('.holding')).toContainText(guest.answering)
        await expect(family.locator('.holding h3')).toHaveAttribute('lang', htmlLang(other))
        for (const screen of [page, family]) {
          expect(await screen.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        }
        await expect(button(page, t.release)).toBeEnabled()
        await button(page, t.release).press('Enter')
        await expect(family.locator('.holding')).toHaveCount(0)
        await button(page, t.send).click()
        await expect(family.locator('.pair.reply')).toHaveCount(count)
        await expect(page.locator('.pair.reply')).toHaveCount(count)
        await expect(button(page, t.initiate)).toBeEnabled()
        await button(page, t.initiate).press('Enter')
        const box = page.getByRole('textbox', { name: t.myMessage })
        await expect(box).toBeVisible()
        await box.fill(message)
        await expect(box).toHaveAttribute('lang', htmlLang(other))
        const language = page.getByRole('combobox', { name: t.messageLanguage })
        await language.selectOption(other)
        await page.locator('header select').selectOption(other)
        await page.locator('header select').selectOption(code)
        await expect(language).toHaveValue(other)
        await expect(box).toHaveValue(message)
        await expect(family.locator('header select')).toHaveValue(other)
        await expect(button(page, t.cancelMessage)).toBeEnabled()
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        await button(page, t.send).press('Enter')
        const delivered = family.locator('article.message').filter({ hasText: message })
        await expect(delivered.locator('h3')).toHaveText(guest.newMessage)
        await expect(delivered.locator('blockquote')).toHaveAttribute('lang', htmlLang(other))
        expect(await family.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      }
      await button(page, t.end).click()
      await page.locator('button.end').click()
      await expect(button(page, t.home)).toBeVisible()
    } finally { await context.close() }
  })

const stock = () => Response.json({ request_id: null, audios: [wav(2205)] })

test('without any questions a double Speak produces one independent message and one Play, including after reload',
  async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    const speakers: string[] = []
    const server = await pair(page, family, async (_, init) => {
      speakers.push(JSON.parse(String(init?.body)).speaker)
      return stock()
    }, true)
    try {
      await button(page, en.initiate).click()
      const text = 'When is your next concert?'
      await page.locator('textarea').fill(text)
      await button(page, en.changeVoice).click()
      await button(page, 'Dev').click()
      await expect(page.locator('.selection')).toContainText('Dev')
      await button(page, en.speak).evaluate(el => {
        const button = el as HTMLButtonElement
        button.click()
        button.click()
      })
      await expect(button(family, en.play)).toBeVisible()
      await expect(family.getByText(en.newMessage)).toBeVisible()
      await expect(family.locator('article.pair')).toHaveCount(0)
      await button(family, en.play).press('Enter')
      await expect(family.locator('.pair.message blockquote')).toHaveText(text)
      await expect(family.locator('.pair.message')).toContainText('Dev')
      await expect(button(page, en.initiate)).toBeEnabled()
      await family.reload()
      await expect(family.locator('.pair.message blockquote')).toHaveText(text)
      await expect(button(family, en.play)).toHaveCount(0)
      expect(speakers).toEqual(['dev_en_conversational'])
    } finally {
      await context.close()
      await server.close()
    }
  })

test('interrupting standalone synthesis prevents a late clip and requires a fresh decision', async ({ page, browser }) => {
  const context = await browser.newContext(phone)
  const family = await context.newPage()
  const response = deferred<Response>()
  const started = deferred<void>()
  const server = await pair(page, family, async () => {
    started.resolve()
    return response.promise
  }, true)
  try {
    await button(page, en.initiate).click()
    await page.locator('textarea').fill('പുതിയ പുസ്തകം കിട്ടി.')
    await button(page, en.speak).click()
    await started.promise
    await ask(family, 'What time is lunch?')
    await expect(button(page, en.answer)).toBeEnabled()
    response.resolve(stock())
    await button(page, en.continueMessage).click()
    await expect(page.locator('textarea')).toHaveValue('പുതിയ പുസ്തകം കിട്ടി.')
    await expect(button(family, en.play)).toHaveCount(0)
    await expect(family.locator('article.pair')).toHaveCount(0)
    await page.locator('textarea').fill('എനിക്ക് പുസ്തകം കിട്ടി.')
    await button(page, en.send).click()
    await expect(family.locator('article.message blockquote')).toHaveText('എനിക്ക് പുസ്തകം കിട്ടി.')
    await expect(button(family, en.play)).toHaveCount(0)
    await expect(button(page, en.answer)).toBeEnabled()
  } finally {
    response.resolve(stock())
    await context.close()
    await server.close()
  }
})

test('personal consent can be revoked before independent playback without losing the message', async ({ page, browser }) => {
  const context = await browser.newContext(phone)
  const family = await context.newPage()
  const file = ownerFixture()
  let calls = 0
  const server = await pair(page, family, async () => {
    calls++
    const pcm = Buffer.from(wav(2205), 'base64')
    pcm.writeInt16LE(1, 44)
    return Response.json({ audio_b64: pcm.toString('base64') })
  }, true, () => file)
  try {
    const text = 'I found the blue scarf.'
    await button(page, en.initiate).click()
    await page.locator('textarea').fill(text)
    await page.getByRole('checkbox').check()
    await button(page, en.allow).click()
    await button(page, en.checkVoice).click()
    await button(page, en.clearVoice).click()
    await button(page, en.usePersonal).click()
    await expect(family.getByText(text)).toHaveCount(0)
    await button(page, en.speak).click()
    await expect(button(family, en.play)).toBeVisible()
    await button(page, en.revokeVoice).click()
    await expect(button(family, en.play)).toHaveCount(0)
    await expect(family.locator('article.pair')).toHaveCount(0)
    await expect(page.locator('textarea')).toHaveValue(text)
    await expect(button(page, en.speak)).toBeDisabled()
    expect(file.every(byte => byte === 0)).toBe(true)
    await button(page, en.send).click()
    await expect(family.locator('article.message blockquote')).toHaveText(text)
    expect(calls).toBe(2)
  } finally {
    await context.close()
    await server.close()
  }
})

test('Hold clears on actual playback and both Indic languages can start new spoken messages',
  async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    const speakers: string[] = []
    const server = await pair(page, family, async (_, init) => {
      speakers.push(JSON.parse(String(init?.body)).speaker)
      return stock()
    }, true)
    try {
      await ask(family, 'Are the plants watered?')
      await page.locator('textarea').fill('ಹೌದು.')
      await button(page, en.hold).click()
      await expect(family.locator('article.holding')).toHaveCount(1)
      await button(page, en.speak).click()
      await expect(button(family, en.play)).toBeVisible()
      await expect(family.locator('article.holding')).toHaveCount(1)
      await button(family, en.play).click()
      await expect(family.locator('.pair.reply blockquote')).toHaveText('ಹೌದು.')
      await expect(family.locator('article.holding')).toHaveCount(0)
      for (const code of ['ml-IN', 'kn-IN'] as const) {
        await button(page, en.initiate).click()
        const text = samples[code][2]
        await page.locator('textarea').fill(text)
        await expect(page.locator('textarea')).toHaveAttribute('lang', code)
        await button(page, en.speak).click()
        await button(family, en.play).click()
        const item = family.locator('article.message').filter({ hasText: text })
        await expect(item.locator('blockquote')).toHaveAttribute('lang', code)
        await expect(item).toContainText(en.synthetic)
      }
      expect(speakers).toEqual(['chaitra_kn_conversation', 'anagha_ml_companion', 'chaitra_kn_conversation'])
    } finally {
      await context.close()
      await server.close()
    }
  })
