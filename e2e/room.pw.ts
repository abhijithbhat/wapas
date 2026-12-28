import { expect, test, type Page } from '@playwright/test'
import { htmlLang, languages } from '../src/languages.ts'
import { copy } from '../src/client/copy.ts'
import { questionCopy } from '../src/client/question-copy.ts'
import { practiceQuestions, visitQuestion, yes } from '../src/translation.ts'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const locale = (page: Page) => page.locator('header select')
const editor = (page: Page) => page.locator('textarea')
const cards = (page: Page, text: string) => page.locator('article').filter({ hasText: text })
const sunday = 'ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?'
const monday = 'Actually, should I come on Monday instead?'
const draft = 'വാ, മോളേ.'
const reply = 'ഞായറാഴ്ച വാ, മോളേ.'

async function create(page: Page) {
  await page.goto('/')
  await button(page, 'Create room').click()
  await expect(page.getByRole('img', { name: 'QR code for the family invitation' })).toBeVisible()
  return page.getByRole('textbox', { name: 'Family link' }).inputValue()
}

async function join(page: Page, link: string) {
  await page.goto(link)
  await expect(button(page, 'Join as family')).toBeVisible()
  expect(new URL(page.url()).hash.length).toBe(0)
  await button(page, 'Join as family').click()
  await expect(button(page, 'New question')).toBeEnabled()
  await expect(button(page, 'End room')).toHaveCount(0)
}

// Closing a tab reserves the room for reconnect. Free the two seats on the
// shared Practice server instead of waiting out the 20-minute lifetime.
async function endRoom(page: Page) {
  await button(page, 'End room').click()
  await page.locator('button.end').click()
  await expect(button(page, 'Back to start')).toBeVisible()
}

async function question(page: Page, text: string) {
  await button(page, 'New question').click()
  await editor(page).fill(text)
  await button(page, 'Send question').click()
  await expect(cards(page, text)).toHaveCount(1)
}

for (const [from, to, final] of [
  ['kn-IN', 'ml-IN', 'ഞായറാഴ്ച വരൂ.'],
  ['ml-IN', 'kn-IN', 'ಭಾನುವಾರ ಬನ್ನಿ.'],
] as const) test('the family sees the answered day before the pending day · ' + from, async ({ page, browser }) => {
  const family = await browser.newPage({ viewport: { width: 360, height: 740 } })
  const first = visitQuestion[from]
  try {
    await join(family, await create(page))
    await button(family, 'New question').click()
    await family.locator('main select').selectOption(from)
    await editor(family).fill(first)
    await button(family, 'Send question').click()
    await page.locator('article select').selectOption(to)
    await editor(page).fill(yes[to])
    await question(family, monday)
    await expect(cards(page, first)).toContainText(yes[to])
    await expect(button(page, 'Send text')).toHaveCount(0)
    await expect(family.locator('blockquote')).toHaveCount(0)
    await button(page, 'Continue reply').click()
    await expect(editor(page)).toHaveValue(yes[to])
    await editor(page).fill(final)
    await button(page, 'Send text').click()
    for (const screen of [page, family]) {
      const pair = screen.locator('.pair.reply')
      await expect(pair.locator('h3')).toHaveText(first)
      await expect(pair.locator('h3')).toHaveAttribute('lang', htmlLang(from))
      await expect(pair.locator('blockquote')).toHaveText(final)
      await expect(pair.locator('blockquote')).toHaveAttribute('lang', to)
      await expect(cards(screen, monday)).not.toContainText(final)
      await expect(cards(screen, monday)).toBeVisible()
    }
    await expect(family.locator('article').first()).toContainText(first)
    await expect(family.locator('.pair.reply blockquote')).toBeInViewport({ ratio: 1 })
    await expect(family.locator('h1')).not.toHaveText('Waiting for a reply')
    await expect(button(family, 'Correct question').and(family.locator('.pair.reply button'))).toHaveAccessibleDescription(first)
  } finally {
    await endRoom(page)
    await family.close()
  }
})

