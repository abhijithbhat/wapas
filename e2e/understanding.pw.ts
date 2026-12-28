import { expect, test, type Page } from '@playwright/test'
import { firstUse } from '../src/client/first-use-copy.ts'
import { storyCopy } from '../src/client/story-copy.ts'
import { understandingCopy } from '../src/client/understanding-copy.ts'
import { translationCopy } from '../src/client/translation-copy.ts'
import { familyLocales } from './fixtures.ts'
import { htmlLang, languageInfo, languages } from '../src/languages.ts'
import { yes } from '../src/translation.ts'
import { deferred, wav } from '../tests/wav.ts'
import { ask, pair } from './pair.ts'
import { copy } from '../src/client/copy.ts'

const en = copy['en-IN']
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const click = (p: Page, name: string) => btn(p, name).click()
const sunday = 'Shall I come on Sunday?'
const monday = 'You mean Monday after lunch?'
const words = 'Yes, after lunch.'
const correction = 'I meant Sunday after lunch. Monday is still undecided.'

async function join(page: Page, family: Page) {
  await page.goto('/')
  await click(page, en.create)
  await family.goto(await page.getByLabel(en.link).inputValue())
  await click(family, en.join)
  await expect(btn(family, en.ask)).toBeEnabled()
}

// Closing a tab leaves a seat reserved. Release shared Practice rooms explicitly.
async function endRoom(page: Page, family: Page) {
  try {
    if (await page.locator('.room-bar button.quiet').isVisible()) {
      await page.locator('.room-bar button.quiet').click()
      await page.locator('button.end').click()
      await expect(page.locator('.room-bar')).toHaveCount(0)
    }
  } finally { await family.close() }
}

test('Sunday misunderstanding is private until reviewed and clarified without losing a held draft', async ({ page, browser }) => {
  const family = await browser.newPage({ viewport: { width: 360, height: 800 } })
  try {
    await join(page, family)
    await ask(family, sunday)
    await page.locator('textarea').fill(words)
    await click(page, en.send)
    await ask(family, 'Bring tea?')
    await click(page, en.answer)
    await page.locator('textarea').fill('Private tea draft')
    await click(page, en.hold)
    await expect(family.locator('.holding')).toContainText('Bring tea?')
    await expect(btn(family, 'Check my understanding')).toBeVisible({ timeout: 1500 })
    await click(family, 'Check my understanding')
    await family.locator('textarea').fill(monday)
    await expect(btn(family, 'Send my understanding')).toHaveCount(0)
    await click(family, en.review)
    await expect(page.locator('main')).not.toContainText(monday)
    await click(family, 'Send my understanding')
    const check = page.locator('.check-request')
    for (const text of [sunday, words, monday]) await expect(check).toContainText(text)
    await click(page, 'Give me a moment')
    await expect(family.locator('.check-record')).toContainText('Give me a moment')
    await click(page, 'Let me clarify')
    await page.getByLabel(en.clarify).fill(correction)
    await expect(family.locator('main')).not.toContainText(correction)
    await click(page, en.send)
    for (const p of [page, family]) {
      await expect(p.locator('.pair.clarification')).toContainText(correction)
      await expect(p.locator('.pair.clarification')).toContainText(monday)
      await expect(p.locator('.pair.reply')).toContainText(words)
      await expect(p.locator('.check-record')).toContainText('Clarified')
    }
    await expect(family.locator('.holding')).toContainText('Bring tea?')
    await expect(family.locator('main')).not.toContainText('Private tea draft')
    await click(page, en.back)
    await expect(page.locator('textarea')).toHaveValue('Private tea draft')
  } finally { await endRoom(page, family) }
})

const c = understandingCopy['en-IN']
const tr = translationCopy['en-IN']
async function sendCheck(family: Page, text: string) {
  await click(family, c.ask)
  await family.locator('#question').fill(text)
  await click(family, en.review)
  await click(family, c.send)
}
async function reply(page: Page, family: Page) {
  await ask(family, sunday)
  await page.locator('#draft').fill(words)
  await click(page, en.send)
  await sendCheck(family, monday)
  await expect(page.locator('.check-request')).toContainText(monday)
}

