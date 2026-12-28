import { expect, test, vi } from 'vitest'
import { lines, metered } from '../scripts/demo/limits.ts'
import { timeline } from '../scripts/demo/render.ts'

const audio = () => {
  const body = new FormData()
  body.set('language_code', 'kn-IN')
  body.set('mode', 'codemix')
  body.set('model', 'saaras:v4')
  return body
}
const speech = { model: 'bulbul:v4-flash', text: lines.reply, language_code: 'kn-IN', speaker: 'chaitra_kn_conversation' }
const post = (body: object): RequestInit => ({
  method: 'POST', redirect: 'error', body: body instanceof FormData ? body : JSON.stringify(body),
})
const base = 'https://api.sarvam.ai/'

test('recording cannot repeat a request, send a different script or switch the stock voice', async () => {
  const transport = vi.fn(async () => Response.json({}))
  const send = metered(transport, () => {})
  const transcribe = () => send(base + 'speech-to-text', post(audio()))
  const translate = (input: string) => send(base + 'translate', post({
    model: 'sarvam-translate:v1', input, source_language_code: 'kn-IN', target_language_code: 'ml-IN',
  }))
  const speak = (change = {}) => send(base + 'text-to-speech', post({ ...speech, ...change }))
  await expect(speak()).rejects.toThrow('allowance')
  await transcribe()
  await expect(transcribe()).rejects.toThrow('allowance')
  await expect(translate(lines.monday)).rejects.toThrow('allowance')
  await translate(lines.question)
  await send(base + 'v2/systemone', post({ model: 'sarvam-prism', state: lines.question }))
  await expect(speak({ text: lines.fix })).rejects.toThrow('allowance')
  await expect(speak({ speaker: 'personal' })).rejects.toThrow('allowance')
  await expect(speak({ model: 'different' })).rejects.toThrow('allowance')
  // A neutral classification can skip 105B. The unused slot is never available after speech.
  await speak()
  await expect(speak()).rejects.toThrow('allowance')
  expect(transport).toHaveBeenCalledTimes(4)
})

test('failed transport reports a single sanitised measurement and cannot retry', async () => {
  const report = vi.fn()
  const send = metered(async () => { throw new Error('private detail') }, report)
  const attempt = () => send(base + 'speech-to-text', post(audio()))
  await expect(attempt()).rejects.toThrow()
  await expect(attempt()).rejects.toThrow('allowance')
  expect(report.mock.calls).toEqual([[{ product: 'Saaras', status: null, ms: expect.any(Number) }]])
})

test('captions cover both edits and leave time for the full played speech after a neutral result', () => {
  for (const social of [true, false]) {
    const plan = timeline(social, true, 2)
    expect(plan.at(-1)?.end).toBe(social ? 30 : 60)
    const longer = timeline(social, false, 8)
    expect(longer.find(s => s.id === 'play')!.duration).toBeGreaterThan(8.35)
    expect(longer.some(s => s.caption.includes('105B'))).toBe(false)
    for (const [i, frame] of longer.entries()) expect(frame.start).toBe(longer[i - 1]?.end ?? 0)
  }
})
