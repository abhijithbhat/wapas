import { expect, test, vi } from 'vitest'
import { Gateway, liveLifetime } from '../src/server/gateway.ts'
import { deferred, success, wav } from './wav.ts'

const review = {
  roomId: 'room', questionId: 'Sunday', revision: 1, generation: 2, draftVersion: 4,
  language: 'kn-IN', voice: 'chaitra_kn_conversation', text: 'ಭಾನುವಾರ ಬನ್ನಿ.',
} as const
const ready = () => new AbortController().signal

function setup(send: typeof fetch, key: () => string | undefined = () => 'fixture') {
  let time = 0
  const gateway = new Gateway(key, send, () => time)
  const enable = () => gateway.enable(review.roomId, 'verified-5')
  return { gateway, enable, advance: (ms: number) => { time += ms } }
}

test.each([
  ['kn-IN', 'chaitra_kn_conversation', 'ಭಾನುವಾರ ಬನ್ನಿ.'],
  ['ml-IN', 'anagha_ml_companion', 'ഞായറാഴ്ച വരൂ.'],
  ['en-IN', 'sanchita_en_companion', '  Sunday works.  '],
  ['kn-IN', 'chetan_kn_conversation', 'ಹೌದು.'],
  ['ml-IN', 'midhun_ml_companion', 'ചായ മതി.'],
  ['en-IN', 'dev_en_conversational', 'The morning train.'],
] as const)('fixed Bulbul contract and all PCM chunks for %s with %s', async (language, voice, text) => {
  const send = vi.fn<typeof fetch>(async () => success())
  const { gateway, enable } = setup(send)
  expect(enable()).toBe(true)
  const result = await gateway.speak({ ...review, language, voice, text }, ready())
  expect(send).toHaveBeenCalledTimes(1)
  const [url, init] = send.mock.calls[0]!
  expect(url).toBe('https://api.sarvam.ai/text-to-speech')
  expect(init?.method).toBe('POST')
  expect(init?.redirect).toBe('error')
  expect(new Headers(init?.headers).get('api-subscription-key') === 'fixture').toBe(true)
  expect(JSON.parse(String(init?.body))).toEqual({
    speaker: voice, language_code: language, model: 'bulbul:v4-flash', text,
    output_audio_codec: 'wav', speech_sample_rate: 22050,
  })
  expect([...new Uint8Array(result!)]).toEqual([10, 0, 0, 0, 10, 0, 0, 0])
  expect(gateway.status).toEqual({ attempts: 1, reserved: 1, bytes: Buffer.byteLength(text) })
})

test('Practice, unknown budget, missing key and a new process fail closed', async () => {
  const send = vi.fn(async () => success())
  const read = vi.fn(() => 'fixture')
  const { gateway } = setup(send, read)
  expect(gateway.enable(review.roomId, 'unknown')).toBe(false)
  expect(read).not.toHaveBeenCalled()
  expect(await gateway.speak(review, ready())).toBeNull()
  expect(setup(send, () => '').enable()).toBe(false)
  expect(setup(send, () => undefined).enable()).toBe(false)
  expect(setup(send, () => { throw new Error() }).enable()).toBe(false)
  expect(setup(send).enable()).toBe(true)
  expect(await setup(send).gateway.speak(review, ready())).toBeNull()
  expect(send).not.toHaveBeenCalled()
})

test('wrong room, speaker mismatch, malformed Unicode, byte and character limits, cancellation and expiry cost nothing', async () => {
  const send = vi.fn(async () => success())
  const { gateway, enable, advance } = setup(send)
  enable()
  for (const patch of [
    { roomId: 'other' }, { language: 'ml-IN' as const }, { voice: 'shubh' },
    { text: ' ' }, { text: 'a'.repeat(81) }, { text: '🫖'.repeat(61) }, { text: '\ud800' },
  ]) expect(await gateway.speak({ ...review, ...patch }, ready())).toBeNull()
  expect(await gateway.speak(review, AbortSignal.abort())).toBeNull()
  advance(liveLifetime)
  expect(await gateway.speak(review, ready())).toBeNull()
  expect(send).not.toHaveBeenCalled()
  expect(gateway.status.reserved).toBe(0)
})

test.each([401, 402, 403, 429, 500, 503])('HTTP %i leaves no audio, no retry and no automatic refund', async status => {
  const send = vi.fn(async () => new Response('provider detail', { status }))
  const { gateway, enable } = setup(send)
  enable()
  expect(await gateway.speak(review, ready())).toBeNull()
  expect(gateway.live(review.roomId)).toBe(false)
  expect(await gateway.speak(review, ready())).toBeNull()
  expect(send).toHaveBeenCalledTimes(1)
  expect(gateway.status.reserved).toBe(1)
})

test('invalid or oversized response rejects the whole reply', async () => {
  const wrongRate = Buffer.from(wav(), 'base64')
  wrongRate.writeUInt32LE(8000, 24)
  for (const response of [
    new Response('{'), Response.json({ audio: wav() }), Response.json({ audios: [] }),
    Response.json({ audios: [wav(), '!!'] }), Response.json({ audios: ['QUJDRA=='] }),
    Response.json({ audios: [wav(0)] }), Response.json({ audios: [wrongRate.toString('base64')] }),
    new Response('x'.repeat(1_500_001)),
  ]) {
    const { gateway, enable } = setup(async () => response)
    enable()
    expect(await gateway.speak(review, ready())).toBeNull()
    expect(gateway.live(review.roomId)).toBe(false)
  }
})

test.each(['off', 'timeout', 'cancel', 'expired'] as const)('%s drops a delayed response and concurrent work', async action => {
  const { promise, resolve } = deferred<Response>()
  const send = vi.fn<typeof fetch>(() => promise)
  const { gateway, enable, advance } = setup(send)
  enable()
  const cancel = new AbortController()
  const timer = new AbortController()
  const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(timer.signal)
  try {
    const result = gateway.speak(review, cancel.signal)
    expect(await gateway.speak(review, ready())).toBeNull()
    expect(send).toHaveBeenCalledTimes(1)
    expect(timeout).toHaveBeenCalledWith(10_000)
    if (action === 'off') gateway.disable()
    if (action === 'cancel') cancel.abort()
    if (action === 'timeout') timer.abort()
    if (action === 'expired') advance(liveLifetime)
    else expect(send.mock.calls[0]![1]?.signal?.aborted).toBe(true)
    resolve(success())
    expect(await result).toBeNull()
    expect(gateway.status.reserved).toBe(1)
    expect(gateway.live(review.roomId)).toBe(action === 'cancel')
  } finally { timeout.mockRestore() }
})

test('reservations cannot be reset by switching off or changing rooms', async () => {
  const send = vi.fn(async () => success())
  const { gateway, enable } = setup(send)
  for (let n = 0; n < 5; n++) {
    expect(enable()).toBe(true)
    expect(await gateway.speak({ ...review, text: 'ಕ'.repeat(80) }, ready())).toBeTruthy()
    gateway.disable()
  }
  expect(gateway.status).toEqual({ attempts: 5, reserved: 5, bytes: 1200 })
  expect(enable()).toBe(false)
  expect(gateway.enable('other', 'verified-5')).toBe(false)
  expect(await gateway.speak(review, ready())).toBeNull()
  expect(send).toHaveBeenCalledTimes(5)
})
