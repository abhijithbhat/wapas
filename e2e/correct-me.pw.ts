import { expect, test, type Page } from '@playwright/test'
import { ask, pair } from './pair.ts'
import { deferred, ownerFixture, wav } from '../tests/wav.ts'
import { familyLocales } from './fixtures.ts'
import { phrasesFor } from '../src/local-examples.ts'
import { languages, htmlLang, languageInfo, type Language } from '../src/languages.ts'
import { copy } from '../src/client/copy.ts'
import { translationCopy } from '../src/client/translation-copy.ts'
import { roomLifetime } from '../src/server/guard.ts'

const en = copy['en-IN']
const tr = translationCopy['en-IN']
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true }
test.use(phone)
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const box = (page: Page, name: string) => page.getByRole('textbox', { name, exact: true })
async function join(page: Page, family: Page) {
  await page.goto('/')
  await button(page, 'Create room').click()
  await family.goto(await box(page, 'Family link').inputValue())
  await button(family, 'Join as family').click()
  await expect(button(family, 'New question')).toBeEnabled()
}

for (const [question, original, next, draft, clarification] of [
  ['Shall I come on Sunday?', 'Yes.', 'Would Monday be better?', 'I have plans then.', 'I meant Sunday, not Monday.'],
  ['Where are the library books?', 'On the shelf.', 'Are the lights working?', 'I need to check.', 'I meant the shelf by the window.'],
] as const) test('Correct Me keeps the pending draft and hold after ' + question, async ({ page, browser }) => {
  const context = await browser.newContext(phone)
  const family = await context.newPage()
  const frames: string[] = []
  family.on('websocket', socket => socket.on('framereceived', event => frames.push(String(event.payload))))
  try {
    await join(page, family)
    await ask(family, question)
    await box(page, 'Your draft').fill(original)
    await button(page, 'Send text').tap()
    await expect(family.locator('.pair.reply blockquote')).toHaveText(original)
    await ask(family, next)
    await button(page, 'Reply to this').tap()
    await box(page, 'Your draft').fill(draft)
    await button(page, 'Hold my turn').tap()
    await expect(family.locator('.holding h3')).toHaveText(next)
    const correct = button(page, 'Correct Me')
    await expect(correct).toBeVisible({ timeout: 1800 })
    await expect(button(family, 'Correct Me')).toHaveCount(0)
    await expect(correct).toBeEnabled()
    await correct.press('Enter')
    await expect(page.locator('.compose .reference')).toContainText(question)
    await expect(page.locator('.compose .reference')).toContainText(original)
    const editor = box(page, 'Your clarification')
    await expect(editor).toBeFocused()
    await editor.fill(clarification)
    await editor.press('Enter')
    await editor.fill(clarification)
    await expect(family.locator('.pair')).toHaveCount(1)
    expect(frames.some(frame => frame.includes(draft) || frame.includes(clarification))).toBe(false)
    await button(page, 'Send text').evaluate(el => {
      const send = el as HTMLButtonElement
      send.click()
      send.click()
    })
    for (const screen of [family, page]) {
      await expect(screen.locator('.pair')).toHaveCount(2)
      await expect(screen.locator('.pair.reply blockquote')).toHaveText(original)
      const linked = screen.locator('.pair.clarification')
      await expect(linked.getByRole('heading', { name: 'Clarification', exact: true })).toBeVisible()
      await expect(linked.locator('.reference')).toContainText(original)
      await expect(linked.locator('.reference')).toContainText(question)
      await expect(linked.locator('blockquote')).toHaveText(clarification)
    }
    await expect(family.locator('.holding h3')).toHaveText(next)
    await expect(box(page, 'Your draft')).toHaveValue(draft)
    await expect(page.locator('.compose .source')).toContainText(next)
    expect(frames.some(frame => frame.includes(draft))).toBe(false)
  } finally { await context.close() }
})