test('a negated time in an independent message stays unconfirmed through dismissal and another question', async ({ page, browser }) => {
  const family = await browser.newPage()
  const message = 'Please do not pick me up at 5:30.'
  const meaning = 'So no pickup at 5:30?'
  try {
    await join(page, family)
    await click(page, en.initiate)
    await page.locator('#draft').fill(message)
    await click(page, en.send)
    await click(family, c.ask)
    await family.locator('#question').fill('Private discarded interpretation')
    await click(family, en.review)
    await expect(family.locator('.ask-panel h1')).toBeFocused()
    await click(family, storyCopy['en-IN'].edit)
    await expect(family.locator('#question')).toBeFocused()
    await family.locator('#question').fill(meaning)
    await click(family, en.review)
    await click(family, c.send)
    await expect(page.locator('.check-request')).toContainText(message)
    await btn(page, c.dismiss).press('Enter')
    await expect(page.locator('.check-request')).toHaveCount(0)
    await expect(family.locator('.check-record')).toContainText(c.pending)
    await ask(family, 'Where is the spare key?')
    await expect(page.locator('.check-record')).toContainText(c.pending)
    await btn(page, c.reopen).press('Enter')
    await expect(page.locator('.check-request')).toBeFocused()
    await expect(page.locator('.check-meaning')).toContainText(meaning)
    await btn(page, c.right).press('Enter')
    for (const p of [page, family]) {
      await expect(p.locator('.check-record')).toContainText(c.confirmed)
      await expect(p.locator('.pair.message')).toContainText(message)
      await expect(p.locator('main')).toContainText('Where is the spare key?')
      await expect(p.locator('main')).not.toContainText('Private discarded')
      await expect(btn(p, c.right)).toHaveCount(0)
    }
  } finally { await endRoom(page, family) }
})

test('new input pauses an open request and a revised source closes it without confirmation', async ({ page, browser }) => {
  const family = await browser.newPage()
  try {
    await join(page, family)
    await reply(page, family)
    await click(family, en.ask)
    await expect(btn(page, c.right)).toHaveCount(0)
    await family.locator('#question').fill('What time is the bus?')
    await click(family, en.confirm)
    await expect(page.locator('.check-request')).toContainText(sunday)
    await family.locator('.pair.reply').getByRole('button', { name: en.correct }).click()
    await family.locator('#question').fill('Did I say Saturday?')
    await click(family, en.save)
    for (const p of [page, family]) {
      await expect(p.locator('.check-record')).toContainText(c.changed)
      await expect(p.locator('.check-record')).not.toContainText(c.confirmed)
      await expect(p.locator('.pair.reply')).toContainText(sunday)
      await expect(p.locator('.check-request')).toHaveCount(0)
    }
  } finally { await endRoom(page, family) }
})

async function fits(p: Page) {
  const issues = await p.evaluate(() => {
    const errors = []
    if (document.documentElement.scrollWidth > innerWidth) errors.push('overflow')
    for (const el of document.querySelectorAll('.check-request :is(button,summary,select), .ask-panel button, .check-start, .story-controls button')) {
      const { width, height } = el.getBoundingClientRect()
      if (width && (width < 48 || height < 48 || el.scrollWidth > el.clientWidth + 1)) errors.push(el.tagName + ' ' + el.className)
    }
    return errors
  })
  expect(issues).toEqual([])
}