test('change the day, reject a third browser and end with a private draft', async ({ page, browser }) => {
  const family = await browser.newPage()
  const other = await browser.newPage()
  const t = copy['en-IN']
  const first = visitQuestion['en-IN']
  const second = 'ಭಾನುವಾರದ ಬದಲು Monday ಬರಲಾ?'
  const privateWords = 'Let me check first.'
  const answer = 'തിങ്കളാഴ്ച വരൂ.'
  try {
    const link = await create(page)
    await join(family, link)
    await question(family, first)
    await editor(page).fill(privateWords)
    await button(page, t.hold).click()
    await expect(family.locator('.holding h3')).toHaveText(first)
    await other.goto(link)
    await button(other, t.join).click()
    await expect(other.getByText(t.invalid)).toBeVisible()
    await expect(other.locator('article, textarea')).toHaveCount(0)
    await expect(other.locator('main')).not.toContainText(first)

    await button(family, t.ask).click()
    await family.locator('main select').selectOption('kn-IN')
    await editor(family).fill(second)
    await button(family, t.confirm).click()
    await cards(page, second).getByRole('button', { name: t.answer }).click()
    await expect(editor(page)).toBeEmpty()
    await expect(family.locator('.holding, .pair')).toHaveCount(0)
    await editor(page).fill(answer)
    await expect(page.locator('.review')).toContainText(t.connectedFamily)
    await button(page, t.send).evaluate(el => {
      const send = el as HTMLButtonElement
      send.click()
      send.click()
    })
    for (const screen of [page, family]) {
      await expect(screen.locator('.pair h3')).toHaveText(second)
      await expect(screen.locator('.pair blockquote')).toHaveText(answer)
      await expect(cards(screen, first)).not.toContainText(answer)
    }
    await button(page, t.back).click()
    await expect(editor(page)).toHaveValue(privateWords)
    await expect(family.locator('main')).not.toContainText(privateWords)
    await expect(family.locator('.pair')).toHaveCount(1)
    await endRoom(page)
    for (const screen of [page, family]) {
      await expect(button(screen, t.home)).toBeVisible()
      await expect(screen.locator('article, textarea, blockquote')).toHaveCount(0)
      await expect(screen.locator('main')).not.toContainText(privateWords)
    }
  } finally { await other.close(); await family.close() }
})