async function standalone(page: Page, family: Page, original = 'My blue scarf is missing.') {
  await button(page, en.initiate).click()
  await box(page, en.myMessage).fill(original)
  await button(page, en.send).click()
  await expect(family.locator('.pair.message blockquote')).toHaveText(original)
}

async function spoken(page: Page, code: Language) {
  const panel = page.locator('.translation.spoken')
  await panel.locator('.language-toggle').click()
  await panel.getByRole('button', { name: languageInfo(code).label, exact: true }).click()
}

test('standalone clarification preserves both drafts, cancels, survives reconnect and never leaks private work',
  async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    const frames: string[] = []
    family.on('websocket', ws => ws.on('framereceived', f => frames.push(String(f.payload))))
    try {
      await join(page, family)
      await standalone(page, family)
      await ask(family, 'Where should I park?')
      await box(page, en.draft).fill('Private parking draft')
      await button(page, en.initiate).click()
      await box(page, en.myMessage).fill('Private reminder')
      await button(page, en.correctMe).click()
      const editor = box(page, en.clarify)
      await expect(editor).toBeEmpty()
      await editor.dispatchEvent('compositionstart')
      await editor.fill('ಖಾಸಗಿ')
      await editor.press('Enter')
      await expect(button(page, en.send)).toBeDisabled()
      await editor.dispatchEvent('compositionend')
      await button(page, en.cancelClarification).click()
      await expect(box(page, en.myMessage)).toBeFocused()
      await expect(box(page, en.myMessage)).toHaveValue('Private reminder')
      await button(page, en.correctMe).click()
      await expect(editor).toBeEmpty()
      await editor.fill('I meant the green scarf.')
      await context.setOffline(true)
      await expect(page.getByText(en.disconnected)).toBeVisible()
      await context.setOffline(false)
      await expect(button(family, en.ask)).toBeEnabled()
      await expect(button(page, en.send)).toHaveCount(0)
      await expect(family.locator('.pair')).toHaveCount(1)
      expect(frames.some(frame => frame.includes('green scarf'))).toBe(false)
      await button(page, en.reviewClarification).click()
      await expect(editor).toHaveValue('I meant the green scarf.')
      await expect(page.locator('.compose .reference')).not.toContainText('park')
      await button(page, en.send).click()
      await family.reload()
      await expect(family.locator('.pair.clarification blockquote')).toHaveText('I meant the green scarf.')
      await expect(family.locator('.pair.clarification .reference')).toContainText('My blue scarf is missing.')
      await expect(family.locator('.pair.reply')).toHaveCount(0)
      await expect(family.getByRole('heading', { name: 'Where should I park?' })).toBeVisible()
      await expect(button(page, en.correctMe)).toHaveCount(1)
      await button(page, en.continueMessage).click()
      await expect(box(page, en.myMessage)).toHaveValue('Private reminder')
      await button(page, en.cancelMessage).click()
      await button(page, en.back).click()
      await expect(box(page, en.draft)).toHaveValue('Private parking draft')
      expect(frames.some(f => f.includes('Private') || f.includes('ಖಾಸಗಿ'))).toBe(false)
    } finally { await context.close() }
  })

