import { expect, test, vi } from 'vitest'
import { Gateway } from '../src/server/gateway.ts'
import { maxQuestionBytes, maxQuestionFrames, questionWave } from '../src/question-audio.ts'
import { deferred, ownerFixture } from './wav.ts'

const clip = (frames = 4000) => Buffer.from(questionWave(new Float32Array(frames).fill(.08)))
const signal = new AbortController().signal

test.each([
  ['kn-IN', 'codemix', 'ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?'],
  ['ml-IN', 'codemix', 'ചായ വേണോ?'],
  ['en-IN', 'transcribe', 'Which train should I take?'],
  ['kn-IN', 'codemix', 'ಭಾನುವಾರದ ಬದಲು Monday ಬರಲಾ?'],
  ['ml-IN', 'codemix', 'ഞായറാഴ്ചയ്ക്ക് പകരം Monday വരട്ടേ?'],
] as const)('Saaras multipart contract for %s · %s · %s', async (language, mode, transcript) => {
  const send = vi.fn<typeof fetch>(async () => Response.json({ transcript, language_code: language, request_id: null }))
  const gateway = new Gateway(() => 'fixture', send)
  expect(gateway.enable('room', 'verified-5')).toBe(true)
  const bytes = clip(maxQuestionFrames)
  expect(await gateway.recognize('room', bytes, language, signal)).toBe(transcript)
  expect(bytes.every(n => n === 0)).toBe(true)
  const [url, init] = send.mock.calls[0]!
  expect(url).toBe('https://api.sarvam.ai/speech-to-text')
  expect(init?.method).toBe('POST')
  expect(init?.redirect).toBe('error')
  expect(new Headers(init?.headers).get('api-subscription-key') === 'fixture').toBe(true)
  const form = init?.body as FormData
  expect([...form.keys()].sort()).toEqual(['file', 'language_code', 'mode', 'model'])
  expect(form.get('model')).toBe('saaras:v4')
  expect(form.get('language_code')).toBe(language)
  expect(form.get('mode')).toBe(mode)
  const wav = form.get('file') as File
  expect(wav.type).toBe('audio/wav')
  expect(wav.name).toBe('question.wav')
  expect(wav.size).toBe(maxQuestionBytes)
  expect(Buffer.from(await wav.arrayBuffer()).equals(clip(maxQuestionFrames))).toBe(true)
  expect(gateway.status).toEqual({ attempts: 1, reserved: 1, bytes: maxQuestionBytes })
})

test('reject empty, silent, short, long, non-PCM and misleading duration before spending', async () => {
  const send = vi.fn<typeof fetch>()
  const gateway = new Gateway(() => 'fixture', send)
  gateway.enable('room', 'verified-5')
  const oversized = Buffer.concat([clip(maxQuestionFrames), Buffer.alloc(2)])
  oversized.writeUInt32LE(oversized.length - 8, 4)
  oversized.writeUInt32LE(oversized.length - 44, 40)
  const forged = clip()
  forged.writeUInt32LE(1, 40)
  const stereo = clip()
  stereo.writeUInt16LE(2, 22)
  for (const bytes of [Buffer.alloc(0), clip(0), clip(100), Buffer.from(questionWave(new Float32Array(3000))),
    oversized, forged, stereo, ownerFixture(), Buffer.from('webm')]) {
    expect(await gateway.recognize('room', bytes, 'kn-IN', signal)).toBeNull()
    expect(bytes.every(byte => byte === 0)).toBe(true)
  }
  expect(await gateway.recognize('elsewhere', clip(), 'ml-IN', signal)).toBeNull()
  expect(await gateway.recognize('room', clip(), 'en-IN', AbortSignal.abort())).toBeNull()
  expect(send).not.toHaveBeenCalled()
  expect(gateway.status.attempts).toBe(0)
})

test('recognition shares the one in-flight limit and five reservations with speech', async () => {
  const delay = deferred<Response>()
  const send = vi.fn<typeof fetch>(async () => Response.json({ transcript: 'Tea?' }))
    .mockReturnValueOnce(delay.promise)
  const gateway = new Gateway(() => 'fixture', send)
  gateway.enable('room', 'verified-5')
  const abort = new AbortController()
  const pending = gateway.recognize('room', clip(), 'en-IN', abort.signal)
  expect(await gateway.speak({ roomId: 'room', questionId: 'q', revision: 1, generation: 1,
    draftVersion: 1, voice: 'dev_en_conversational', language: 'en-IN', text: 'Tea.' }, signal)).toBeNull()
  expect(send).toHaveBeenCalledTimes(1)
  abort.abort()
  delay.resolve(Response.json({ transcript: 'Too late' }))
  expect(await pending).toBeNull()
  for (let i = 0; i < 4; i++) expect(await gateway.recognize('room', clip(), 'en-IN', signal)).toBe('Tea?')
  expect(await gateway.recognize('room', clip(), 'en-IN', signal)).toBeNull()
  expect(send).toHaveBeenCalledTimes(5)
  expect(gateway.status.reserved).toBe(5)
})

test('empty, malformed, oversized or failed recognition closes Live without returning substitute text', async () => {
  for (const response of [Response.json({ transcript: ' ' }), Response.json({ transcript: 123 }),
    Response.json({ transcript: 'x'.repeat(1001) }), Response.json({ transcript: 'Tea?', extra: 'x'.repeat(33000) }),
    new Response('private error', { status: 429 })]) {
    const gateway = new Gateway(() => 'fixture', async () => response)
    gateway.enable('room', 'verified-5')
    const bytes = clip()
    expect(await gateway.recognize('room', bytes, 'ml-IN', signal)).toBeNull()
    expect(bytes.every(n => n === 0)).toBe(true)
    expect(gateway.live('room')).toBe(false)
    expect(gateway.status.attempts).toBe(1)
  }
})
