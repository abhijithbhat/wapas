import { expect, test, type Page } from '@playwright/test'
import { copy } from '../src/client/copy.ts'
import { wav } from '../tests/wav.ts'
import { ask, pair } from './pair.ts'

const t = copy['en-IN']
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const sunday = 'ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ? ' + 'ಮಧ್ಯಾಹ್ನದ ಊಟದ ನಂತರ ನಿಮ್ಮನ್ನು ಭೇಟಿಯಾಗಬಹುದೇ? '.repeat(3).trim()
const monday = 'പകരം തിങ്കളാഴ്ച വരട്ടേ? ' + 'തിരുവനന്തപുരത്തുനിന്ന്'.repeat(6) + ' വരാം.'
const draft = 'ಭಾನುವಾರ ಮಧ್ಯಾಹ್ನ ಬಾ.'

async function fits(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  const issues = await page.evaluate(() => {
    const errors = []
    if (document.documentElement.scrollWidth > innerWidth) errors.push('page scrolls horizontally')
    for (const el of document.querySelectorAll('button, select, textarea, summary, .listen, a, h1, h2, h3, blockquote, p')) {
      const { width, height, x } = el.getBoundingClientRect()
      if (!width) continue
      const control = el.matches('button, select, textarea, summary, .listen, a')
      if ((control && (width < 48 || height < 48)) || x < -1 || x + width > innerWidth + 1 ||
        el.scrollWidth > el.clientWidth + 1) errors.push([el.tagName, el.className, width, height])
    }
    return errors
  })
  expect(issues).toEqual([])
}

async function join(page: Page, family: Page) {
  await page.goto('/')
  await button(page, t.create).press('Enter')
  await family.goto(await page.getByLabel(t.link).inputValue())
  await button(family, t.join).press('Enter')
  await expect(button(family, t.ask)).toBeEnabled()
}