for (const { code } of languages) test('editable Practice examples keep the reply with Sunday · ' + code,
  async ({ page, browser }) => {
    const family = await browser.newPage({ viewport: { width: 320, height: 820 } })
    const t = copy[code]
    const examples = questionCopy[code]
    try {
      await join(family, await create(page))
      await locale(family).selectOption(code)
      for (const example of practiceQuestions) {
        const chooser = family.locator('.practice-questions')
        await chooser.getByText(examples.examples).click()
        const choice = chooser.getByRole('button', { name: example[code], exact: true })
        await expect(choice).toHaveAttribute('lang', htmlLang(code))
        expect(await family.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        await choice.click()
        await expect(family.getByText(examples.checkExample)).toBeVisible()
        await expect(editor(family)).toHaveValue(example[code])
        await expect(editor(family)).toHaveAttribute('lang', htmlLang(code))
        await expect(button(family, t.confirm)).toBeEnabled()
        await expect(page.getByText(example[code], { exact: true })).toHaveCount(0)
        await button(family, t.confirm).click()
        await expect(cards(page, example[code])).toBeVisible()
        if (example === practiceQuestions[0]) await editor(page).fill('Yes.')
      }
      await expect(family.locator('blockquote')).toHaveCount(0)
      await button(page, 'Continue reply').click()
      await expect(editor(page)).toHaveValue('Yes.')
      await button(page, 'Send text').click()
      await expect(family.locator('.pair.reply h3')).toHaveText(practiceQuestions[0]![code])
      await expect(family.locator('.pair.reply blockquote')).toHaveText('Yes.')
      await expect(family.getByRole('heading', { name: practiceQuestions[1]![code] })).toBeVisible()
      await family.reload()
      await expect(family.locator('.pair.reply blockquote')).toHaveText('Yes.')
      await expect(locale(family)).toHaveValue(code)
      await endRoom(page)
    } finally { await family.close() }
  })

test('language pickers leave space for both icons on the landing, question and reply screens', async ({ page, browser }) => {
  async function checkPicker(screen: Page, selector: string) {
    const picker = screen.locator(selector)
    for (const { code } of [...languages.filter(l => l.code !== 'en-IN'), ...languages.filter(l => l.code === 'en-IN')]) {
      await picker.selectOption(code)
      await expect(picker).toHaveAttribute('lang', htmlLang(code))
      const fits = await picker.evaluate(select => {
        const icon = select.closest('label')!.querySelector('svg')!.getBoundingClientRect()
        const box = select.getBoundingClientRect()
        const style = getComputedStyle(select)
        const text = document.createElement('canvas').getContext('2d')!
        text.font = style.fontSize + ' ' + style.fontFamily
        const label = (select as HTMLSelectElement).selectedOptions[0]!.text
        const left = parseFloat(style.paddingLeft)
        const right = parseFloat(style.paddingRight)
        return style.appearance === 'none' && box.height >= 44 && box.left + left > icon.right &&
          right >= 24 && box.width - left - right >= Math.floor(text.measureText(label).width) &&
          document.documentElement.scrollWidth <= innerWidth
      })
      expect(fits, selector + ' ' + code).toBe(true)
    }
  }
  const context = await browser.newContext()
  try {
    const family = await context.newPage()
    await page.setViewportSize({ width: 1450, height: 900 })
    await page.goto('/')
    await checkPicker(page, 'header select')
    await join(family, await create(page))
    await button(family, 'New question').click()
    for (const screen of [page, family]) {
      await screen.setViewportSize({ width: 320, height: 920 })
      await screen.addStyleTag({ content: ':root { font-size: 200% }' })
    }
    await checkPicker(family, 'main select')
    await editor(family).fill('Tea?')
    const send = button(family, 'Send question')
    await expect(send).toBeEnabled()
    await send.scrollIntoViewIfNeeded()
    await send.click()
    await expect(cards(family, 'Tea?')).toBeVisible()
    await expect(page.locator('.compose .source')).toContainText('Tea?')
    await checkPicker(page, 'main select')
    await checkPicker(page, 'header select')
    await endRoom(page)
  } finally { await context.close() }
})

test('two people choose languages, interrupt a private reply, then leave', async ({ page, browser }) => {
  const other = await browser.newContext({ viewport: { width: 360, height: 800 } })
  try {
    const family = await other.newPage()
    let draftShared = false
    let sentEarly = false
    let allowed = false
    page.on('websocket', socket => socket.on('framesent', ({ payload }) => {
      if (!allowed && String(payload).includes('മോളേ')) draftShared = true
    }))
    family.on('websocket', socket => socket.on('framereceived', ({ payload }) => {
      if (!allowed && String(payload).includes('മോളേ')) sentEarly = true
    }))
    const link = await create(page)
    const secret = new URL(link).hash.slice('#family='.length)
    let leaked = false
    family.on('request', req => {
      if (req.url().includes(secret) || req.headers().referer?.includes(secret)) leaked = true
    })
    await family.goto('/')
    // An invitation holder cannot choose the participant role during the exchange.
    const status = await family.evaluate(async invite => {
      const response = await fetch('/api/join', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ invite, role: 'participant' }),
      })
      return response.status
    }, secret)
    expect(status).toBe(410)
    await join(family, link)
    await expect(button(page, 'Copy link')).toHaveCount(0)
    for (const a of ['ml-IN', 'kn-IN', 'en-IN']) for (const b of ['ml-IN', 'kn-IN', 'en-IN']) {
      await locale(page).selectOption(a)
      await locale(family).selectOption(b)
      await expect(locale(page)).toHaveValue(a)
      await expect(locale(family)).toHaveValue(b)
    }
    await locale(family).selectOption('kn-IN')
    await button(family, 'ಹೊಸ ಪ್ರಶ್ನೆ').click()
    await editor(family).fill(sunday)
    await editor(family).dispatchEvent('compositionstart')
    await editor(family).dispatchEvent('keydown', { key: 'Enter', isComposing: true })
    await expect(button(family, 'ಪ್ರಶ್ನೆ ಕಳುಹಿಸಿ')).toBeDisabled()
    await expect(page.getByText(sunday, { exact: true })).toHaveCount(0)
    await editor(family).dispatchEvent('compositionend')
    await button(family, 'ಪ್ರಶ್ನೆ ಕಳುಹಿಸಿ').click()
    await expect(cards(page, sunday)).toBeVisible()
    await page.locator('article select').selectOption('ml-IN')
    await page.locator('.quick summary').click()
    await button(page, 'വാ.').click()
    await expect(editor(page)).toHaveValue('വാ.')
    await editor(page).fill(draft)
    await expect(family.getByText(draft, { exact: true })).toHaveCount(0)
    await locale(family).selectOption('en-IN')
    await button(family, 'New question').click()
    await expect(button(page, 'Send text')).toHaveCount(0)
    await expect(cards(page, sunday)).toContainText(draft)
    await editor(family).fill(monday)
    await button(family, 'Send question').click()
    await expect(cards(page, monday)).toBeVisible()
    await expect(cards(page, monday)).not.toContainText(draft)
    await button(page, 'Continue reply').click()
    await expect(editor(page)).toHaveValue(draft)
    await editor(page).fill(reply)
    await editor(page).dispatchEvent('compositionstart')
    await editor(page).dispatchEvent('keydown', { key: 'Enter', isComposing: true })
    await expect(button(page, 'Send text')).toBeDisabled()
    await editor(page).dispatchEvent('compositionend')
    expect(draftShared || sentEarly).toBe(false)
    allowed = true
    await button(page, 'Send text').click()
    await expect(cards(family, sunday)).toContainText(reply)
    await expect(cards(family, monday)).not.toContainText(reply)
    await expect(cards(family, monday).getByRole('button', { name: 'Correct question' })).toBeVisible()
    await expect(family.locator('blockquote')).toHaveCount(1)
    await button(page, 'Reply to this').click()
    await expect(editor(page)).toHaveValue('')
    await page.locator('.quick summary').click()
    await button(page, 'Please repeat').click()
    await expect(editor(page)).toHaveValue('Please repeat')
    await button(page, 'Discard').click()
    await expect(editor(page)).toHaveValue('')
    await button(page, 'Give me a moment').click()
    await expect(family.locator('blockquote')).toHaveCount(1)
    await button(page, 'Send text').click()
    await expect(cards(family, monday).filter({ hasText: 'Give me a moment' })).toHaveCount(1)
    await expect(button(page, 'Reply to this')).toBeVisible()
    expect(leaked).toBe(false)
    await button(family, 'Leave room').click()
    await button(family, 'Leave room').click()
    for (const user of [page, family]) {
      await expect(button(user, 'Back to start')).toBeVisible()
      expect(await user.evaluate(() => !sessionStorage.getItem('wapas.tab'))).toBe(true)
      await expect(user.locator('article')).toHaveCount(0)
    }
    await family.goto(link)
    await button(family, 'Join as family').click()
    await expect(family.getByText(/invitation has expired/)).toBeVisible()
  } finally { await other.close() }
})

