import { expect, test, type Page } from '@playwright/test'
import { copy } from '../src/client/copy.ts'
import { firstUse } from '../src/client/first-use-copy.ts'
import { storyCopy } from '../src/client/story-copy.ts'
import { languages } from '../src/languages.ts'
import { interview, visitQuestion, yes } from '../src/translation.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const s = storyCopy['en-IN']
const t = copy['en-IN']
const u = firstUse['en-IN']
const choose = (page: Page, code: string) => page.locator('header select').selectOption(code)

async function fits(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  const errors = await page.evaluate(() => {
    const issues = []
    if (document.documentElement.scrollWidth > innerWidth) issues.push('horizontal scroll')
    for (const el of document.querySelectorAll('button, select, textarea, summary, h1, h2, p, blockquote, label, .thread, .footnote')) {
      const { x, width, height } = el.getBoundingClientRect()
      if (!width) continue
      const control = el.matches('button, select, textarea, summary')
      if (x < -1 || x + width > innerWidth + 1 || (control && (height < 48 || width < 48)) ||
          el.scrollWidth > el.clientWidth + 1) issues.push([el.tagName, el.className, width, height])
    }
    return issues
  })
  expect(errors).toEqual([])
}

for (const { code } of languages) test('private example, link, correction and independent send · ' + code, async ({ page }) => {
  const room = copy[code]
  const story = storyCopy[code]
  const home = firstUse[code]
  const tap = (name: string) => button(page, name).press('Enter')
  const requests: string[] = []
  page.on('request', req => {
    const url = new URL(req.url())
    if (url.pathname.startsWith('/api/') || !['localhost', '127.0.0.1'].includes(url.hostname)) requests.push(req.resourceType())
  })
  page.on('websocket', ws => { if (new URL(ws.url()).pathname.includes('socket.io')) requests.push('socket') })
  await page.addInitScript(() => {
    const forbidden = () => {
      document.documentElement.dataset.media = 'requested'
      throw new Error('Unexpected media request')
    }
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = forbidden
    HTMLMediaElement.prototype.play = forbidden
  })
  await page.goto('/')
  await choose(page, code)
  await expect(page.locator('html')).toHaveAttribute('lang', code)
  const secondary = button(page, home.start)
  const background = await secondary.evaluate(el => getComputedStyle(el).backgroundColor)
  await secondary.hover()
  await expect(secondary).toHaveCSS('background-color', background)
  await expect(secondary).toHaveCSS('text-decoration-line', 'underline')
  await tap(home.how)
  await expect(page.getByRole('dialog')).toContainText(home.translate)
  await page.keyboard.press('Escape')
  await expect(button(page, home.how)).toBeFocused()
  await tap(home.try)
  await expect(page.locator('h1')).toBeFocused()
  const editor = page.locator('textarea')
  const received = page.locator('.family-view')
  await expect(page.locator('.incoming [lang="kn-IN"]')).toHaveText(visitQuestion['kn-IN'])
  await expect(page.locator('.incoming [lang="en-IN"]')).toHaveText(visitQuestion['en-IN'])
  await tap(yes[code])
  await expect(editor).toHaveValue(yes[code])
  await tap(story.next)
  await expect(button(page, room.send)).toHaveCount(0)
  await expect(page.locator('.thread-link .incoming')).toHaveCount(2)
  await expect(page.locator('.draft-words blockquote')).toHaveText(yes[code])
  await tap(room.hold)
  await expect(received.locator('.hold-status')).toHaveText(story.hold)
  await expect(received.locator('textarea, blockquote, .draft-words')).toHaveCount(0)
  await tap(story.return)
  await tap(story.finish)
  await expect(editor).toHaveValue(yes[code])
  await expect(button(page, room.send)).toHaveCount(0)
  await tap(room.review)
  await expect(page.locator('#exact blockquote')).toHaveText(yes[code])
  await tap(story.edit)
  await expect(button(page, room.send)).toHaveCount(0)
  await tap(room.review)
  await tap(room.send)
  await expect(received.locator('.received.reply blockquote')).toHaveText(yes[code])
  await expect(received.locator('.received.reply blockquote')).toHaveAttribute('lang', code)
  await expect(received.locator('.thread-link .incoming').first()).toContainText(visitQuestion['kn-IN'])
  await expect(received.locator('.incoming').last()).toContainText(room.pending)
  await expect(received.locator('.hold-status')).toHaveCount(0)
  await tap(room.correctMe)
  await tap(story.clarifyFirst)
  await tap(room.cancelClarification)
  await expect(received.locator('blockquote')).toHaveCount(1)
  await tap(room.correctMe)
  await tap(story.clarifyFirst)
  await tap(room.review)
  await tap(room.send)
  await expect(received.locator('blockquote')).toHaveText([yes[code], story.clarifyFirst])
  await tap(room.originalMessage)
  await expect(received.locator('.received.reply')).toBeFocused()
  await tap(story.own)
  await tap(interview[code])
  await tap(story.peek)
  await expect(received).not.toContainText(interview[code])
  await tap(story.return)
  await expect(editor).toHaveValue(interview[code])
  await tap(room.review)
  await tap(room.send)
  await expect(page.locator('h1')).toHaveText(story.end)
  await expect(received.locator('.received.message blockquote')).toHaveText(interview[code])
  await expect(received.locator('.thread-link .received.message')).toHaveCount(0)
  await tap(home.more)
  await expect(page.getByRole('dialog')).toContainText(home.local)
  await tap(home.close)
  await tap(story.replay)
  await expect(editor).toHaveValue('')
  await expect(page.locator('.received, .operator, audio, input[type="file"]')).toHaveCount(0)
  await tap(room.home)
  await expect(button(page, home.try)).toBeFocused()
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length, document.documentElement.dataset.media ?? null])).toEqual([0, 0, null])
  expect(requests).toEqual([])
})