for (const width of [320, 360, 390, 430, 768, 1366, 1440]) {
  test('paired screens, native text, interruption and keyboard recovery at ' + width, async ({ page, browser, browserName }) => {
    // macOS WebKit uses Option+Tab for full keyboard access to buttons.
    const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
    const family = await browser.newPage()
    try {
      const screens = [page, family]
      for (const screen of screens) {
        await screen.setViewportSize({ width, height: 800 })
        await screen.emulateMedia({ reducedMotion: 'reduce' })
      }
      await join(page, family)
      for (const screen of screens) {
        await fits(screen)
        await screen.addStyleTag({ content: ':root { font-size: 200% }' })
      }
      await button(family, t.ask).press('Enter')
      const input = family.getByRole('textbox', { name: t.prompt })
      await expect(input).toBeFocused()
      await input.fill('Cancelled question')
      await family.setViewportSize({ width, height: 340 })
      await expect(button(family, t.cancel)).toBeEnabled()
      await button(family, t.cancel).press('Space')
      await expect(button(family, t.ask)).toBeFocused()
      await expect(page.locator('main')).not.toContainText('Cancelled question')
      await button(family, t.ask).press('Enter')
      await family.getByLabel(t.questionLanguage).selectOption('kn-IN')
      await input.fill(sunday)
      await expect(button(family, t.confirm)).toBeEnabled()
      await button(family, t.confirm).press('Enter')
      await expect(page.locator('.source h2')).toHaveAttribute('lang', 'kn-IN')
      await expect(page.getByRole('status').filter({ hasText: t.incoming })).toContainText('1')
      await button(page, t.jump).press('Enter')
      const editor = page.getByRole('textbox', { name: t.draft })
      await expect(editor).toBeFocused()
      await editor.fill(draft)
      await page.setViewportSize({ width, height: 340 })
      await page.keyboard.press(tab)
      await expect(button(page, t.review)).toBeFocused()
      await expect(button(page, t.review)).toBeInViewport()
      await page.keyboard.press('Enter')
      await expect(page.locator('#outgoing')).toBeFocused()
      await expect(page.locator('#outgoing')).toContainText(draft)
      await button(page, t.hold).press('Enter')
      await expect(family.locator('.holding')).toContainText(sunday)
      await expect(button(page, t.release)).toBeEnabled()
      await button(page, t.hide).press('Enter')
      await expect(editor).toBeHidden()
      expect(await page.getByRole('main').ariaSnapshot()).not.toContain(draft)
      await button(page, t.show).press('Enter')
      await expect(editor).toHaveValue(draft)
      await editor.focus()
      await button(family, t.ask).press('Enter')
      await family.getByLabel(t.questionLanguage).selectOption('ml-IN')
      await input.fill(monday)
      await expect(button(page, t.send)).toHaveCount(0)
      await expect(button(family, t.confirm)).toBeEnabled()
      await button(family, t.confirm).press('Enter')
      await expect(page.locator('h3[lang="ml-IN"]')).toHaveText(monday)
      await expect(button(page, t.back)).toHaveAccessibleDescription(sunday)
      await expect(button(page, t.answer)).toHaveAccessibleDescription(monday)
      await expect(family.locator('body')).not.toContainText(draft)
      for (const screen of screens) {
        await fits(screen)
        await screen.setViewportSize({ width, height: 800 })
        await screen.evaluate(() => { document.documentElement.style.fontSize = '100%' })
        await fits(screen)
      }
      await expect(button(page, t.back)).toBeEnabled()
      await button(page, t.back).press('Enter')
      await expect(editor).toBeFocused()
      await expect(editor).toHaveValue(draft)
      await button(page, t.initiate).press('Space')
      await button(page, t.cancelMessage).press('Enter')
      // Opening an independent message releases the hold. Until the server
      // acknowledges it, Discard is disabled and correctly skipped by Tab.
      await expect(family.locator('.holding')).toHaveCount(0)
      await expect(button(page, t.discard)).toBeEnabled()
      await expect(editor).toBeFocused()
      await expect(editor).toHaveValue(draft)
      await page.keyboard.press(tab)
      await expect(button(page, t.review)).toBeFocused()
      await page.keyboard.press('Enter')
      await page.keyboard.press(tab)
      await expect(button(page, t.discard)).toBeFocused()
      await page.keyboard.press(tab)
      await expect(button(page, t.send)).toBeFocused()
      await expect(button(page, t.send)).toBeInViewport()
      await page.keyboard.press('Enter')
      await expect(family.locator('.pair.reply h3')).toHaveText(sunday)
      await expect(family.locator('.pair.reply blockquote')).toHaveText(draft)
      await expect(family.locator('h3[lang="ml-IN"]')).toHaveText(monday)
      // Closing a tab alone reserves a reconnect slot for the room lifetime.
      await button(page, t.end).press('Enter')
      // The family receipt can arrive before the participant's send acknowledgement.
      await expect(page.locator('button.end')).toBeEnabled()
      await page.locator('button.end').press('Enter')
      await expect(button(page, t.home)).toBeVisible()
    } finally { await family.close() }
  })

  test('Play needs a gesture and a 402 leaves a usable text reply at ' + width, async ({ page, browser }) => {
    const family = await browser.newPage()
    let calls = 0
    const server = await pair(page, family, async () => ++calls === 1
      ? Response.json({ audios: [wav(220500)] }) : new Response(null, { status: 402 }), true)
    try {
      for (const screen of [page, family]) await screen.setViewportSize({ width, height: 800 })
      await ask(family, 'What should I bring?')
      const editor = page.getByLabel(t.draft)
      await editor.fill('Just the books.')
      await button(page, t.speak).press('Enter')
      await expect(button(family, t.play)).toHaveAccessibleDescription('Just the books.')
      await expect(family.locator('.pair')).toHaveCount(0)
      await fits(family)
      await button(family, t.play).press('Enter')
      for (const screen of [page, family]) await expect(screen.getByText(t.playing)).toBeVisible()
      await button(family, t.stopAudio).press('Enter')
      await ask(family, 'Which books?')
      await button(page, t.answer).press('Enter')
      await editor.fill('The two library books.')
      await button(page, t.speak).press('Enter')
      await expect(page.getByText(t.fallback)).toBeVisible()
      await expect(editor).toHaveValue('The two library books.')
      await expect(button(page, t.speak)).toHaveCount(0)
      await expect(family.locator('body')).not.toContainText('The two library books.')
      await fits(page)
      await button(page, t.send).press('Enter')
      await expect(family.locator('.pair.reply blockquote')).toHaveText(['The two library books.', 'Just the books.'])
      expect(calls).toBe(2)
    } finally { await family.close(); await server.close() }
  })
}
