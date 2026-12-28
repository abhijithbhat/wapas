import { expect, test, type Page } from '@playwright/test'
import { ask, pair } from './pair.ts'
import { deferred, wav } from '../tests/wav.ts'
import { htmlLang, languageInfo, languages, type Language } from '../src/languages.ts'
import { copy } from '../src/client/copy.ts'
import { clarification } from '../src/ideas.ts'
import { translationCopy } from '../src/client/translation-copy.ts'
import { phrasesFor } from '../src/local-examples.ts'
import { practiceTranslation, visitQuestion, type Purpose } from '../src/translation.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const en = translationCopy['en-IN']
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true }
test.use(phone)
const prompts = visitQuestion
const replies = {
  ...phrasesFor('come'),
  'en-IN': 'Come on Sunday.', 'kn-IN': 'ಭಾನುವಾರ ಬಾ.', 'ml-IN': 'ഞായറാഴ്ച വാ.',
}
async function join(page: Page, family: Page) {
  await page.goto('/')
  await button(page, 'Create room').click()
  await family.goto(await page.getByRole('textbox', { name: 'Family link' }).inputValue())
  await button(family, 'Join as family').click()
  await expect(button(family, 'New question')).toBeVisible()
}
async function choose(page: Page, purpose: Purpose, language: Language) {
  const panel = page.locator('.translation.' + purpose)
  await panel.locator('.language-toggle').tap()
  await panel.getByRole('button', { name: languageInfo(language).label, exact: true }).tap()
}
async function verify(page: Page) {
  const list = page.locator('.verification input')
  await expect(list).toHaveCount(3)
  await expect(list.last()).toBeDisabled()
  for (const item of await list.all()) await item.check()
}