for (const [width, height] of [[360, 800], [390, 844], [768, 1024], [1280, 800], [1440, 900], [1920, 1080]] as const) {
  test('thread, keyboard and alternate target at ' + width + ' × ' + height, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await fits(page)
    await expect(page.locator('.story-line')).toHaveCSS('animation-name', 'none')
    await button(page, u.try).click()
    await fits(page)
    const editor = page.locator('textarea')
    await editor.dispatchEvent('compositionstart')
    await editor.fill('ഞായറാഴ്ച വരൂ. Sunday!')
    await expect(button(page, s.next)).toBeDisabled()
    await editor.dispatchEvent('compositionend')
    await button(page, s.next).click()
    await fits(page)
    await button(page, s.instead).click()
    await expect(editor).toHaveValue('')
    await expect(button(page, t.review)).toBeDisabled()
    await editor.fill('Monday at four.')
    await button(page, s.choose).click()
    await button(page, s.finish).click()
    await expect(editor).toHaveValue('ഞായറാഴ്ച വരൂ. Sunday!')
    await button(page, s.choose).click()
    await button(page, s.instead).click()
    await expect(editor).toHaveValue('Monday at four.')
    const review = await button(page, t.review).boundingBox()
    await button(page, t.review).dblclick()
    await expect(page.locator('.received')).toHaveCount(0)
    if (await editor.isVisible()) await button(page, t.review).click()
    const send = await button(page, t.send).boundingBox()
    expect(send!.x).toBeGreaterThan(review!.x + review!.width)
    await fits(page)
    await button(page, t.send).dblclick()
    await expect(page.locator('.received.reply blockquote')).toHaveText('Monday at four.')
    await expect(page.locator('.thread-link .incoming')).toHaveCount(1)
    await expect(page.locator('.thread-link .incoming')).toContainText(s.otherDay)
    await expect(page.locator('.incoming').first()).toContainText(t.pending)
    await expect(page.locator('main')).not.toContainText('ഞായറാഴ്ച വരൂ.')
    await fits(page)
  })
}

