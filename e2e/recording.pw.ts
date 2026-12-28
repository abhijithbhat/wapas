import { expect, test, type Page } from '@playwright/test'
import { copy } from '../src/client/copy.ts'
import { sundayReply } from '../src/client/example.ts'
import { firstUse } from '../src/client/first-use-copy.ts'
import { recordingCopy } from '../src/client/recording-copy.ts'
import { storyCopy } from '../src/client/story-copy.ts'
import { understandingCopy } from '../src/client/understanding-copy.ts'
import { languages, type Language } from '../src/languages.ts'
import { visitQuestion } from '../src/translation.ts'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const press = (p: Page, name: string) => button(p, name).press('Enter')
const locale = (p: Page, code: Language) => p.locator('header select').selectOption(code)
const en = copy['en-IN'], story = storyCopy['en-IN'], audio = recordingCopy['en-IN']

async function start(p: Page, code: Language = 'en-IN') {
  await p.goto('/')
  await locale(p, code)
  await press(p, firstUse[code].try)
  await p.locator('.recorded-option').press('Enter')
  await expect(p.locator('.draft-words blockquote')).toHaveText(sundayReply)
  await expect(p.locator('.recording')).toHaveCount(0)
}

async function approve(p: Page, code: Language = 'en-IN') {
  await press(p, storyCopy[code].finish)
  await expect(p.locator('#exact blockquote')).toHaveAttribute('lang', 'kn-IN')
  await expect(p.locator('#exact')).toContainText(recordingCopy[code].voice)
  await expect(p.locator('.recording')).toHaveCount(0)
  await press(p, recordingCopy[code].approve)
  await expect(p.locator('.thread-link .incoming')).toHaveCount(1)
  await expect(p.locator('.thread-link .incoming')).toContainText(visitQuestion['kn-IN'])
  await expect(p.locator('.thread-link .received blockquote')).toHaveText(sundayReply)
  await expect(p.locator('.incoming').last()).toContainText(copy[code].pending)
  await expect(button(p, copy[code].play)).toHaveAccessibleDescription(/Chaitra/)
}

for (const { code } of languages) test('one real local WAV after Play, then a separate understanding check · ' + code,
  async ({ page, baseURL }) => {
    const t = copy[code], a = recordingCopy[code], c = understandingCopy[code]
    const unexpected: string[] = [], clips: string[] = []
    page.on('request', req => {
      const url = new URL(req.url())
      if (url.origin !== baseURL || url.pathname.startsWith('/api/')) unexpected.push(req.resourceType())
      if (url.pathname.endsWith('.wav')) clips.push(url.pathname)
    })
    page.on('websocket', () => unexpected.push('socket'))
    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function () {
        document.body.dataset.play = 'requested'
        this.onplaying = () => { document.body.dataset.duration = String(this.duration) }
        return play.call(this)
      }
    })
    await start(page, code)
    await approve(page, code)
    expect(clips).toEqual([])
    await expect(page.locator('body')).not.toHaveAttribute('data-play')
    await press(page, t.play)
    await expect(page.locator('body')).toHaveAttribute('data-duration', /^1\.5/)
    await press(page, a.pause)
    await expect(button(page, a.resume)).toBeEnabled()
    await press(page, a.resume)
    await expect(button(page, a.replay)).toBeVisible()
    await press(page, a.replay)
    await press(page, a.stop)
    await expect(button(page, t.play)).toBeFocused()
    await expect(button(page, a.stop)).toBeDisabled()
    expect([...new Set(clips)]).toEqual([expect.stringMatching(/^\/assets\/sunday-kn-.*\.wav$/)])
    await press(page, c.more)
    await expect(page.locator('.recording')).toHaveCount(0)
    for (const name of [c.send, c.clarify, c.fix, t.review, t.send]) await press(page, name)
    await expect(page.locator('.clarification blockquote')).toHaveText(c.fix)
    await expect(page.locator('.recording')).toHaveCount(0)
    expect(unexpected).toEqual([])
  })

