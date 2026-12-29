import { test, expect, type Browser, type Page } from '@playwright/test'
import { createServer } from 'node:http'
import express from 'express'
import { practice } from '../src/server/practice.ts'
import { hostedLive } from '../src/server/hosted-live.ts'
import { publicLive } from '../src/server/public-live.ts'
import { serverSettings } from '../src/server/hosting.ts'
import { translationCopy } from '../src/client/translation-copy.ts'
import { microphone } from './microphone.ts'
import { ask } from './pair.ts'
import { chat, prism } from '../tests/ideas.ts'
import { copy } from '../src/client/copy.ts'
import { languages, type Language } from '../src/languages.ts'
import { deferred, wav } from '../tests/wav.ts'

const hi = 'मैं कल आ रही हूँ।'
const te = 'నేను రేపు వస్తున్నాను.'
const kn = 'ನಾನು ಕಾಯುತ್ತೇನೆ.'
const reply = 'मैं इंतज़ार करूँगा।'
const en = translationCopy['en-IN']
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

type VoiceFixture = { transcripts: string[]; translate: (input: string, target: Language) => string }
async function setup(browser: Browser, primary: Page, run: (family: Page, calls: string[], pair: () => Promise<[Page, Page]>) => Promise<void>, fault?: 'translate' | 'transcribe' | 'detect' | 'speak' | Promise<Response>, fixture?: VoiceFixture) {
  const app = express()
  const http = createServer(app)
  const origin = 'https://example.onrender.com'
  const env = { NODE_ENV: 'production', RENDER: 'true', RENDER_EXTERNAL_URL: origin, WAPAS_HOSTED_LIVE: origin,
    WAPAS_PUBLIC_LIVE: 'true', WAPAS_OWNER_TOKEN: 'a'.repeat(64), SARVAM_API_KEY: 'fixture' }
  const calls: string[] = []
  const guests = publicLive(serverSettings(env, false), env, async (url, init) => {
    if (init?.body instanceof FormData) {
      const code = init.body.get('language_code')
      calls.push('stt/' + code)
      if (fixture) return Response.json({ transcript: fixture.transcripts.shift(), language_code: code === 'unknown' ? 'kn-IN' : code })
      if (fault === 'detect' && code === 'unknown') return Response.json({ transcript: 'private', language_code: 'unknown' })
      if (fault === 'transcribe') return new Response('', { status: 503 })
      return Response.json({ transcript: code === 'kn-IN' ? kn : hi, language_code: code === 'kn-IN' ? 'kn-IN' : 'hi-IN' })
    }
    const body = JSON.parse(String(init?.body))
    if (String(url).endsWith('/systemone')) {
      calls.push(body.model)
      return Response.json(prism())
    }
    if (String(url).endsWith('/chat/completions')) {
      calls.push(body.model)
      return Response.json(chat(['Tea, please.', 'Coffee, please.', 'Anything else?']))
    }
    if (String(url).endsWith('/translate')) {
      const { input, source_language_code: source, target_language_code: target } = body
      calls.push(source + '/' + target + '/' + input + (body.speaker_gender ? '/' + body.speaker_gender : ''))
      if (fixture) return Response.json({ source_language_code: source, translated_text: fixture.translate(input, target) })
      if (fault === 'translate') return new Response('', { status: 503 })
      return Response.json({ source_language_code: source, translated_text: target === 'hi-IN' ?
        reply : target === 'kn-IN' ? 'ನಾನು ನಾಳೆ ಬರುತ್ತೇನೆ.' : input === hi ? te : 'కొత్త కుండ ఎక్కడ ఉంది?' })
    }
    calls.push('tts/' + body.language_code + '/' + body.text + '/' + body.speaker)
    if (fault instanceof Promise) return fault
    if (fault === 'speak') return new Response('', { status: 503 })
    return Response.json({ audios: [wav(12000)] })
  })
  const owner = hostedLive(serverSettings(env, false), env, async () => { throw new Error('No private requests') })
  const { io } = practice(app, http, Date.now, undefined, undefined, undefined, false, owner, guests)
  app.use(express.static('dist/client'))
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
  const address = http.address()
  if (!address || typeof address === 'string') throw new Error()
  const base = 'http://127.0.0.1:' + address.port
  const pages: Page[] = []
  async function another(width: number) {
    const p = await browser.newPage({ viewport: { width, height: 820 } })
    pages.push(p)
    return p
  }
  async function pair(first?: Page): Promise<[Page, Page]> {
    const page = first ?? await another(1280)
    const family = await another(360)
    await microphone(page, 'stub', 24000)
    await microphone(family, 'stub', 24000)
    await page.goto(base)
    await expect(button(page, 'Try a 30-second example')).toBeVisible()
    if (first) await page.locator('.experience').click()
    else await button(page, 'Create room').click()
    await expect(page.locator('input[type=password]')).toHaveCount(0)
    await family.goto(await page.getByLabel('Family link').inputValue())
    await button(family, 'Join as family').click()
    await enable(page, family)
    return [page, family]
  }
  try {
    const [, family] = await pair(primary)
    await run(family, calls, pair)
  } finally {
    await Promise.all(pages.map(p => p.close()))
    await io.close()
  }
}