test('Practice keeps voice preferences in the room when browser storage is blocked', async ({ page, browser }) => {
  const context = await browser.newContext()
  try {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('Storage disabled', 'SecurityError') },
      })
    })
    const family = await context.newPage()
    await join(family, await create(page))
    await locale(page).selectOption('kn-IN')
    await question(family, 'Which day?')
    const selection = page.locator('.selection')
    await editor(page).fill('OK')
    await expect(selection).toContainText('ಆದ್ಯತೆಯ ಭಾಷೆ · ಕನ್ನಡ · Chaitra')
    await editor(page).fill('Njan varaam')
    await expect(selection).toContainText('മലയാളം · Anagha')
    const toggle = button(page, 'ಧ್ವನಿ ಬದಲಿಸಿ')
    await toggle.click()
    await button(page, 'Midhun').press('Enter')
    await expect(toggle).toBeFocused()
    await editor(page).fill('Sunday morning')
    await expect(selection).toContainText('English · Sanchita')
    await editor(page).fill('നാളെ വരാം')
    await expect(selection).toContainText('മലയാളം · Midhun')
    await expect(locale(family)).toHaveValue('en-IN')
    await expect(family.locator('blockquote')).toHaveCount(0)
    await button(page, 'ಪಠ್ಯ ಕಳುಹಿಸಿ').click()
    await expect(family.locator('blockquote')).toHaveAttribute('lang', 'ml-IN')
    await expect(family.locator('blockquote')).toHaveText('നാളെ വരാം')
    await expect(family.getByText('Midhun')).toHaveCount(0)
  } finally { await context.close() }
})