for (const { code } of languages) test('Practice reading and output with each family language at 200% · ' + code,
  async ({ page, browser }) => {
    test.setTimeout(120_000)
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    const participant = copy[code]
    const labels = translationCopy[code]
    const frames: string[] = []
    page.on('websocket', ws => ws.on('framesent', frame => frames.push(String(frame.payload))))
    try {
      await join(page, family)
      await page.locator('header select').selectOption(code)
      for (const screen of [page, family]) {
        await screen.setViewportSize({ width: 320, height: 820 })
        await screen.addStyleTag({ content: ':root {font-size: 200%}' })
      }
      let count = 0
      for (const { code: other } of languages) {
        const guest = copy[other]
        await family.locator('header select').selectOption(other)
        await button(family, guest.ask).tap()
        await family.locator('#question').fill(prompts[other])
        await button(family, guest.confirm).tap()
        if (count++) await button(page, participant.answer).click()
        await choose(page, 'reading', code)
        const question = page.locator('.source h2')
        await expect(question).toHaveText(prompts[other])
        await expect(question).toHaveAttribute('lang', htmlLang(other))
        const reading = page.locator('.reading textarea')
        if (code !== other) {
          await button(page, labels.example).click()
          await expect(reading).toHaveValue(prompts[code])
          await expect(reading).toHaveAttribute('lang', htmlLang(code))
        } else await expect(reading).toHaveCount(0)
        await page.locator('article select').selectOption(code)
        const editor = page.getByRole('textbox', { name: participant.draft })
        await editor.fill(replies[code])
        await choose(page, 'spoken', other)
        await page.locator('.quick summary').tap()
        await expect(button(page, clarification[code])).toBeVisible()
        if (code !== other) {
          await button(page, labels.example).click()
          await expect(reading).toHaveValue(prompts[code])
          const output = page.getByRole('textbox', { name: labels.preview })
          await expect(output).toHaveValue(replies[other])
          await expect(output).toHaveAttribute('lang', htmlLang(other))
          await expect(button(page, participant.send)).toBeDisabled()
          await expect(page.locator('.comparison p')).toHaveText(replies[code])
          await expect(page.locator('.comparison p')).toHaveAttribute('lang', htmlLang(code))
          await expect(page.locator('.comparison')).toContainText(labels.unverified)
          await verify(page)
          await expect(page.locator('.comparison')).toContainText(labels.ready)
          await expect(page.locator('.verification blockquote')).toHaveText(replies[other])
        } else {
          await expect(page.locator('.spoken textarea')).toHaveCount(0)
          await expect(page.getByText(labels.same)).toBeVisible()
        }
        await expect(editor).toHaveValue(replies[code])
        await expect(page.locator('header select')).toHaveValue(code)
        await expect(family.locator('header select')).toHaveValue(other)
        for (const screen of [page, family]) {
          expect(await screen.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        }
        await button(page, participant.send).press('Enter')
        await expect(family.locator('.pair.reply')).toHaveCount(count)
        await expect(family.locator('.pair.reply blockquote').first()).toHaveText(replies[other])
        await expect(family.locator('.pair.reply blockquote').first()).toHaveAttribute('lang', htmlLang(other))
      }
      expect(frames.some(frame => frame.includes('"translate"'))).toBe(false)
      await button(page, participant.end).click()
      await page.locator('button.end').click()
      await expect(button(page, participant.home)).toBeVisible()
    } finally { await context.close() }
  })

test('two private profiles have separate shortcuts and drafts, and the participant can keep the original', async ({ page, browser }) => {
  const context = await browser.newContext(phone)
  const family = await context.newPage()
  const frames: string[] = []
  page.on('websocket', ws => ws.on('framesent', frame => frames.push(String(frame.payload))))
  family.on('websocket', ws => ws.on('framereceived', frame => frames.push(String(frame.payload))))
  try {
    await join(page, family)
    await ask(family, prompts['en-IN'])
    const profiles = page.locator('.profiles')
    await profiles.locator('summary').click()
    await button(page, en.add).tap()
    await page.getByLabel(en.name).fill('Daughter')
    await profiles.locator('select').selectOption('kn-IN')
    await page.getByLabel(en.address).fill('ಮಗಳೇ')
    await page.getByLabel(en.phrase + ' 1').fill('ಭಾನುವಾರ ಬಾ.')
    await profiles.locator('select').selectOption('ml-IN')
    await page.getByLabel(en.address).fill('മോളേ')
    await button(page, en.save).tap()
    await page.locator('article select').selectOption('kn-IN')
    await button(page, 'ಭಾನುವಾರ ಬಾ.').click()
    await expect(page.locator('textarea')).toHaveValue('ಭಾನುವಾರ ಬಾ.')
    await choose(page, 'spoken', 'ml-IN')
    await button(page, en.example).tap()
    await expect(page.getByLabel(en.preview)).toHaveValue('ഞായറാഴ്ച വാ.')
    await button(page, 'മോളേ').tap()
    await expect(page.getByLabel(en.preview)).toHaveValue('ഞായറാഴ്ച വാ. മോളേ')
    await verify(page)
    await button(page, en.add).click()
    await page.getByLabel(en.name).fill('Friend')
    await page.getByLabel(en.phrase + ' 1').fill('See you soon.')
    await button(page, en.save).click()
    await expect(page.locator('textarea')).toBeEmpty()
    await expect(button(page, 'See you soon.')).toBeVisible()
    await expect(button(page, 'ಮಗಳೇ')).toHaveCount(0)
    await expect(button(page, 'മോളേ')).toHaveCount(0)
    await expect(button(page, en.add)).toHaveCount(0)
    await button(page, 'Daughter').click()
    await expect(page.getByLabel('Your draft')).toHaveValue('ಭಾನುವಾರ ಬಾ.')
    await expect(page.getByLabel(en.preview)).toBeEmpty()
    await expect(button(page, 'Send text')).toBeDisabled()
    await button(page, en.useOriginal).click()
    await button(page, 'ಮಗಳೇ').tap()
    await expect(page.getByLabel('Your draft')).toHaveValue('ಭಾನುವಾರ ಬಾ. ಮಗಳೇ')
    await expect(page.locator('.voice-review')).toContainText('My family phrases · Daughter')
    await expect(page.locator('#recipient')).toHaveText('For · Connected family member')
    await expect(button(page, 'Send text')).toHaveAccessibleDescription(/Connected family member/)
    const privateWords = ['Daughter', 'Friend', 'See you soon.', 'ಮಗಳೇ', 'മോളേ', 'ಭಾನುವಾರ ಬಾ.', 'ഞായറാഴ്ച വാ.']
    for (const word of privateWords) {
      expect(frames.some(frame => frame.includes(word))).toBe(false)
      expect(await page.evaluate(word => JSON.stringify([localStorage, sessionStorage]).includes(word), word)).toBe(false)
    }
    await page.getByLabel('Your draft').fill('ಭಾನುವಾರ ಬಾ, ಮಗಳೇ.')
    await button(page, 'Send text').tap()
    await expect(family.locator('.pair.reply blockquote')).toHaveText('ಭಾನುವಾರ ಬಾ, ಮಗಳೇ.')
    await page.reload()
    await profiles.locator('summary').click()
    await expect(button(page, en.add)).toBeVisible()
    await expect(button(page, 'Daughter')).toHaveCount(0)
  } finally { await context.close() }
})

test('reading needs consent, a new spoken language and voice need review and only the final Speak reaches playback',
  async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    const calls: string[] = []
    const frames: string[] = []
    family.on('websocket', ws => ws.on('framereceived', f => frames.push(String(f.payload))))
    const server = await pair(page, family, async (url, init) => {
      const body = JSON.parse(String(init!.body))
      if (String(url).endsWith('/translate')) {
        const { input, source_language_code: source, target_language_code: target } = body
        calls.push(source + '/' + target)
        return Response.json({ source_language_code: source, translated_text: practiceTranslation({ input, source, target }) })
      }
      calls.push(body.text + '/' + body.speaker)
      return Response.json({ request_id: null, audios: [wav(2205)] })
    }, true, 'translate')
    try {
      await ask(family, prompts['en-IN'])
      await choose(page, 'reading', 'ml-IN')
      await expect(page.getByText(en.unavailable)).toBeVisible()
      await expect(button(page, en.translate)).toHaveCount(0)
      await button(family, en.allow).tap()
      await button(page, en.translate).tap()
      await expect(page.getByLabel(en.note)).toHaveValue(prompts['ml-IN'])
      await page.locator('article select').selectOption('kn-IN')
      await page.getByLabel('Your draft').fill(replies['kn-IN'])
      await choose(page, 'spoken', 'ml-IN')
      await button(page, en.translate).tap()
      await expect(page.getByLabel(en.preview)).toHaveValue(replies['ml-IN'])
      await expect(button(page, 'Speak')).toBeDisabled()
      await verify(page)
      await expect(button(page, 'Speak')).toBeEnabled()
      await choose(page, 'spoken', 'en-IN')
      await expect(button(page, 'Speak')).toBeDisabled()
      await expect(page.getByLabel(en.preview)).toBeEmpty()
      await button(page, en.translate).tap()
      await expect(page.getByLabel(en.preview)).toHaveValue(replies['en-IN'])
      await verify(page)
      await button(page, 'Change voice').tap()
      await button(page, 'Dev').tap()
      await expect(button(page, 'Speak')).toBeDisabled()
      await expect(page.getByLabel(en.preview)).toBeEmpty()
      await page.getByLabel(en.preview).fill('Come on Sunday at 5.')
      await verify(page)
      await page.getByLabel(en.preview).fill('Come on Sunday at 5:30.')
      await expect(button(page, 'Speak')).toBeDisabled()
      await verify(page)
      await expect(page.locator('.source h2')).toHaveText(prompts['en-IN'])
      await expect(page.locator('.selection')).toContainText('English · Dev')
      expect(calls).toEqual(['en-IN/ml-IN', 'kn-IN/ml-IN', 'kn-IN/en-IN'])
      expect(frames.some(f => [...Object.values(replies), '5:30'].some(word => f.includes(word)))).toBe(false)
      await expect(button(family, 'Play')).toHaveCount(0)
      await button(page, 'Speak').tap()
      await button(family, 'Play').tap()
      await expect(family.locator('.pair.reply blockquote')).toHaveText('Come on Sunday at 5:30.')
      await expect(family.locator('.pair.reply h3')).toHaveText(prompts['en-IN'])
      await expect(family.locator('.pair.reply')).toContainText('Dev')
      expect(calls.slice(3)).toEqual(['Come on Sunday at 5:30./dev_en_conversational'])
    } finally { await context.close(); await server.close() }
  })

