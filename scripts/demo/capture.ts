import type { Locator, Page } from '@playwright/test'
import { questionCopy } from '../../src/client/question-copy.ts'
import { sampleRate } from '../../src/languages.ts'
import { lines } from './limits.ts'

export const recorderPolicy = "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; " +
  "media-src 'self' blob:; connect-src 'self' ws://127.0.0.1:*"

export const stages = ['record', 'transcript', 'question', 'reading', 'options', 'draft', 'interrupt',
  'paused', 'review', 'play', 'received', 'check', 'clarified'] as const
export type Stage = typeof stages[number]
export type Take = { frames: Map<Stage, Buffer>; pcm: Buffer; options: boolean }
export const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const visible = (item: Locator) => item.waitFor({ state: 'visible' })

// Listen only on the receiver. Wapas sends a single binary PCM attachment
// for a clip. Reject cancelled, overlapping, failed or incomplete playback.
export function monitor(family: Page) {
  let audio: Buffer | undefined
  let sendId: string | undefined
  let started = false
  let finished = false
  let invalid = false
  family.on('websocket', socket => {
    if (new URL(socket.url()).pathname !== '/socket.io/') return
    socket.on('framereceived', ({ payload }) => {
      if (typeof payload !== 'string') {
        if (!sendId || audio) invalid = true
        else audio = payload
      } else if (payload.startsWith('451-["clip",')) {
        try {
          const [, ticket] = JSON.parse(payload.slice(4))
          if (sendId || typeof ticket.sendId !== 'string' || ticket.text !== lines.reply ||
              ticket.voice !== 'chaitra_kn_conversation' || ticket.language !== 'kn-IN') invalid = true
          else sendId = ticket.sendId
        } catch { invalid = true }
      } else if (sendId && !finished && payload.startsWith('42["stop",')) invalid = true
    })
    socket.on('framesent', ({ payload }) => {
      if (typeof payload !== 'string' || !/^42\d*\["playback",/.test(payload)) return
      if (!sendId || !payload.includes(JSON.stringify(sendId))) invalid = true
      else if (payload.endsWith(',"started"]') && audio && !started) started = true
      else if (payload.endsWith(',"finished"]') && started && !finished) finished = true
      else invalid = true
    })
  })
  return () => {
    if (!sendId || !finished || invalid || !audio || audio.byteLength % 2 || audio.length < sampleRate / 4 ||
        audio.length > 2 * sampleRate * 12 || !audio.some(n => n !== 0)) throw new Error('No completed stock playback')
    return audio
  }
}

// A private operator cue outside the React app. Never appears in the edit.
export async function cue(p: Page, message: string, target?: Locator, next?: string) {
  await p.bringToFront()
  await p.evaluate(({ message, next }) => {
    document.getElementById('demo-guide')?.remove()
    const guide = document.createElement('aside')
    guide.id = 'demo-guide'
    guide.setAttribute('role', 'status')
    guide.style.cssText = 'background:#123e36;color:#fff9f0;font:600 16px/1.5 system-ui;padding:12px 16px;position:sticky;top:0;z-index:1000'
    guide.textContent = 'Recorder · ' + message
    if (next) {
      const b = document.createElement('button')
      b.textContent = next
      b.style.cssText = 'display:block;margin:8px auto 0;background:#fff2d8;color:#073e34'
      b.onclick = () => b.remove()
      guide.append(b)
    }
    document.body.prepend(guide)
  }, { message, next })
  if (target) await target.evaluate(el => el.scrollIntoView({ block: 'center' }))
  if (next) await p.locator('#demo-guide button').waitFor({ state: 'detached' })
}

export async function capture(p: Page, f: Page, playback: () => Buffer, off: () => void) {
  const frames = new Map<Stage, Buffer>()
  const shot = async (id: Stage, item: Locator) => {
    await visible(item)
    const safe = await item.evaluate(node => {
      const all = [node, ...node.querySelectorAll('input, textarea')]
      return !node.closest('.operator') && !node.querySelector('code, .operator, canvas, a[href]') &&
        !all.some(el => /https?:|[0-9a-f]{12}|[a-z0-9_-]{36,}|@/i.test(
          el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value : el.textContent ?? ''))
    })
    if (!safe) throw new Error('Unsafe capture')
    frames.set(id, await item.screenshot({ animations: 'disabled', timeout: 4500,
      style: '#demo-guide { visibility:hidden !important }' }))
  }
  for (const page of [p, f]) await visible(page.locator('.mode.live'))
  await cue(f, 'Family · Read both permissions. Allow translation and reply suggestions only if you agree.',
    f.locator('#family-translation'))
  await Promise.all([visible(button(f, 'Stop translation of questions and checks')),
    visible(button(f, 'Stop sharing for suggestions'))])
  await button(f, 'Ask by voice').click()
  await f.locator('.mic select').selectOption('kn-IN')
  await cue(f, 'Family · Consent, start recording, say “' + lines.question + '” and stop. Use your voice only.',
    f.locator('.mic input'))
  await visible(button(f, 'Transcribe'))
  await shot('record', f.locator('.mic'))
  await cue(f, 'Review your clip. Press Transcribe once if you agree to send it to Saaras.', button(f, 'Transcribe'))
  const question = f.locator('#question')
  await visible(question)
  await visible(f.getByText(questionCopy['en-IN'].edit, { exact: true }))
  await cue(f, 'Compare the Saaras transcript with your recording. Only if you said the scripted line, use it for the edit.',
    question, 'Use reviewed line · ' + lines.question)
  if (await question.inputValue() !== lines.question) await question.fill(lines.question)
  if (await question.inputValue() !== lines.question) throw new Error('Unexpected edit')
  await shot('transcript', f.locator('.ask-panel'))
  await cue(f, 'Review the final Kannada wording, then Send question.', question)
  const source = p.locator('.compose .source h2')
  await visible(source)
  if (await source.textContent() !== lines.question || await source.getAttribute('lang') !== 'kn-IN') {
    throw new Error('Different source')
  }
  await shot('question', p.locator('.compose .source'))
  await p.getByLabel('Reply language').selectOption('kn-IN')
  await p.locator('.reading .language-toggle').click()
  await button(p, 'മലയാളം').click()
  await cue(p, 'Appa · Press Translate once. Compare the Malayalam reading with the Kannada question.',
    button(p, 'Translate'))
  const reading = p.locator('.reading textarea')
  await visible(p.locator('.reading').getByText('Translation · Check the wording', { exact: true }))
  if (!/ഞായറാഴ്ച/u.test(await reading.inputValue())) throw new Error('Missing Sunday')
  await shot('reading', p.locator('.reading'))
  await cue(p, 'If the reading is correct, press Get suggestions once. Wait for the result.', button(p, 'Get suggestions'))
  const toggle = p.locator('.idea-toggle')
  await visible(toggle.locator('span[aria-hidden="false"]').filter({ hasText: /Show suggestions|Please clarify|Suggestions unavailable/ }))
  if (!await p.locator('.mode.live').isVisible()) throw new Error('Grant ended')
  const options = await button(p, 'Show suggestions').isVisible()
  if (options) await button(p, 'Show suggestions').click()
  await shot('options', p.locator('.idea-panel'))
  await cue(p, 'Check the result. The scripted Kannada draft below means “Yes, after lunch.” It stays private.',
    toggle, 'Use draft · ' + lines.reply)
  await p.locator('#draft').fill(lines.reply)
  await shot('draft', p.locator('.compose .write'))
  await cue(p, 'Appa · Check the draft. Press Hold my turn to keep working on Sunday.', button(p, 'Hold my turn'))
  await visible(f.locator('.holding'))
  await button(f, 'New question').click()
  await question.fill(lines.monday)
  await shot('interrupt', f.locator('.ask-panel'))
  await cue(f, 'Family · Check the English interruption, then Send question.', question)
  await visible(p.getByRole('heading', { name: lines.monday, exact: true }))
  const held = p.locator('article').filter({ has: p.locator('.held') })
  if (await held.locator('blockquote').textContent() !== lines.reply ||
      await held.locator('h3').textContent() !== lines.question) throw new Error('Draft changed')
  await shot('paused', held)
  await cue(p, 'Appa · Choose Continue reply on Sunday. Review the original, outgoing words and stock voice.',
    button(p, 'Continue reply'))
  await visible(button(p, 'Speak'))
  if (await source.textContent() !== lines.question || await p.locator('#outgoing blockquote').textContent() !== lines.reply ||
      !await p.locator('.selection').getByText('Chaitra').isVisible()) throw new Error('Approval changed')
  await shot('review', p.locator('.compose .review'))
  await cue(p, 'Only if these are your exact words and voice, press Speak once. This requests Bulbul.',
    button(p, 'Speak'))
  await visible(button(f, 'Play'))
  if (await f.locator('#to-play').textContent() !== lines.reply) throw new Error('Clip changed')
  await shot('play', f.locator('.ready-audio'))
  await cue(f, 'Family · Press Play to hear the approved stock voice. Let it finish, or Stop audio to cancel.',
    button(f, 'Play'))
  await visible(f.locator('.pair.reply'))
  await f.locator('.playback').waitFor({ state: 'hidden' })
  const pcm = playback()
  off()
  await visible(f.locator('.room-bar .mode:not(.live)'))
  await shot('received', f.locator('.pair.reply'))
  await button(f, 'Check my understanding').click()
  await question.fill(lines.check)
  await cue(f, 'Family · Press Review. Choose Send my understanding only if you want to check this meaning.', question)
  await visible(p.locator('.check-request'))
  if (await p.locator('.check-request .check-meaning p').textContent() !== lines.check) throw new Error('Check changed')
  await shot('check', p.locator('.check-request'))
  await cue(p, 'Appa · If that interpretation is wrong, choose Let me clarify.', button(p, 'Let me clarify'))
  await visible(p.locator('#draft'))
  await p.locator('#draft').fill(lines.fix)
  await cue(p, 'Review this scripted correction. Send text only if you approve.', button(p, 'Send text'))
  const correction = f.locator('.pair.clarification')
  await visible(correction)
  if (await correction.locator('blockquote').textContent() !== lines.fix ||
      !await f.locator('.check-record').getByText('Clarified', { exact: true }).isVisible()) throw new Error('Correction changed')
  await shot('clarified', correction)
  await cue(f, 'Family · Check Sunday, Monday and the clarification. Export only if the speech and screens were correct.',
    correction, 'Approve local export')
  return { frames, pcm, options }
}
