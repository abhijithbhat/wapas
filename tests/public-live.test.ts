import { test, expect, vi } from 'vitest'
import { wav } from './wav.ts'
import { publicLive } from '../src/server/public-live.ts'
import { serverSettings } from '../src/server/hosting.ts'
import { Report } from '../src/server/diagnostics.ts'
import { VoiceStore } from '../src/server/voice-store.ts'
import { questionWave, maxQuestionBytes } from '../src/question-audio.ts'

const origin = 'https://fixture.onrender.com'
const config = { NODE_ENV: 'production', RENDER: 'true', RENDER_EXTERNAL_URL: origin,
  WAPAS_HOSTED_LIVE: origin, WAPAS_PUBLIC_LIVE: 'true', SARVAM_API_KEY: 'fixture' }
const site = serverSettings(config, false)
const clip = () => Buffer.from(questionWave(new Float32Array(4000).fill(.12)))

test('guest access requires explicit public opt-in, matching Render configuration and credentials', () => {
  for (const value of ['false', '', '1', 'TRUE']) {
    expect(publicLive(site, { ...config, WAPAS_PUBLIC_LIVE: value }, vi.fn())).toBeUndefined()
  }
  for (const change of [{ NODE_ENV: 'test' }, { RENDER: '' }, { IS_PULL_REQUEST: 'true' },
    { WAPAS_HOSTED_LIVE: '' }, { RENDER_EXTERNAL_URL: 'https://other.onrender.com' },
    { SARVAM_API_KEY: '' }, { WAPAS_PUBLIC_ROOMS: 'zero' }]) {
    const guest = publicLive(site, { ...config, ...change }, vi.fn())!('room', Date.now() + 30_000)
    expect(guest.accept('participant')).toBe(false)
    expect(guest.accept('family')).toBe(false)
    expect(guest.meter.live('room')).toBe(false)
  }
})

test('multiple public rooms share a non-refundable allowance across suspensions and more than three activations', async () => {
  const send = vi.fn<typeof fetch>(async () => Response.json({ transcript: 'Tea?' }))
  let time = 0
  const create = publicLive(site, { ...config, WAPAS_PUBLIC_ROOMS: '2', WAPAS_PUBLIC_CREDITS: '4' }, send, () => time)!
  const [a,b,c] = [create('a', 100_000), create('b', 100_000), create('c', 100_000)] as const
  for (const room of [a,b,c]) expect(room.accept('family')).toBe(false)
  expect(a.accept('participant')).toBe(true)
  expect(b.accept('participant')).toBe(true)
  expect(c.accept('participant')).toBe(false)
  expect(c.view('participant').status).toBe('full')
  const signal = new AbortController().signal
  const recognize = () => a.meter.recognize('a', clip(), 'en-IN', signal)
  expect(await recognize()).toBe('Tea?')
  const old = a.view('family')
  a.pause()
  expect(a.view('family').grant).not.toBe(old.grant)
  expect(await recognize()).toBeNull()
  expect(c.accept('participant')).toBe(true)
  c.pause()
  for (let i = 0; i < 4; i++) {
    a.accept('participant')
    expect(a.accept('family')).toBe(true)
    a.pause()
  }
  expect(a.meter.status.attempts).toBe(1)
  for (let i = 0; i < 6; i++) await b.meter.recognize('b', clip(), 'en-IN', signal)
  expect(send).toHaveBeenCalledTimes(4)
  expect(b.view('family').status).toBe('limit')
  time += 30_000
  expect(a.accept('participant')).toBe(false)
  expect(a.accept('family')).toBe(false)
  expect(a.view('participant').status).toBe('limit')
  for (let i = 0; i < 16; i++) expect(b.allow.family()).toBe(true)
  expect(b.allow.family()).toBe(false)
  expect(b.allow.participant()).toBe(true)
  time += 30_000
  expect(b.allow.family()).toBe(true)
})

test('room audio is bounded by bytes and count, wiped on close, and independent of private processing', () => {
  const store = new VoiceStore()
  const raw = Buffer.alloc(maxQuestionBytes, 10)
  for (let i = 0; i < 13; i++) expect(store.add(Buffer.from(raw), 'family', 'unknown', false)).toBeTruthy()
  expect(store.add(raw, 'family', 'unknown', false)).toBeNull()
  store.close()
  for (let i = 0; i < 23; i++) expect(store.add(clip(), 'participant', 'kn-IN', false)).toBeTruthy()
  const original = clip()
  const last = store.add(original, 'participant', 'kn-IN', false)!
  expect(store.add(clip(), 'participant', 'kn-IN', false)).toBeNull()
  store.clearPrivate()
  expect(store.get(last.id)?.wav.length).toBe(original.length)
  store.close()
  expect(store.get(last.id)).toBeUndefined()
  expect(original.every(b => b === 0)).toBe(true)
})