for (const { code } of languages) {
  test('optional Sunday continuation after four actions · ' + code, async ({ page }) => {
    const t = copy[code], s = storyCopy[code], check = understandingCopy[code]
    const press = (name: string) => btn(page, name).press('Enter')
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/')
    await page.locator('header select').selectOption(code)
    for (const name of [firstUse[code].try, yes[code], s.finish, t.send]) await press(name)
    await expect(page.locator('.received.reply blockquote')).toHaveText(yes[code])
    await expect(btn(page, s.done)).toBeVisible()
    await fits(page)
    await press(check.more)
    await expect(page.locator('#example-meaning')).toContainText(check.misheard)
    await press(check.send)
    await expect(page.locator('.private-view')).toContainText(check.misheard)
    await press(check.clarify)
    await press(check.fix)
    await expect(page.locator('#practice-draft')).toHaveValue(check.fix)
    await press(t.review)
    await press(t.send)
    await expect(page.locator('.family-view .clarification blockquote')).toHaveText(check.fix)
    await press(s.return)
    await expect(page.locator('.private-view .clarification blockquote')).toHaveText(check.fix)
    await press(s.peek)
    await expect(page.locator('.family-view .clarification blockquote')).toHaveText(check.fix)
    await expect(page.locator('.incoming').last()).toContainText(t.pending)
    await fits(page)
  })

  test('private checks at 200% across listener languages · ' + code, async ({ page, browser }) => {
    const family = await browser.newPage()
    const speaker = understandingCopy[code]
    try {
      await join(page, family)
      await page.locator('header select').selectOption(code)
      for (const p of [page, family]) {
        await p.setViewportSize({ width: 320, height: 820 })
        await p.addStyleTag({ content: ':root { font-size: 200% }' })
      }
      for (const { code: from } of familyLocales(code)) {
        const guest = understandingCopy[from]
        await family.locator('header select').selectOption(from)
        await click(page, copy[code].initiate)
        await page.locator('#draft').fill(yes[code])
        await click(page, copy[code].send)
        await click(family, guest.ask)
        await family.locator('#question').fill(guest.misheard)
        await click(family, copy[from].review)
        await fits(family)
        await click(family, guest.send)
        const panel = page.locator('.check-request')
        await expect(panel.locator('.check-meaning p')).toHaveAttribute('lang', htmlLang(from))
        await panel.locator('summary').click()
        if (from !== code) {
          await click(page, translationCopy[code].example)
          await expect(panel.locator('textarea')).toHaveValue(speaker.misheard)
          await expect(panel.locator('textarea')).toHaveAttribute('lang', htmlLang(code))
          await panel.locator('textarea').fill('Unshared reading')
          await expect(family.locator('main')).not.toContainText('Unshared reading')
        } else await expect(panel.locator('textarea')).toHaveCount(0)
        await fits(page)
        await click(page, speaker.right)
        await expect(family.locator('.check-record').first()).toContainText(guest.confirmed)
        await expect(family.locator('.check-record').first()).toContainText(guest.misheard)
      }
    } finally { await endRoom(page, family) }
  })
}

test('a private reading needs consent, ignores late translation and never implies agreement', async ({ page, browser }) => {
  const family = await browser.newPage()
  const delayed = deferred<Response>()
  const jobs: AbortSignal[] = []
  const translation = 'ನೀವು ಹೇಳಿದ್ದು ಸೋಮವಾರ ಊಟದ ನಂತರವೇ?'
  const result = () => Response.json({ source_language_code: 'en-IN', translated_text: translation })
  const server = await pair(page, family, async (_url, init) => {
    const { input } = JSON.parse(String(init!.body))
    expect(input).toBe(monday)
    jobs.push(init!.signal!)
    return jobs.length === 1 ? delayed.promise : result()
  }, true, 'translate')
  try {
    await reply(page, family)
    const reader = page.locator('.check-reader')
    const open = async () => {
      await reader.locator('summary').click()
      await reader.locator('select').selectOption('kn-IN')
    }
    await open()
    await expect(reader).toContainText(tr.unavailable)
    expect(jobs).toHaveLength(0)
    await click(family, tr.allow)
    await expect(reader.locator('summary')).toBeVisible()
    await open()
    await click(page, tr.translate)
    await expect.poll(() => jobs.length).toBe(1)
    await reader.locator('textarea').fill('ನನ್ನ ಟಿಪ್ಪಣಿ')
    await expect.poll(() => jobs[0]?.aborted).toBe(true)
    delayed.resolve(result())
    await expect(reader.locator('textarea')).toHaveValue('ನನ್ನ ಟಿಪ್ಪಣಿ')
    await reader.locator('textarea').clear()
    await click(page, tr.translate)
    await expect(reader.locator('textarea')).toHaveValue(translation)
    await expect(family.locator('main')).not.toContainText(translation)
    await click(family, tr.revoke)
    await expect(reader.locator('textarea')).toHaveCount(0)
    await expect(family.locator('.check-record')).toContainText(c.pending)
    expect(jobs).toHaveLength(2)
  } finally {
    delayed.resolve(result())
    await family.close()
    await server.close()
  }
})

