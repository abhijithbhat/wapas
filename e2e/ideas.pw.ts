import { expect, test, type Page } from '@playwright/test'
import { ask, pair } from './pair.ts'
import { chat, prism } from '../tests/ideas.ts'
import { deferred, wav } from '../tests/wav.ts'
import { copy } from '../src/client/copy.ts'
import { originalLanguages as languages } from './fixtures.ts'
import { clarification } from '../src/ideas.ts'

const en = copy['en-IN']
const tea = 'Tea or coffee?'
const options = ['Tea, please.', 'Coffee, please.', 'Anything else?']
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const editor = (page: Page) => page.locator('textarea')
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true }
test.use(phone)

function delayedDraft() {
  const answer = deferred<Response>()
  const calls: AbortSignal[] = []
  const send: typeof fetch = async (url, init) => {
    calls.push(init!.signal!)
    return String(url).endsWith('/systemone') ? Response.json(prism()) : answer.promise
  }
  return { send, calls, finish: () => answer.resolve(Response.json(chat(options))) }
}

test('a held turn stays private and stationary while options arrive, then requires review and Send',
  async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    const provider = delayedDraft()
    const frames: string[] = []
    family.on('websocket', ws => ws.on('framereceived', frame => frames.push(String(frame.payload))))
    const server = await pair(page, family, provider.send, false, 'ideas')
    try {
      await ask(family, tea)
      await expect(editor(page)).toBeEditable()
      await expect(button(page, en.getIdeas)).toHaveCount(0)
      await button(family, en.allowIdeas).tap()
      await button(page, en.hold).tap()
      await expect(family.locator('.holding')).toContainText(tea)
      expect(provider.calls).toHaveLength(0)
      await button(page, en.getIdeas).evaluate(el => {
        const control = el as HTMLButtonElement
        control.click()
        control.click()
      })
      await expect.poll(() => provider.calls.length).toBe(2)
      await expect(button(page, en.loadingIdeas)).toBeVisible()
      await expect(editor(page)).toBeEditable()
      for (const name of [en.repeat, en.moment, clarification['en-IN'], en.release, en.initiate]) {
        await expect(button(page, name)).toBeEnabled()
      }
      const positions = () => Promise.all([en.repeat, en.moment, en.send, en.speak].map(name => button(page, name).boundingBox()))
      await button(page, en.loadingIdeas).focus()
      const before = await positions()
      provider.finish()
      await expect(button(page, en.showIdeas)).toBeVisible()
      await expect(button(page, en.showIdeas)).toBeFocused()
      expect(await positions()).toEqual(before)
      await expect(button(page, options[0]!)).toHaveCount(0)
      await expect(editor(page)).toBeEmpty()
      await expect(button(page, en.speak)).toBeDisabled()
      await expect(button(page, en.release)).toHaveAttribute('aria-pressed', 'true')
      await expect(family.locator('.holding')).toContainText(tea)
      await button(page, en.showIdeas).press('Enter')
      await expect(page.locator('.idea-panel .choices button')).toHaveCount(3)
      await button(page, options[0]!).tap()
      await expect(editor(page)).toHaveValue(options[0]!)
      await expect(family.locator('article.pair')).toHaveCount(0)
      const edited = 'Tea without sugar, please.'
      await editor(page).fill(edited)
      await expect(family.locator('.holding')).toContainText(tea)
      expect(frames.some(frame => [...options, edited].some(word => frame.includes(word)))).toBe(false)
      expect(provider.calls).toHaveLength(2)
      await button(page, en.send).click()
      await expect(family.locator('.pair.reply blockquote')).toHaveText(edited)
      await expect(family.locator('.holding')).toHaveCount(0)
      expect(server.operator('status')).toContain('Prism 1 · 105B 1 · validated 1')
      await family.reload()
      await expect(family.locator('.pair.reply blockquote')).toHaveText(edited)
      expect(frames.some(frame => options.some(word => frame.includes(word)))).toBe(false)
    } finally {
      provider.finish()
      await context.close()
      await server.close()
    }
  })