test('private listening reuses only consented results, never sends a recording on playback and closes on expiry', async () => {
  let time = 1
  const words = 'Tea after lunch. '.repeat(8)
  const send = vi.fn<typeof fetch>(async (url) => String(url).endsWith('/speech-to-text')
    ? Response.json({ transcript: words, language_code: 'en-IN' })
    : Response.json({ audios: [wav(2000)] }))
  const guest = publicLive(site, config, send, () => time)!('room', 10_000)
  guest.accept('family')
  expect(guest.accept('participant')).toBe(true)
  const { store, meter } = guest
  const note = store.add(clip(), 'family', 'unknown', true)!
  const no = store.add(clip(), 'family', 'unknown', false)!
  const listen = (id = note.id) => store.run(new AbortController(), signal => store.process(meter, 'room',
    'participant', id, 'en-IN', 'sanchita_en_companion', signal))
  expect(await listen(no.id)).toBeNull()
  expect(send).not.toHaveBeenCalled()
  const first = await listen()
  expect(Buffer.isBuffer(first)).toBe(true)
  expect(await listen()).toBe(first)
  expect(send).toHaveBeenCalledTimes(2)
  guest.pause()
  expect(store.get(note.id)?.original).toBeUndefined()
  expect(store.get(note.id)?.listening).toBeUndefined()
  expect(Buffer.isBuffer(first) && first.every(b => b === 0)).toBe(true)
  expect(store.get(note.id)?.wav.byteLength).toBe(clip().byteLength)
  guest.accept('participant')
  expect(guest.accept('family')).toBe(true)
  expect(Buffer.isBuffer(await listen())).toBe(true)
  expect(send).toHaveBeenCalledTimes(4)
  time = 10_000
  expect(meter.live('room')).toBe(false)
  guest.pause()
  guest.accept('participant')
  expect(guest.accept('family')).toBe(false)
  expect(await listen()).toBeNull()
  expect(send).toHaveBeenCalledTimes(4)
})

test.each([6.8, 11.4, 14.9])('received %s s WAV survives a failed provider response and an explicit language retry', async seconds => {
  const original = Buffer.from(questionWave(new Float32Array(16_000 * seconds).fill(.08)))
  const sent = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(new Response('private', { status: 503 }))
    .mockResolvedValueOnce(Response.json({ transcript: 'ನಾನು ಕಾಯುತ್ತೇನೆ.', language_code: 'kn-IN' }))
    .mockResolvedValueOnce(Response.json({ source_language_code: 'kn-IN', translated_text: 'I will wait.' }))
    .mockResolvedValueOnce(Response.json({ audios: [wav(2000)] }))
  const guest = publicLive(site, config, sent, () => 1)!('room', 10_000)
  const { meter, store } = guest
  guest.accept('family')
  guest.accept('participant')
  const note = store.add(Buffer.from(original), 'participant', 'unknown', true)!
  const failure = new Report()
  const read = (source: 'unknown' | 'kn-IN', report: Report, listen = false) =>
    store.run(new AbortController(), signal => store.process(meter, 'room', 'family', note.id,
      listen ? 'en-IN' : undefined, listen ? 'sanchita_en_companion' : undefined, signal, report, source))
  expect(await read('unknown', failure)).toBeNull()
  expect(failure.issue).toBe('http')
  expect(store.get(note.id)?.wav.equals(original)).toBe(true)
  expect(sent).toHaveBeenCalledTimes(1)
  expect(await read('kn-IN', new Report())).toEqual({ transcript: 'ನಾನು ಕಾಯುತ್ತೇನೆ.', language: 'kn-IN' })
  for (const [, init] of sent.mock.calls) {
    const form = init!.body as FormData
    const bytes = Buffer.from(await (form.get('file') as Blob).arrayBuffer())
    expect(bytes.equals(original)).toBe(true)
  }
  const speech = await read('kn-IN', new Report(), true)
  expect(Buffer.isBuffer(speech)).toBe(true)
  expect(await read('kn-IN', new Report(), true)).toBe(speech)
  expect(store.get(note.id)?.wav.equals(original)).toBe(true)
  expect(sent).toHaveBeenCalledTimes(4)
  guest.pause()
  expect(store.get(note.id)?.original).toBeUndefined()
  expect(store.get(note.id)?.wav.equals(original)).toBe(true)
  expect(Buffer.isBuffer(speech) && speech.every(n => n === 0)).toBe(true)
})