const wording = {
  ...phrasesFor('polite'),
  'en-IN': 'Please come on Sunday.', 'kn-IN': 'ಭಾನುವಾರ ಬನ್ನಿ.', 'ml-IN': 'ഞായറാഴ്ച വരൂ.',
}
for (const { code } of languages) test('clarify at 200% with family languages · ' + code,
  async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    const t = copy[code]
    const labels = translationCopy[code]
    try {
      await join(page, family)
      await standalone(page, family, 'Sunday at 5:30.')
      await page.locator('header select').selectOption(code)
      for (const screen of [page, family]) {
        await screen.setViewportSize({ width: 320, height: 820 })
        await screen.addStyleTag({ content: ':root {font-size: 200%}' })
      }
      let count = 0
      for (const { code: other } of familyLocales(code)) {
        await family.locator('header select').selectOption(other)
        const correct = button(page, t.correctMe)
        expect((await correct.boundingBox())!.height).toBeGreaterThanOrEqual(48)
        await correct.tap()
        await expect(box(page, t.clarify)).toBeFocused()
        await box(page, t.clarify).fill(wording[code])
        await spoken(page, other)
        if (code !== other) {
          await button(page, labels.example).click()
          await expect(box(page, labels.preview)).toHaveValue(wording[other])
          await expect(button(page, t.send)).toBeDisabled()
          await expect(page.locator('.comparison p')).toHaveText(wording[code])
          for (const checkbox of await page.locator('.verification input').all()) await checkbox.check()
        } else await expect(page.locator('.translation textarea')).toHaveCount(0)
        await expect(page.locator('.compose')).toContainText(t.connectedFamily)
        await expect(family.locator('.pair.clarification')).toHaveCount(count)
        await button(page, t.send).tap()
        count++
        for (const [screen, lang] of [[page, code], [family, other]] as const) {
          const delivered = screen.locator('.pair.clarification')
          await expect(delivered).toHaveCount(count)
          await expect(delivered.first().locator('h3')).toHaveText(copy[lang].clarification)
          await expect(delivered.first().locator('blockquote')).toHaveText(wording[other])
          await expect(delivered.first().locator('blockquote')).toHaveAttribute('lang', htmlLang(other))
          expect(await screen.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        }
        await expect(correct).toBeFocused()
      }
      await button(page, t.end).click()
      await page.locator('button.end').click()
      await expect(button(page, t.home)).toBeVisible()
    } finally { await context.close() }
  })

test('late translation and corrected source pause the private wording and force a fresh review', async ({ page, browser }) => {
  const context = await browser.newContext(phone)
  const family = await context.newPage()
  const response = deferred<Response>()
  const calls: AbortSignal[] = []
  const server = await pair(page, family, async (_, init) => {
    calls.push(init!.signal!)
    const { input } = JSON.parse(String(init!.body))
    if (input === 'Shall I come on Sunday?') {
      return Response.json({ source_language_code: 'en-IN', translated_text: 'ನಾನು ಭಾನುವಾರ ಬರಲಾ?' })
    }
    return response.promise
  }, false, 'translate')
  try {
    await ask(family, 'Shall I come on Sunday?')
    await box(page, en.draft).fill('Yes')
    await button(page, en.send).click()
    await button(page, en.correctMe).click()
    const editor = box(page, en.clarify)
    await editor.fill(wording['kn-IN'])
    await spoken(page, 'en-IN')
    await button(page, tr.translate).click()
    await expect.poll(() => calls.length).toBe(1)
    await spoken(page, 'ml-IN')
    await expect.poll(() => calls[0]!.aborted).toBe(true)
    response.resolve(Response.json({ source_language_code: 'kn-IN', translated_text: wording['en-IN'] }))
    await expect(box(page, tr.preview)).toBeEmpty()
    await box(page, tr.preview).fill(wording['ml-IN'])
    for (const check of await page.locator('.verification input').all()) await check.check()
    await expect(button(page, en.speak)).toBeEnabled()
    await button(family, en.correct).click()
    await family.locator('#question').fill('ಸೋಮವಾರ Monday വരട്ടേ?')
    await expect(button(page, en.reviewClarification)).toBeDisabled()
    await button(family, en.save).click()
    await expect(button(page, en.speak)).toHaveCount(0)
    await button(page, en.reviewClarification).click()
    await expect(editor).toHaveValue(wording['kn-IN'])
    await expect(page.locator('.source .reference')).toContainText('Shall I come on Sunday?')
    await expect(page.locator('.source')).toContainText('ಸೋಮವಾರ Monday വരട്ടേ?')
    await expect(box(page, tr.preview)).toBeEmpty()
    await expect(button(page, en.send)).toBeDisabled()
    await expect(family.locator('.pair')).toHaveCount(1)
    await button(page, tr.useOriginal).click()
    const reading = page.locator('.translation.reading')
    await reading.locator('.language-toggle').click()
    await reading.getByRole('button', { name: 'ಕನ್ನಡ', exact: true }).click()
    await expect(button(page, tr.translate)).toHaveCount(0)
    await button(family, tr.allow).click()
    await button(page, tr.translate).click()
    await expect(box(page, tr.note)).toHaveValue('ನಾನು ಭಾನುವಾರ ಬರಲಾ?')
    await expect(family.getByText('ನಾನು ಭಾನುವಾರ ಬರಲಾ?')).toHaveCount(0)
    await button(page, en.send).click()
    await expect(family.locator('.pair.clarification blockquote')).toHaveText(wording['kn-IN'])
    await expect(family.locator('.pair.clarification .reference')).toContainText('Shall I come on Sunday?')
    await expect(button(family, en.correct)).toHaveCount(1)
    expect(calls).toHaveLength(2)
  } finally { await context.close(); await server.close() }
})