test('a different language, edit or Monday never borrows the Sunday voice', async ({ page }) => {
  await start(page)
  await press(page, story.finish)
  await press(page, story.edit)
  await page.locator('main select').selectOption('ml-IN')
  await press(page, en.review)
  await expect(page.locator('#exact')).toContainText(audio.text)
  await expect(button(page, audio.approve)).toHaveCount(0)
  await press(page, story.edit)
  await page.locator('main select').selectOption('kn-IN')
  await page.locator('textarea').fill(sundayReply + ' ನಾಳೆ.')
  await press(page, en.review)
  await press(page, en.send)
  await expect(page.locator('.received blockquote')).toHaveText(sundayReply + ' ನಾಳೆ.')
  await expect(page.locator('.recording')).toHaveCount(0)
  await start(page)
  await press(page, story.instead)
  await page.locator('textarea').fill(sundayReply)
  await press(page, en.review)
  await press(page, en.send)
  await expect(page.locator('.thread-link')).toContainText(story.otherDay)
  await expect(page.locator('.recording')).toHaveCount(0)
})

for (const { code } of languages) test('missing audio leaves the paired text and listener check available · ' + code, async ({ page }) => {
  await page.route('**/*.wav', route => route.abort())
  await start(page, code)
  await approve(page, code)
  await press(page, copy[code].play)
  await expect(page.getByRole('status')).toContainText(recordingCopy[code].failed)
  await expect(page.locator('.received blockquote')).toHaveText(sundayReply)
  await press(page, understandingCopy[code].more)
  await expect(page.locator('#example-meaning')).toBeVisible()
})

test('pending playback is retired on Stop, guide, locale, page hide and leaving the receipt', async ({ page }) => {
  await page.addInitScript(() => {
    const active = new Set<HTMLMediaElement>()
    const pending: (() => void)[] = []
    HTMLMediaElement.prototype.play = function () {
      if (active.size) document.body.dataset.overlap = 'yes'
      active.add(this)
      return new Promise<void>((_, reject) => {
        pending.push(() => {
          if (active.has(this) || this.getAttribute('src')) document.body.dataset.stale = 'yes'
          reject(new DOMException('late failure', 'NotAllowedError'))
        })
      })
    }
    const pause = HTMLMediaElement.prototype.pause
    HTMLMediaElement.prototype.pause = function () { active.delete(this); pause.call(this) }
    window.addEventListener('settle', () => pending.splice(0).forEach(done => done()))
  })
  await start(page)
  await approve(page)
  await press(page, en.play)
  await press(page, audio.stop)
  await press(page, en.play)
  await press(page, firstUse['en-IN'].how)
  await page.keyboard.press('Escape')
  await press(page, en.play)
  await locale(page, 'ml-IN')
  await press(page, copy['ml-IN'].play)
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await press(page, copy['ml-IN'].play)
  await press(page, copy['ml-IN'].correctMe)
  await page.evaluate(() => window.dispatchEvent(new Event('settle')))
  await expect(page.locator('body')).not.toHaveAttribute('data-overlap')
  await expect(page.locator('body')).not.toHaveAttribute('data-stale')
  await expect(page.locator('.recording')).toHaveCount(0)
  await expect(page.locator('textarea')).toBeEditable()
})

for (const { code } of languages) test('the paired recording stays readable and reachable by touch · ' + code,
  async ({ browser, baseURL }) => {
    const page = await browser.newPage({ baseURL: baseURL!, hasTouch: true, viewport: { width: 320, height: 800 } })
    async function fits() {
      const issues = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > innerWidth
        const bad = [...document.querySelectorAll('button, select, small, blockquote, .gloss, .thread, h1, p')]
          .filter(el => {
            const { width, height, x } = el.getBoundingClientRect()
            return width && (x < -1 || x + width > innerWidth + 1 ||
              (el.matches('button, select') && (width < 48 || height < 48)) ||
              el.scrollWidth > el.clientWidth + 1)
          }).map(el => el.className || el.tagName)
        return overflow ? [...bad, 'page'] : bad
      })
      expect(issues).toEqual([])
    }
    try {
      await page.goto('/')
      await locale(page, code)
      await button(page, firstUse[code].try).tap()
      await fits()
      await page.locator('.recorded-option').tap()
      await button(page, storyCopy[code].finish).tap()
      await fits()
      await button(page, recordingCopy[code].approve).tap()
      for (const width of [320, 360, 390, 430, 768, 1440]) {
        await page.setViewportSize({ width, height: 800 })
        await fits()
      }
      await page.setViewportSize({ width: 320, height: 800 })
      await page.addStyleTag({ content: ':root { font-size: 200% }' })
      await fits()
      await button(page, copy[code].play).tap()
      await button(page, recordingCopy[code].stop).tap()
    } finally {
      await page.close()
    }
  })