for (const action of ['type', 'independent', 'interrupt', 'correct', 'revoke', 'language']) {
  test('105B returns after ' + action + ' and cannot insert, redirect, approve or speak', async ({ page, browser }) => {
    const context = await browser.newContext(phone)
    const family = await context.newPage()
    const provider = delayedDraft()
    const server = await pair(page, family, provider.send, false, 'ideas')
    try {
      await button(family, en.allowIdeas).click()
      await ask(family, tea)
      await button(page, en.getIdeas).click()
      await expect.poll(() => provider.calls.length).toBe(2)
      const privateText = 'ನನ್ನದೇ ಮಾತುಗಳು.'
      if (action === 'type') await editor(page).fill(privateText)
      if (action === 'independent') {
        await button(page, en.initiate).click()
        await editor(page).fill(privateText)
      }
      if (action === 'interrupt') {
        await button(page, en.hold).click()
        await expect(family.locator('.holding')).toContainText(tea)
        await button(family, en.ask).click()
        await expect(page.getByText(en.paused)).toBeVisible()
        await expect(button(page, en.release)).toBeEnabled()
        await editor(family).fill('ಚಹಾ ಅಥವಾ juice?')
        await button(family, en.confirm).click()
        await expect(page.getByText('ಚಹಾ ಅಥವಾ juice?')).toBeVisible()
      }
      if (action === 'correct') {
        await button(family, en.correct).click()
        await editor(family).fill('ചായ അതോ juice?')
        await button(family, en.save).click()
        await expect(page.getByText('ചായ അതോ juice?')).toBeVisible()
      }
      if (action === 'revoke') await button(family, en.revokeIdeas).click()
      if (action === 'language') await page.locator('article select').selectOption('ml-IN')
      await expect.poll(() => provider.calls[1]!.aborted).toBe(true)
      provider.finish()
      if (action === 'type' || action === 'independent') {
        await expect(editor(page)).toHaveValue(privateText)
        await expect(family.getByText(privateText)).toHaveCount(0)
        if (action === 'independent') {
          await expect(button(page, en.getIdeas)).toHaveCount(0)
          await button(page, en.send).click()
          await expect(family.locator('.pair.message blockquote')).toHaveText(privateText)
          await expect(button(page, en.answer)).toBeEnabled()
        } else {
          await expect(button(page, en.getIdeas)).toBeDisabled()
          await button(page, en.send).click()
          await expect(family.locator('.pair.reply blockquote')).toHaveText(privateText)
        }
      } else if (action === 'interrupt' || action === 'correct') {
        await expect(editor(page)).toHaveCount(0)
        if (action === 'interrupt') {
          await expect(family.locator('.holding')).toContainText(tea)
          await page.locator('article').filter({ hasText: tea }).getByRole('button', { name: en.answer }).click()
          await expect(button(page, en.getIdeas)).toHaveCount(0)
        }
      } else {
        await expect(editor(page)).toBeEmpty()
        if (action === 'language') await expect(editor(page)).toHaveAttribute('lang', 'ml-IN')
        if (action === 'revoke') await expect(button(page, en.getIdeas)).toHaveCount(0)
      }
      await expect(button(page, en.showIdeas)).toHaveCount(0)
      await expect(button(family, en.play)).toHaveCount(0)
      expect(provider.calls).toHaveLength(2)
      expect(server.operator('status')).toContain('validated 0')
    } finally {
      provider.finish()
      await context.close()
      await server.close()
    }
  })
}

const cases = {
  'kn-IN': { question: 'ಚಹಾ ಅಥವಾ coffee?', options: ['ಚಹಾ ಬೇಕು.', 'ಕಾಫಿ ಸಾಕು.'] },
  'ml-IN': { question: 'ചായ അതോ coffee?', options: ['ചായ മതി.', 'കാപ്പി മതി.'] },
  'en-IN': { question: tea, options },
}