test('only the new words play once, either device can stop, and new input interrupts playback',
  async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    await family.addInitScript(() => {
      const stop = AudioBufferSourceNode.prototype.stop
      AudioBufferSourceNode.prototype.stop = function (when) {
        const data = document.documentElement.dataset
        data.stops = String(Number(data.stops ?? 0) + 1)
        return stop.call(this, when)
      }
    })
    const calls: string[] = []
    const server = await pair(page, family, async (_, init) => {
      calls.push(JSON.parse(String(init!.body)).text)
      return Response.json({ audios: [wav(220500)] })
    }, true)
    try {
      await standalone(page, family)
      const lines = ['I meant the green one.', 'It has a blue stripe.', 'It is by the door.']
      for (const [i, text] of lines.entries()) {
        await button(page, en.correctMe).click()
        await box(page, en.clarify).fill(text)
        await button(page, en.speak).tap()
        if (i === 0) {
          await expect(family.locator('section.panel .reference')).toContainText('My blue scarf is missing.')
          await expect(family.locator('.pair')).toHaveCount(1)
        }
        await expect(family.locator('.pair.clarification')).toHaveCount(i)
        await button(family, en.play).tap()
        await expect(family.locator('.pair.clarification')).toHaveCount(i + 1)
        await expect(family.locator('.pair.clarification').first()).toContainText(en.synthetic)
        await expect(button(page, en.stopAudio)).toBeVisible()
        await expect(button(family, en.stopAudio)).toBeVisible()
        if (i === 2) await ask(family, 'Where is the spare key?')
        else await button(i ? family : page, en.stopAudio).click()
        await expect(family.locator('html')).toHaveAttribute('data-stops', String(i + 1))
        await expect(button(page, en.stopAudio)).toHaveCount(0)
      }
      await family.reload()
      await expect(family.locator('.pair.clarification')).toHaveCount(3)
      await expect(button(family, en.play)).toHaveCount(0)
      expect(calls).toEqual(lines)
    } finally { await context.close(); await server.close() }
  })

for (const requested of [false, true]) test(
  'revoking personal speech withdraws a waiting clarification and preserves explicit text delivery · ' +
  (requested ? 'listener check' : 'Correct Me'),
  async ({ page, browser }) => {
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
      await standalone(page, family)
      if (requested) {
        await button(family, 'Check my understanding').click()
        await family.locator('#question').fill('The red scarf?')
        await button(family, en.review).click()
        await button(family, 'Send my understanding').click()
        await button(page, 'Let me clarify').click()
      } else await button(page, en.correctMe).click()
      const words = 'I meant my green scarf.'
      await box(page, en.clarify).fill(words)
      await page.getByRole('checkbox').check()
      for (const name of [en.allow, en.checkVoice, en.clearVoice, en.usePersonal, en.speak]) {
        await button(page, name).click()
      }
      await expect(button(family, en.play)).toBeVisible()
      await button(page, en.revokeVoice).click()
      await expect(button(family, en.play)).toHaveCount(0)
      await expect(family.locator('article.pair')).toHaveCount(1)
      await expect(box(page, en.clarify)).toHaveValue(words)
      await expect(button(page, en.speak)).toBeDisabled()
      expect(file.every(byte => byte === 0)).toBe(true)
      if (requested) await expect(family.locator('.check-record')).toContainText('No confirmation yet')
      await button(page, en.send).click()
      if (requested) await expect(family.locator('.check-record')).toContainText('Clarified')
      await expect(family.locator('.pair.clarification blockquote')).toHaveText(words)
      await expect(family.locator('.pair.clarification .voice')).toHaveCount(0)
      expect(calls).toBe(2)
    } finally { await context.close(); await server.close() }
  })