test('a fresh question, correction, disconnection and resumption need a deliberate send', async ({ page, browser }) => {
  const context = await browser.newContext()
  try {
    const family = await context.newPage()
    const link = await create(page)
    await join(family, link)
    await question(family, 'Would you like some tea?')
    await editor(page).fill('Tea, please.')
    await button(family, 'Correct question').click()
    await editor(family).fill('Would you like some coffee?')
    await button(family, 'Save correction').click()
    await expect(cards(page, 'Would you like some coffee?')).toContainText('Tea, please.')
    await expect(page.getByText('Would you like some tea?', { exact: true })).toBeVisible()
    await button(page, 'Continue reply').click()
    await editor(page).fill('Coffee with milk.')
    await family.reload()
    await expect(button(family, 'New question')).toBeEnabled()
    await expect(button(page, 'Continue reply')).toBeEnabled()
    await expect(family.getByText('Coffee with milk.')).toHaveCount(0)
    await button(page, 'Continue reply').click()
    await expect(editor(page)).toHaveValue('Coffee with milk.')
    await button(page, 'Send text').click()
    await expect(cards(family, 'Would you like some coffee?')).toContainText('Coffee with milk.')
    await page.reload()
    await expect(button(page, 'End room')).toBeEnabled()
    await expect(family.locator('blockquote')).toHaveCount(1)
    await button(family, 'Correct question').click()
    await editor(family).fill('Coffee tomorrow?')
    await button(family, 'Save correction').click()
    await expect(cards(page, 'Coffee tomorrow?')).toBeVisible()
    await expect(cards(page, 'Would you like some coffee?')).toContainText('Coffee with milk.')
    await expect(cards(page, 'Coffee tomorrow?')).not.toContainText('Coffee with milk.')
    await endRoom(page)
    await expect(button(family, 'Back to start')).toBeVisible()
  } finally { await context.close() }
})

test('revocation, normal links and tab isolation on one device', async ({ page, context }) => {
  await page.addInitScript(() => {
    // Exercise Copy link without overwriting the user's system clipboard.
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText(value: string) {
        const field = document.querySelector<HTMLInputElement>('.share input')
        if (!value || field?.value !== value) throw new Error('Wrong link')
      } },
    })
  })
  const first = await create(page)
  await button(page, 'Copy link').click()
  await expect(page.getByText('Copied', { exact: true })).toBeVisible()
  await button(page, 'Revoke link').click()
  await expect(button(page, 'Create new link')).toBeVisible()
  const preview = await context.newPage()
  await preview.goto(first)
  await button(preview, 'Join as family').click()
  await expect(preview.getByText(/invitation has expired/)).toBeVisible()
  await button(page, 'Create new link').click()
  const popup = context.waitForEvent('page')
  await page.getByRole('link', { name: 'Open family link' }).click()
  const family = await popup
  await button(family, 'Join as family').click()
  await expect(button(family, 'New question')).toBeEnabled()
  await expect(button(page, 'End room')).toBeVisible()
  const blank = context.waitForEvent('page')
  await page.evaluate(() => { window.open('/', '_blank') })
  const sibling = await blank
  await expect(button(sibling, 'Create room')).toBeVisible()
  await expect(button(sibling, 'End room')).toHaveCount(0)
  await expect(button(sibling, 'Leave room')).toHaveCount(0)
  await endRoom(page)
})

test('an offline participant can edit and reconnect without sending a queued reply', async ({ page, browser }) => {
  const context = await browser.newContext()
  try {
    const family = await context.newPage()
    await join(family, await create(page))
    await question(family, 'Which bus should we take?')
    await editor(page).fill('The early bus.')
    await page.context().setOffline(true)
    await expect(button(page, 'Send text')).toBeDisabled()
    await expect(family.getByText(/Waiting for the other person/)).toBeVisible({ timeout: 12000 })
    await editor(page).fill('The late bus.')
    await page.context().setOffline(false)
    await expect(page.getByText('Connected', { exact: true })).toBeVisible({ timeout: 12000 })
    await expect(cards(page, 'Which bus should we take?')).toContainText('The late bus.')
    await expect(family.locator('blockquote')).toHaveCount(0)
    await button(page, 'Continue reply').click()
    await expect(editor(page)).toHaveValue('The late bus.')
    await button(page, 'Send text').click()
    await expect(family.locator('blockquote')).toHaveText('The late bus.')
    await endRoom(page)
  } finally { await context.close() }
})