for (const job of ['translation', 'speech'] as const) test('Monday interrupts the Sunday reply during ' + job,
  async ({ page, browser }) => {
    const family = await browser.newPage(phone)
    const delayed = deferred<Response>()
    const signals: AbortSignal[] = []
    const server = await pair(page, family, async (_, init) => {
      signals.push(init!.signal!)
      return delayed.promise
    }, true, 'translate')
    const original = prompts['kn-IN']
    const second = 'Or should I come on Monday?'
    const words = replies['ml-IN']
    try {
      await button(family, 'New question').tap()
      await family.locator('main select').selectOption('kn-IN')
      await family.locator('textarea').fill(original)
      await button(family, 'Send question').tap()
      await page.locator('article select').selectOption('ml-IN')
      await page.locator('textarea').fill(words)
      if (job === 'translation') {
        await choose(page, 'spoken', 'en-IN')
        await button(page, en.translate).tap()
      } else await button(page, 'Speak').tap()
      await expect.poll(() => signals.length).toBe(1)
      await ask(family, second)
      await expect.poll(() => signals[0]?.aborted).toBe(true)
      delayed.resolve(Response.json(job === 'speech' ? { audios: [wav(2205)] }
        : { source_language_code: 'ml-IN', translated_text: replies['en-IN'] }))
      await expect(button(page, 'Speak')).toHaveCount(0)
      await expect(button(page, 'Send text')).toHaveCount(0)
      await expect(page.locator('article').filter({ hasText: original })).toContainText(words)
      await button(page, 'Continue reply').tap()
      await expect(page.getByLabel('Your draft')).toHaveValue(words)
      await expect(page.locator('.compose .source')).toContainText(original)
      if (job === 'translation') {
        await expect(page.getByLabel(en.preview)).toBeEmpty()
        await expect(button(page, 'Send text')).toBeDisabled()
        await button(page, en.useOriginal).tap()
      }
      await expect(family.locator('.pair, .ready-audio')).toHaveCount(0)
      await button(page, 'Send text').tap()
      await expect(family.locator('.pair h3')).toHaveText(original)
      await expect(family.locator('.pair blockquote')).toHaveText(words)
      await expect(family.getByRole('heading', { name: second })).toBeVisible()
      await expect(button(family, 'Play')).toHaveCount(0)
      expect(signals).toHaveLength(1)
    } finally {
      delayed.resolve(new Response(null, { status: 503 }))
      await family.close()
      await server.close()
    }
  })