test('room expiry clears all targets and requires a deliberate fresh start', async ({ page, browser }) => {
  const context = await browser.newContext(phone)
  const family = await context.newPage()
  let now = Date.now()
  let calls = 0
  const server = await pair(page, family, async () => { calls++; return new Response(null) }, false, undefined, () => now)
  try {
    await standalone(page, family)
    await button(page, en.correctMe).click()
    await box(page, en.clarify).fill('Only in the old room.')
    now += roomLifetime
    for (const screen of [page, family]) {
      await expect(screen.getByRole('heading', { level: 1 })).toHaveText(en.expired)
      await expect(screen.getByRole('status').filter({ hasText: en.expired })).toBeVisible()
      await expect(screen.locator('.pair')).toHaveCount(0)
      await expect(button(screen, en.send)).toHaveCount(0)
    }
    await expect(page.getByText(en.expiredOriginal)).toBeVisible()
    await button(page, en.startSeparate).click()
    await family.goto(await box(page, 'Family link').inputValue())
    await button(family, en.join).click()
    await button(page, en.initiate).click()
    await expect(box(page, en.myMessage)).toBeEmpty()
    await expect(button(page, en.correctMe)).toHaveCount(0)
    await expect(family.locator('.pair')).toHaveCount(0)
    expect(calls).toBe(0)
  } finally { await context.close(); await server.close() }
})

test('an unknown target fails privately, only an explicit retry can deliver the clarification', async ({ page, browser }) => {
  const context = await browser.newContext(phone)
  const family = await context.newPage()
  // Substitute another valid UUID for the first target only. Keep both real
  // sockets and the room server in the path, including its negative ack.
  await page.addInitScript(() => {
    const send = WebSocket.prototype.send
    let first = true
    WebSocket.prototype.send = function (data) {
      if (first && typeof data === 'string' && data.includes('"kind":"clarification"') && data.includes('["send",')) {
        first = false
        data = data.replace(/"originalId":"[^"]+"/, '"originalId":"11111111-2222-4333-8444-555555555555"')
      }
      send.call(this, data)
    }
  })
  try {
    await join(page, family)
    await standalone(page, family)
    const t = copy['kn-IN']
    await page.locator('header select').selectOption('kn-IN')
    await button(page, t.correctMe).click()
    const editor = box(page, t.clarify)
    const text = 'ನಾನು ಹೇಳಿದ್ದು ಹಸಿರು ಶಾಲು.'
    await editor.fill(text)
    await button(page, t.send).click()
    await expect(page.getByRole('alert')).toHaveText(t.failed)
    await expect(editor).toHaveValue(text)
    await expect(family.locator('.pair')).toHaveCount(1)
    await expect(button(page, t.correctMe)).toHaveCount(1)
    await expect(button(family, en.correctMe)).toHaveCount(0)
    await ask(family, 'Is that the one by the door?')
    await button(page, t.reviewClarification).click()
    await expect(editor).toHaveValue(text)
    await button(page, t.send).click()
    await expect(family.locator('.pair.clarification blockquote')).toHaveText(text)
    await expect(family.locator('.pair.clarification .reference')).not.toContainText('door')
    await expect(family.locator('.pair')).toHaveCount(2)
    await expect(button(family, en.correct)).toHaveCount(1)
    await expect(page.getByRole('alert')).toHaveCount(0)
  } finally { await context.close() }
})