test('spoken clarification stays pending through Play and only a delivered clarification closes the check', async ({ page, browser }) => {
  const family = await browser.newPage()
  const calls: string[] = []
  const server = await pair(page, family, async (_url, init) => {
    calls.push(JSON.parse(String(init!.body)).text)
    return Response.json({ audios: [wav(2205)] })
  }, true)
  try {
    await reply(page, family)
    await click(page, c.clarify)
    await page.locator('#draft').fill(correction)
    expect(calls).toHaveLength(0)
    await click(page, en.speak)
    await expect(btn(family, en.play)).toBeVisible()
    await expect(family.locator('.ready-audio .check-meaning')).toContainText(monday)
    await expect(family.locator('.check-record')).toContainText(c.pending)
    await expect(family.locator('.pair.clarification')).toHaveCount(0)
    await click(family, en.play)
    for (const p of [page, family]) {
      await expect(p.locator('.pair.clarification')).toContainText(correction)
      await expect(p.locator('.check-record')).toContainText(c.clarified)
      await expect(p.locator('.check-record')).not.toContainText(c.confirmed)
    }
    expect(calls).toEqual([correction])
  } finally { await family.close(); await server.close() }
})

test('reconnect keeps the private wording, requires review again and keeps multiple checks separate', async ({ page, browser }) => {
  const family = await browser.newPage()
  try {
    await join(page, family)
    await reply(page, family)
    await click(page, en.initiate)
    await page.locator('#draft').fill('Dinner at six.')
    await click(page, en.send)
    await click(family, c.ask)
    await family.locator('#question').fill('Six this evening?')
    await click(family, en.review)
    await family.context().setOffline(true)
    await expect(page.getByText(en.disconnected)).toBeVisible()
    await family.context().setOffline(false)
    await expect(btn(family, en.resume)).toBeEnabled()
    await expect(family.locator('#question')).toHaveValue('Six this evening?')
    await expect(page.locator('main')).not.toContainText('Six this evening?')
    await click(family, en.resume)
    await expect(btn(family, c.send)).toHaveCount(0)
    await click(family, en.review)
    await click(family, c.send)
    await expect(page.locator('.check-request')).toHaveCount(1)
    await expect(page.locator('.check-request')).toContainText('Dinner at six.')
    await click(page, c.reopen)
    await expect(page.locator('.check-request')).toContainText(monday)
    await click(page, c.dismiss)
    await expect(page.locator('.check-request')).toContainText('Six this evening?')
    await click(page, c.right)
    await expect(family.locator('.pair.message')).toContainText(c.confirmed)
    await expect(family.locator('.pair.reply')).toContainText(c.pending)
  } finally { await endRoom(page, family) }
})

test('a translated clarification needs fresh approval of the exact final wording', async ({ page, browser }) => {
  const family = await browser.newPage()
  try {
    await join(page, family)
    await reply(page, family)
    await click(page, c.clarify)
    await page.locator('#draft').fill(correction)
    const panel = page.locator('.translation.spoken')
    const preview = page.getByLabel(tr.preview)
    for (const target of ['kn-IN', 'ml-IN'] as const) {
      await panel.locator('.language-toggle').click()
      await panel.getByRole('button', { name: languageInfo(target).label, exact: true }).click()
      await click(page, tr.example)
      await expect(preview).toHaveValue(/.+/)
      await expect(preview).toHaveAttribute('lang', target)
      await expect(btn(page, en.send)).toBeDisabled()
      for (const box of await page.locator('.verification input').all()) await box.check()
      await expect(btn(page, en.send)).toBeEnabled()
    }
    const exact = 'ഞായറാഴ്ച ഉച്ചയ്ക്ക് ശേഷം വരൂ. തിങ്കളാഴ്ചയുടെ കാര്യം പറയാം.'
    await preview.fill(exact)
    await expect(btn(page, en.send)).toBeDisabled()
    await expect(family.locator('main')).not.toContainText(exact)
    for (const box of await page.locator('.verification input').all()) await box.check()
    await click(page, en.send)
    await expect(family.locator('.pair.clarification blockquote')).toHaveText(exact)
    await expect(family.locator('.pair.clarification')).toContainText(monday)
    await expect(family.locator('.check-record')).toContainText(c.clarified)
  } finally { await endRoom(page, family) }
})