for (const { code } of languages) test('suggestions at 200% with each family language and participant ' + code,
  async ({ page, browser }) => {
    const t = copy[code]
    for (const { code: other } of languages) {
      const context = await browser.newContext(phone)
      const family = await context.newPage()
      const guest = copy[other]
      const requested: string[] = []
      const replyLanguage = code === other ? code : languages.find(l => l.code !== code && l.code !== other)!.code
      const replies = cases[replyLanguage].options
      const server = await pair(page, family, async (url, init) => {
        requested.push(String(init?.body))
        return Response.json(String(url).endsWith('systemone') ? prism() : chat(replies))
      }, false, 'ideas')
      try {
        await page.locator('header select').selectOption(code)
        await family.locator('header select').selectOption(other)
        for (const screen of [page, family]) {
          await screen.setViewportSize({ width: 320, height: 860 })
          await screen.addStyleTag({ content: ':root { font-size: 200% }' })
        }
        await button(family, guest.allowIdeas).click()
        await button(family, guest.ask).click()
        const text = cases[other].question
        await editor(family).fill(text)
        await button(family, guest.confirm).click()
        if (replyLanguage !== code) await page.locator('article select').selectOption(replyLanguage)
        await expect(button(page, t.getIdeas)).toBeEnabled()
        await button(page, t.getIdeas).press('Enter')
        await button(page, t.showIdeas).click()
        await expect(page.locator('.idea-panel .choices')).toHaveAttribute('lang', replyLanguage)
        await expect(family.getByText(replies[0]!, { exact: true })).toHaveCount(0)
        for (const screen of [page, family]) {
          expect(await screen.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        }
        expect(JSON.parse(requested[0]!).state).toBe(text)
        expect(JSON.parse(requested[1]!).messages[1].content).toBe(JSON.stringify({ question: text }))
        await button(page, replies[0]!).click()
        await expect(editor(page)).toHaveValue(replies[0]!)
        await expect(editor(page)).toHaveAttribute('lang', replyLanguage)
        await expect(page.locator('header select')).toHaveValue(code)
        await expect(family.locator('header select')).toHaveValue(other)
        await button(page, t.send).click()
        await expect(family.locator('article.pair blockquote')).toHaveAttribute('lang', replyLanguage)
      } finally {
        await context.close()
        await server.close()
      }
    }
  })

test('negation, uncertainty and a failed provider keep neutral manual controls', async ({ page, browser }) => {
  const context = await browser.newContext(phone)
  const family = await context.newPage()
  const low = prism()
  Object.assign(low.answers.form.probabilities, { alternatives: 0.5, yes_no: 0.47 })
  const replies = [Response.json(low), Response.json(prism()), new Response('unavailable', { status: 503 })]
  let calls = 0
  const server = await pair(page, family, async () => replies[calls++]!, false, 'ideas')
  try {
    await button(family, en.allowIdeas).click()
    for (const [index, question] of ["Don't you want tea?", tea, 'Bus or train?'].entries()) {
      await ask(family, question)
      if (index) await page.locator('article').filter({ hasText: question }).getByRole('button', { name: en.answer }).click()
      await button(page, en.getIdeas).click()
      await expect(page.getByText(index < 2 ? en.neutralIdeas : en.noIdeas, { exact: true })).toBeVisible()
      await expect(editor(page)).toBeEditable()
      await expect(button(page, en.repeat)).toBeEnabled()
      await expect(button(page, en.moment)).toBeEnabled()
      await expect(button(page, clarification['en-IN'])).toBeEnabled()
      await expect(button(page, en.showIdeas)).toHaveCount(0)
      await expect(button(page, 'I agree.')).toHaveCount(0)
      expect(calls).toBe([0, 1, 3][index])
    }
    await expect(page.getByText('Practice · Text replies')).toBeVisible()
    await expect(button(page, 'Bus.')).toHaveCount(0)
    await editor(page).fill('Can you explain the route?')
    await expect(button(page, 'Bus.')).toHaveCount(0)
    await button(page, en.send).click()
    await expect(family.locator('article.pair blockquote')).toHaveText('Can you explain the route?')
  } finally {
    await context.close()
    await server.close()
  }
})

test('reject an unsafe batch and preserve the final attempt for explicit speech', async ({ page, browser }) => {
  const context = await browser.newContext(phone)
  const family = await context.newPage()
  let attempts = 0
  const server = await pair(page, family, async (url, init) => {
    attempts++
    if (String(url).endsWith('systemone')) return Response.json(prism())
    if (String(url).endsWith('completions')) {
      return Response.json(chat(attempts === 2 ? ['I agree.'] : options))
    }
    expect(JSON.parse(String(init?.body)).text).toBe('The green one, please.')
    return Response.json({ request_id: null, audios: [wav(2205)] })
  }, false, 'ideas')
  try {
    await button(family, en.allowIdeas).click()
    await ask(family, 'Red or blue?')
    await button(page, en.getIdeas).click()
    await expect(button(page, en.noIdeas)).toBeVisible()
    await expect(button(page, 'I agree.')).toHaveCount(0)
    await expect(editor(page)).toBeEmpty()
    await ask(family, tea)
    await page.locator('article').filter({ hasText: tea }).getByRole('button', { name: en.answer }).click()
    await button(page, en.getIdeas).click()
    await button(page, en.showIdeas).click()
    await button(page, options[0]!).click()
    await expect(button(page, en.speak)).toBeEnabled()
    expect(attempts).toBe(4)
    await ask(family, 'Yellow or green?')
    await page.locator('article').filter({ hasText: 'Yellow or green?' }).getByRole('button', { name: en.answer }).click()
    await button(page, en.getIdeas).click()
    await expect(button(page, en.noIdeas)).toBeVisible()
    expect(attempts).toBe(4)
    await expect(family.locator('article.pair')).toHaveCount(0)
    await editor(page).fill('The green one, please.')
    await button(page, en.speak).click()
    await button(family, en.play).click()
    await expect(family.locator('.pair.reply blockquote')).toHaveText('The green one, please.')
    await expect(family.locator('.pair.reply h3')).toHaveText('Yellow or green?')
    await expect(page.getByText('Practice · Text replies')).toBeVisible()
    expect(server.operator('status')).toContain('5/5 attempts')
    expect(attempts).toBe(5)
  } finally {
    await context.close()
    await server.close()
  }
})