for (const { code } of languages) test('200% text, mixed drafts and new review · ' + code, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/')
  await choose(page, code)
  await page.addStyleTag({ content: ':root { font-size: 200% }' })
  await fits(page)
  await button(page, firstUse[code].try).click()
  await fits(page)
  const space = await page.locator('main select').evaluate(select => {
    const style = getComputedStyle(select)
    const context = document.createElement('canvas').getContext('2d')!
    context.font = style.fontSize + ' ' + style.fontFamily
    const text = (select as HTMLSelectElement).selectedOptions[0]!.text
    return select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - context.measureText(text).width
  })
  expect(space).toBeGreaterThanOrEqual(-1)
  const text = 'ಒಪ್ಪಿಗೆ തിരുവനന്തപുരം '.repeat(5)
  await page.locator('main select').selectOption('kn-IN')
  await page.locator('textarea').fill(text)
  await button(page, storyCopy[code].next).click()
  await fits(page)
  await button(page, storyCopy[code].finish).click()
  await button(page, copy[code].review).click()
  await fits(page)
  const send = await button(page, copy[code].send).boundingBox()
  expect(send!.width).toBeGreaterThan(260)
  const next = code === 'en-IN' ? 'ml-IN' : 'en-IN'
  await choose(page, next)
  await expect(button(page, copy[next].send)).toHaveCount(0)
  await expect(page.locator('textarea')).toHaveValue(text)
  await expect(page.locator('main select')).toHaveValue('kn-IN')
  await button(page, copy[next].review).click()
  await button(page, copy[next].send).click()
  await expect(page.locator('blockquote')).toHaveAttribute('lang', 'kn-IN')
  await fits(page)
  await button(page, storyCopy[next].own).click()
  await fits(page)
  await button(page, interview[next]).click()
  await button(page, copy[next].review).click()
  await button(page, copy[next].send).click()
  await fits(page)
})

test('touch, silence, new example, cancellation, and a clean transition to a real Practice room', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL: baseURL!, hasTouch: true, viewport: { width: 390, height: 844 } })
  const family = await browser.newPage()
  const tap = (name: string) => button(page, name).tap()
  try {
    await page.goto('/')
    await tap(u.try)
    await page.locator('textarea').fill('Private Sunday')
    await tap(s.own)
    await page.locator('textarea').fill('Private question')
    await tap(t.cancelMessage)
    await expect(page.locator('textarea')).toHaveValue('Private Sunday')
    await tap(s.next)
    await tap(s.silence)
    await expect(page.locator('main')).not.toContainText('Private Sunday')
    await expect(page.locator('.received')).toHaveCount(0)
    await tap(s.resume)
    await expect(page.locator('blockquote')).toHaveText('Private Sunday')
    await tap(s.silence)
    await tap(s.done)
    await tap(s.another)
    await expect(page.locator('.incoming [lang="ml-IN"]')).toHaveText(storyCopy['ml-IN'].teaQuestion)
    await tap('Yes')
    await tap(s.next)
    await tap(s.secondDrink)
    await page.locator('textarea').fill('Coffee please.')
    await tap(t.review)
    await tap(t.send)
    await expect(page.locator('.thread-link')).toContainText(s.otherDrink)
    await tap(s.done)
    await tap(s.real)
    await family.goto(await page.getByLabel(t.link).inputValue())
    await expect(button(family, u.try)).toHaveCount(0)
    await button(family, t.join).click()
    await expect(button(family, t.ask)).toBeEnabled()
    for (const screen of [page, family]) {
      await expect(screen.getByText('Practice · Text replies')).toBeVisible()
      await expect(screen.locator('article, .thread, textarea, .operator')).toHaveCount(0)
      await expect(screen.locator('main')).not.toContainText('Coffee please.')
    }
    await tap(t.end)
    await page.locator('button.end').tap()
    await expect(button(page, t.home)).toBeVisible()
  } finally { await family.close(); await page.close() }
})