for (const action of ['edit', 'interrupt', 'failure', 'timeout']) test('private independent translation · ' + action,
  async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    const response = deferred<Response>()
    const calls: AbortSignal[] = []
    const server = await pair(page, family, async (_, init) => {
      calls.push(init!.signal!)
      return action === 'failure' ? new Response('private provider detail', { status: 422 }) : response.promise
    }, false, 'translate')
    try {
      await button(page, copy['en-IN'].initiate).tap()
      const editor = page.getByLabel('Your message')
      await editor.fill('Yes')
      await choose(page, 'spoken', 'kn-IN')
      await button(page, en.translate).tap()
      await expect.poll(() => calls.length).toBe(1)
      if (action === 'edit') await editor.fill('No')
      if (action === 'interrupt') {
        await ask(family, 'ಭಾನುವಾರದ ಬದಲು Monday വരട്ടേ?')
        await expect(button(page, 'Speak')).toHaveCount(0)
        await button(page, copy['en-IN'].continueMessage).click()
      }
      if (action === 'failure' || action === 'timeout') {
        await expect(page.getByText(en.unavailable)).toBeVisible({ timeout: 9000 })
        await expect(page.getByText('private provider detail')).toHaveCount(0)
      }
      if (action !== 'failure') await expect.poll(() => calls[0]?.aborted).toBe(true)
      response.resolve(Response.json({ source_language_code: 'en-IN', translated_text: 'ಹೌದು' }))
      await expect(editor).toHaveValue(action === 'edit' ? 'No' : 'Yes')
      await expect(page.getByLabel(en.preview)).toBeEmpty()
      await expect(button(page, 'Send text')).toBeDisabled()
      await expect(family.locator('.pair')).toHaveCount(0)
      const manual = action === 'edit' ? 'ಇಲ್ಲ' : 'ಹೌದು'
      await page.getByLabel(en.preview).fill(manual)
      await verify(page)
      await button(page, 'Send text').tap()
      await expect(family.locator('.pair.message blockquote')).toHaveText(manual)
      await expect(page.locator('.compose')).toHaveCount(0)
      expect(calls).toHaveLength(1)
    } finally { await context.close(); await server.close() }
  })

test('returning to Sunday clears approval, keeps a bare yes and waits for an explicitly chosen contextual phrase',
  async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    const chosen = 'Come on Sunday, dear.'
    const monday = 'ಭಾನುವಾರದ ಬದಲು Monday വരട്ടേ?'
    try {
      await join(page, family)
      await page.locator('.profiles summary').click()
      await button(page, en.add).tap()
      await page.getByLabel(en.name).fill('Daughter')
      await page.getByLabel(en.phrase + ' 1').fill(chosen)
      await button(page, en.save).tap()
      await ask(family, prompts['en-IN'])
      await page.locator('article select').selectOption('ml-IN')
      await page.getByLabel('Your draft').fill('അതെ')
      await choose(page, 'spoken', 'en-IN')
      await button(page, en.example).tap()
      await expect(page.getByLabel(en.preview)).toHaveValue('Yes')
      await verify(page)
      await button(page, 'Hold my turn').tap()
      await ask(family, monday)
      await expect(button(page, 'Send text')).toHaveCount(0)
      await button(page, 'Continue reply').click()
      await expect(page.getByText(en.earlier)).toBeVisible()
      await expect(page.getByLabel('Your draft')).toHaveValue('അതെ')
      await expect(page.getByLabel(en.preview)).toBeEmpty()
      await expect(button(page, 'Send text')).toBeDisabled()
      await button(page, en.example).tap()
      await expect(page.getByLabel(en.preview)).toHaveValue('Yes')
      await page.getByLabel(en.preview).clear()
      await button(page, chosen).tap()
      await expect(page.getByLabel(en.preview)).toHaveValue(chosen)
      await expect(family.getByText(chosen)).toHaveCount(0)
      await verify(page)
      await expect(page.locator('.verification h3')).toHaveText(prompts['en-IN'])
      await button(page, 'Send text').click()
      await expect(family.locator('.pair.reply blockquote')).toHaveText(chosen)
      await expect(family.locator('.pair.reply h3')).toHaveText(prompts['en-IN'])
      await expect(family.getByText(monday)).toBeVisible()
    } finally { await context.close() }
  })