async function enable(page: Page, family: Page) {
  await button(page, 'Allow Live').click()
  await expect(page.locator('.mode.live')).toHaveCount(0)
  await button(family, 'Allow Live').click()
  for (const p of [page, family]) {
    await expect(p.locator('.mode.live')).toBeVisible()
    await expect(p.locator('input[type=password]')).toHaveCount(0)
    await expect(p.getByText('Use example', { exact: true })).toHaveCount(0)
    expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
}
async function record(page: Page, family = true, during?: () => Promise<void>, hint = family ? 'unknown' : 'kn-IN') {
  await button(page, family ? 'Ask by voice' : 'Record voice').click()
  if (hint !== 'unknown') {
    await page.getByLabel('Detect language automatically').uncheck()
    await page.locator('.mic select').selectOption(hint)
  }
  await page.getByRole('checkbox', { name: /Allow the microphone/ }).check()
  await button(page, 'Start recording').click()
  await expect(page.getByText('Recording', { exact: true })).toBeVisible()
  await during?.()
  await button(page, 'Stop recording').click()
  await expect(button(page, 'Listen to clip')).toBeVisible()
  await expect(button(page, 'Send voice')).toBeVisible()
}
async function share(page: Page) {
  await page.getByRole('checkbox', { name: /Allow the listener/ }).check()
  await button(page, 'Send voice').click()
}
async function select(page: Page, panel: string, name: string) {
  const field = page.locator('.translation.' + panel)
  await field.locator('.language-toggle').click()
  await field.getByRole('button', { name, exact: true }).click()
}

test('public room · approved Hindi transcript, Telugu reading and a nonspeaking Kannada to Hindi reply', async ({ page, browser }) => {
  const speech = deferred<Response>()
  await setup(browser, page, async (family, calls) => {
    await record(family)
    expect(calls).toEqual([])
    await button(family, 'Transcribe').click()
    await expect(family.locator('#question')).toHaveValue(hi)
    await family.locator('#question').fill(hi + '…')
    await expect(page.getByText(hi + '…')).toHaveCount(0)
    await family.locator('#question').fill(hi)
    await button(family, 'Send question').click()
    await expect(page.locator('.source h2')).toHaveText(hi)
    await select(page, 'reading', 'తెలుగు')
    await expect(page.getByLabel(en.note)).toHaveValue(te)
    await page.locator('#draft').fill(kn)
    await select(page, 'spoken', 'हिन्दी')
    await button(page, 'Translate').click()
    await expect(page.getByLabel(en.preview)).toHaveValue(reply)
    await expect(button(page, 'Speak')).toBeDisabled()
    for (const item of await page.locator('.verification input').all()) await item.check()
    await button(page, 'Speak').click()
    await expect(page.getByText('Generating speech…')).toBeVisible()
    await expect(family.locator('#to-play')).toHaveCount(0)
    speech.resolve(Response.json({ audios: [wav(12000)] }))
    await expect(page.getByText(copy['en-IN'].preparing)).toBeVisible()
    await expect(family.locator('#to-play')).toHaveText(reply)
    await button(family, 'Play').click()
    await button(family, 'Replay').click()
    await expect(button(family, 'Replay')).toBeVisible()
    expect(calls).toEqual(['stt/unknown', 'hi-IN/te-IN/' + hi, 'kn-IN/hi-IN/' + kn,
      'tts/hi-IN/' + reply + '/aditya_hi_conversational'])
    await ask(family, 'Where is the new flower pot?')
    await button(page, 'Reply to this').click()
    await page.locator('.reading .outline').click()
    await expect(page.getByLabel(en.note)).toHaveValue('కొత్త కుండ ఎక్కడ ఉంది?')
    expect(calls.at(-1)).toBe('en-IN/te-IN/Where is the new flower pot?')
  }, speech.promise)
})

async function listen(page: Page, language: string, expected: string) {
  const card = page.locator('.voice-note').first()
  await card.getByText('Play original', { exact: true }).click()
  await button(page, 'Pause').click()
  await button(page, 'Resume').click()
  await button(page, 'Replay').click()
  await expect(button(page, 'Replay')).toBeVisible()
  await card.locator('summary').click()
  await card.getByRole('checkbox').check()
  await card.getByLabel('Read in my language', { exact: true }).selectOption(language)
  await button(page, 'Read in my language').click()
  await expect(card.getByText(expected, { exact: true })).toBeVisible()
  await card.getByLabel('Listen in my language', { exact: true }).selectOption(language)
  await button(page, 'Listen in my language').click()
  await button(page, 'Play').click()
  await expect(card.getByRole('button', { name: 'Replay', exact: true })).toHaveCount(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

test('public original messages · independent playback and translated stock speech both ways', async ({ page, browser }) => {
  test.setTimeout(50_000)
  await setup(browser, page, async (family, calls) => {
    await record(family)
    await share(family)
    await expect(page.locator('.voice-note')).toBeVisible()
    expect(calls).toEqual([])
    await listen(page, 'kn-IN', 'ನಾನು ನಾಳೆ ಬರುತ್ತೇನೆ.')
    expect(calls).toHaveLength(3)
    await record(page, false)
    await share(page)
    await expect(family.locator('.voice-note')).toBeVisible()
    expect(calls).toHaveLength(3)
    await listen(family, 'hi-IN', reply)
    expect(calls).toEqual(['stt/unknown', 'hi-IN/kn-IN/' + hi, 'tts/kn-IN/ನಾನು ನಾಳೆ ಬರುತ್ತೇನೆ./chaitra_kn_conversation',
      'stt/kn-IN', 'kn-IN/hi-IN/' + kn, 'tts/hi-IN/' + reply + '/aditya_hi_conversational'])
  })
})

test('public original · provider failure keeps playback, rejoin restores private question choice and fresh consent', async ({ page, browser }) => {
  await setup(browser, page, async (family, calls) => {
    await record(family)
    await share(family)
    const card = page.locator('.voice-note')
    await card.locator('summary').click()
    await card.getByRole('checkbox').check()
    await button(page, 'Read in my language').click()
    await expect(card.getByRole('alert')).toContainText('Translation · Service unavailable')
    await button(page, 'Play original').click()
    await expect(button(page, 'Replay')).toBeVisible()
    await page.locator('#draft').fill('Something private')
    await page.context().setOffline(true)
    await expect(page.locator('.mode.live')).toHaveCount(0)
    await page.context().setOffline(false)
    await enable(page, family)
    await expect(family.getByText('Something private')).toHaveCount(0)
    const paused = page.locator('article').filter({ hasText: 'Something private' })
    await expect(paused.getByRole('button', { name: 'Play original' })).toBeVisible()
    await paused.getByRole('button', { name: 'Continue reply' }).click()
    await expect(page.locator('#draft')).toHaveValue('Something private')
    await button(page, 'Play original').click()
    await expect(button(page, 'Replay')).toBeVisible()
    expect(calls).toHaveLength(2)
  }, 'translate')
})

test('simultaneous guest rooms · an interruption never retargets the earlier voice reply', async ({ page, browser }) => {
  await setup(browser, page, async (family, calls, pair) => {
    const [other, second] = await pair()
    await ask(family, 'Shall I visit on Sunday?')
    await ask(second, 'Which song did you enjoy?')
    await record(page, false, () => ask(family, 'How about Monday?'))
    await expect(button(page, 'Send voice')).toBeDisabled()
    await page.locator('article').filter({ hasText: 'Shall I visit on Sunday?' }).getByRole('button', { name: 'Reply to this' }).click()
    await button(page, 'Send voice').click()
    for (const device of [page, family]) {
      await expect(device.locator('.pair.reply h3')).toHaveText('Shall I visit on Sunday?')
      await expect(device.getByText('How about Monday?', { exact: true })).toBeVisible()
    }
    await expect(other.getByText('Shall I visit on Sunday?')).toHaveCount(0)
    await expect(second.locator('.voice-note')).toHaveCount(0)
    await expect(button(family, 'Play original')).toBeVisible()
    await expect(family.locator('.voice-tools input')).toHaveCount(0)
    expect(calls).toEqual([])
  })
})

test('participant starts by voice, checks an editable transcript, and family approves a translated spoken question', async ({ page, browser }) => {
  await setup(browser, page, async (family, calls) => {
    await button(page, 'I want to say something').click()
    await record(page, false)
    await button(page, 'Transcribe').click()
    await expect(page.locator('#draft')).toHaveValue(kn)
    await expect(family.getByText(kn)).toHaveCount(0)
    await page.locator('#draft').fill(kn + ' ಸರಿ.')
    await button(page, 'Send text').click()
    await expect(family.locator('.message blockquote')).toHaveText(kn + ' ಸರಿ.')
    await button(family, 'New question').click()
    await family.locator('#question').fill(hi)
    await family.locator('.voice-tools summary').click()
    await family.getByLabel(en.written, { exact: true }).selectOption('te-IN')
    await button(family, 'Translate').click()
    await expect(family.getByLabel(en.preview)).toHaveValue(te)
    await button(family, en.approve).click()
    await expect(family.locator('#question')).toHaveValue(te)
    await expect(page.getByText(te)).toHaveCount(0)
    await button(family, 'Speak').click()
    await expect(page.locator('.source h2')).toHaveText(te)
    await button(page, 'Play').click()
    await expect(button(page, 'Replay')).toBeVisible()
    expect(calls.slice(0, 2)).toEqual(['stt/kn-IN', 'hi-IN/te-IN/' + hi])
    expect(calls[2]).toContain('tts/te-IN/' + te + '/')
  })
})

test('neither person needs a provider or a transcript to initiate and exchange original messages', async ({ page, browser }) => {
  await setup(browser, page, async (family, calls) => {
    await button(family, 'Stop Live').click()
    await expect(page.locator('.mode.live')).toHaveCount(0)
    await button(page, 'I want to say something').click()
    await record(page, false)
    await button(page, 'Listen to clip').click()
    await expect(button(page, 'Transcribe')).toHaveCount(0)
    await expect(family.locator('.voice-note')).toHaveCount(0)
    await button(page, 'Send voice').click()
    await button(family, 'Play original').click()
    await expect(button(family, 'Replay')).toBeVisible()
    await record(family)
    await button(family, 'Send voice').click()
    await button(page, 'Play original').click()
    await expect(button(page, 'Replay')).toBeVisible()
    expect(calls).toEqual([])
  })
})

test('public ideas require permission and stay private on a held turn', async ({ page, browser }) => {
  const t = copy['en-IN']
  await setup(browser, page, async (family, calls) => {
    await ask(family, 'Tea or coffee?')
    await button(page, t.hold).click()
    await expect(button(page, t.getIdeas)).toHaveCount(0)
    await button(family, t.allowIdeas).click()
    await button(page, t.getIdeas).click()
    await button(page, t.showIdeas).click()
    await button(page, 'Tea, please.').click()
    await expect(page.locator('#draft')).toHaveValue('Tea, please.')
    await expect(family.getByText('Tea, please.')).toHaveCount(0)
    expect(calls).toEqual(['sarvam-prism', 'sarvam-105b'])
  })
})

test('all eleven public voice interfaces fit a narrow phone and an independent desktop', async ({ page, browser }) => {
  test.setTimeout(55_000)
  await page.setViewportSize({ width: 320, height: 780 })
  await setup(browser, page, async (family, calls) => {
    await family.setViewportSize({ width: 1280, height: 900 })
    await record(family)
    await share(family)
    await page.locator('.voice-note summary').click()
    await page.locator('.voice-note input').check()
    for (const { code } of languages) {
      await page.locator('header select').selectOption(code)
      await expect(page.locator('.voice-note .picker select')).toHaveCount(2)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), code).toBe(true)
      await expect(family.locator('header select')).toHaveValue('en-IN')
    }
    expect(calls).toEqual([])
  })
})

test('failed transcription preserves the preview for an explicit original send', async ({ page, browser }) => {
  await setup(browser, page, async (family, calls) => {
    await record(family)
    await button(family, 'Transcribe').click()
    await expect(family.locator('.mic [role=alert]')).toBeVisible()
    await expect(button(family, 'Listen to clip')).toBeEnabled()
    await expect(family.locator('#question')).toHaveCount(0)
    await expect(page.locator('.voice-note')).toHaveCount(0)
    await button(family, 'Send voice').click()
    await button(page, 'Play original').click()
    await expect(button(page, 'Replay')).toBeVisible()
    expect(calls).toEqual(['stt/unknown'])
  }, 'transcribe')
})

test('a failed synthetic listening request preserves the translation and original with no automatic retry', async ({ page, browser }) => {
  await setup(browser, page, async (family, calls) => {
    await record(family)
    await share(family)
    const card = page.locator('.voice-note')
    await card.locator('summary').click()
    await card.getByRole('checkbox').check()
    await card.getByLabel('Listen in my language', { exact: true }).selectOption('kn-IN')
    await button(page, 'Listen in my language').click()
    await expect(card.getByRole('alert')).toContainText('Synthetic speech · Service unavailable')
    await expect(card.getByText('ನಾನು ನಾಳೆ ಬರುತ್ತೇನೆ.')).toBeVisible()
    await expect(button(page, 'Play')).toHaveCount(0)
    await button(page, 'Play original').click()
    await expect(button(page, 'Replay')).toBeVisible()
    expect(calls).toHaveLength(3)
  }, 'speak')
})

test('the separate owner form cannot confer access on an unauthenticated guest', async ({ page, browser }) => {
  await setup(browser, page, async (family, calls) => {
    const separate = await browser.newPage()
    try {
      await separate.goto(new URL('/#owner', page.url()).href)
      await button(separate, 'Create room').click()
      await separate.locator('.operator summary').click()
      await separate.locator('input[type=password]').fill('b'.repeat(64))
      await button(separate, 'Create Live invitation').click()
      await expect(separate.locator('.operator [role=alert]')).toBeVisible()
      await expect(separate.locator('input[type=password]')).toBeEmpty()
      await expect(separate.locator('.mode.live')).toHaveCount(0)
      await expect(family.locator('.mode.live')).toBeVisible()
      expect(calls).toEqual([])
    } finally { await separate.close() }
  })
})

test('an unsupported detection can be retried on the received recording in Kannada without a resend', async ({ page, browser }) => {
  await setup(browser, page, async (family, calls) => {
    await record(family)
    await share(family)
    const card = page.locator('.voice-note')
    await card.locator('summary').click()
    await card.getByRole('checkbox').check()
    await button(page, 'Transcribe').click()
    await expect(card.getByRole('alert')).toContainText('Transcribe · Choose the spoken language')
    await expect(card.getByText('private', { exact: true })).toHaveCount(0)
    await button(page, 'Play original').click()
    await expect(button(page, 'Replay')).toBeVisible()
    await card.getByLabel('Spoken language', { exact: true }).selectOption('kn-IN')
    expect(calls).toEqual(['stt/unknown'])
    await button(page, 'Retry').click()
    await expect(card.getByText(kn, { exact: true })).toBeVisible()
    await card.getByLabel('Read in my language', { exact: true }).selectOption('hi-IN')
    await button(page, 'Read in my language').click()
    await expect(card.getByText(reply, { exact: true })).toBeVisible()
    expect(calls).toEqual(['stt/unknown', 'stt/kn-IN', 'kn-IN/hi-IN/' + kn])
  }, 'detect')
})

test('each speaker can choose wording only for their own outgoing translation, then edit before approval', async ({ page, browser }) => {
  await setup(browser, page, async (family, calls) => {
    await button(family, 'New question').click()
    await family.locator('#question').fill(hi)
    await family.locator('.voice-tools summary').click()
    await family.getByLabel(en.written, { exact: true }).selectOption('te-IN')
    const choice = family.getByLabel('My wording')
    await expect(choice).toHaveValue('')
    await choice.selectOption('Female')
    expect(calls).toEqual([])
    await button(family, 'Translate').click()
    await expect(family.getByLabel(en.preview)).toHaveValue(te)
    await expect(family.locator('#question')).toHaveValue(hi)
    await button(family, en.approve).click()
    await button(family, 'Send question').click()
    await expect(page.locator('.source h2')).toHaveText(te)
    await page.locator('#draft').fill(kn)
    await select(page, 'spoken', 'हिन्दी')
    await expect(page.getByLabel('My wording')).toHaveValue('')
    await page.getByLabel('My wording').selectOption('Male')
    expect(calls).toEqual(['hi-IN/te-IN/' + hi + '/Female'])
    await button(page, 'Translate').click()
    await expect(page.getByLabel(en.preview)).toHaveValue(reply)
    await page.getByLabel(en.preview).fill(reply + ' ठीक है।')
    await expect(button(page, 'Speak')).toBeDisabled()
    await expect(family.locator('.message')).toHaveCount(0)
    expect(calls[1]).toBe('kn-IN/hi-IN/' + kn + '/Male')
  })
})

test('family can retry private recognition on the same clip and edit it without sharing', async ({ page, browser }) => {
  await setup(browser, page, async (family, calls) => {
    await record(family)
    await button(family, 'Transcribe').click()
    await expect(family.locator('.mic [role=alert]')).toContainText('Choose the spoken language')
    await family.getByLabel('Detect language automatically').uncheck()
    await family.locator('.mic select').selectOption('kn-IN')
    await expect(button(family, 'Listen to clip')).toBeEnabled()
    expect(calls).toEqual(['stt/unknown'])
    await button(family, 'Retry · Transcribe').click()
    await expect(family.locator('#question')).toHaveValue(kn)
    await family.locator('#question').fill(kn + ' ಸರಿ.')
    await expect(page.getByText(kn, { exact: false })).toHaveCount(0)
    expect(calls).toEqual(['stt/unknown', 'stt/kn-IN'])
  }, 'detect')
})

const sundayQuestion = 'ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?'
const sundayAnswer = 'ಹೌದು ಮಗಳೇ, ಭಾನುವಾರ ಮಧ್ಯಾಹ್ನ ಬಾ.'
const readings = {
  'ta-IN': 'ஆம் மகளே, ஞாயிற்றுக்கிழமை மதியம் வா.',
  'en-IN': 'Yes dear, come on Sunday afternoon.',
  'hi-IN': 'हाँ बेटी, रविवार दोपहर को आना।',
  'ml-IN': 'അതെ മോളേ, ഞായറാഴ്ച ഉച്ചയ്ക്ക് വരൂ.',
} as const

for (const hint of ['unknown', 'kn-IN']) test('original question and reply · private language switching · ' + hint, async ({ page, browser }) => {
  test.setTimeout(50_000)
  await setup(browser, page, async (family, calls) => {
    await record(family, true, undefined, hint)
    await share(family)
    await listen(page, 'ta-IN', 'அப்பா, நான் ஞாயிற்றுக்கிழமை வரலாமா?')
    await record(page, false, undefined, hint)
    await share(page)
    const note = family.locator('.voice-note').first()
    await note.getByRole('button', { name: 'Play original' }).click()
    await expect(button(family, 'Replay')).toBeVisible()
    await note.locator('summary').click()
    await note.getByRole('checkbox').check()
    let requests = 0
    family.on('request', r => { if (r.url().endsWith('/api/voice')) requests++ })
    await button(family, 'Transcribe').click()
    await expect(note.getByText(sundayAnswer, { exact: true })).toBeVisible()
    for (const [language, translated] of Object.entries(readings)) {
      await note.getByLabel('Read in my language', { exact: true }).selectOption(language)
      await button(family, 'Read in my language').click()
      await expect(note.getByText(translated, { exact: true })).toBeVisible()
      await note.getByLabel('Listen in my language', { exact: true }).selectOption(language)
      await button(family, 'Listen in my language').click()
      await button(family, 'Play').click()
      await expect(note.getByRole('button', { name: 'Replay', exact: true })).toHaveCount(2)
      await expect(page.getByText(translated, { exact: true })).toHaveCount(0)
      expect(calls.at(-1)).toBe('tts/' + language + '/' + translated + '/' +
        languages.find(l => l.code === language)!.voices[0].speaker)
    }
    // A successful Read does not require a second reading request to Listen.
    expect(requests).toBe(9)
    expect(calls.filter(c => c.startsWith('stt/'))).toEqual(['stt/' + hint, 'stt/' + hint])
    expect(calls.filter(c => c.includes(sundayAnswer))).toHaveLength(4)
  }, undefined, {
    transcripts: [sundayQuestion, sundayAnswer],
    translate: (input, target) => input === sundayQuestion ? 'அப்பா, நான் ஞாயிற்றுக்கிழமை வரலாமா?'
      : readings[target as keyof typeof readings],
  })
})

test('a text question can receive a short voice answer with a regional affirmative', async ({ page, browser }) => {
  await setup(browser, page, async (family, calls) => {
    await ask(family, sundayQuestion)
    await record(page, false)
    await share(page)
    await listen(family, 'ta-IN', 'ஆமாம்.')
    expect(calls).toEqual(['stt/kn-IN', 'kn-IN/ta-IN/ಹೌದು.', 'tts/ta-IN/ஆமாம்./vijay_ta_narration'])
  }, undefined, { transcripts: ['ಹೌದು.'], translate: () => 'ஆமாம்.' })
})

test('the family listener can recover from a blocked translation without re-recording or sending the draft', async ({ page, browser }) => {
  let first = true
  await setup(browser, page, async (family, calls) => {
    await ask(family, sundayQuestion)
    await record(page, false)
    await share(page)
    const card = family.locator('.voice-note')
    await card.locator('summary').click()
    await card.getByRole('checkbox').check()
    await button(family, 'Listen in my language').click()
    await expect(card.getByRole('alert')).toContainText('Translation · Could not verify the meaning')
    await expect(card.getByText('Nothing is fine.')).toHaveCount(0)
    await expect(button(family, 'Play')).toHaveCount(0)
    await button(family, 'Play original').click()
    await expect(button(family, 'Replay')).toBeVisible()
    expect(calls).toHaveLength(2)
    await button(family, 'Listen in my language').click()
    await expect(card.getByText('Everything is fine.')).toBeVisible()
    await expect(button(family, 'Play')).toBeVisible()
    expect(calls).toHaveLength(4)
    expect(calls.filter(c => c.startsWith('stt/'))).toHaveLength(1)
  }, undefined, { transcripts: ['ಎಲ್ಲ ಚೆನ್ನಾಗಿದೆ.'], translate: () => {
    if (!first) return 'Everything is fine.'
    first = false
    return 'Nothing is fine.'
  } })
})
