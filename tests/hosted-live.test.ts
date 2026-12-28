import { expect, test, vi } from 'vitest'
import { hostedLive } from '../src/server/hosted-live.ts'
import { serverSettings } from '../src/server/hosting.ts'
import { questionWave } from '../src/question-audio.ts'
import { deferred } from './wav.ts'

const origin = 'https://fixture.onrender.com'
const env = {
  RENDER: 'true', NODE_ENV: 'production', RENDER_EXTERNAL_URL: origin,
  WAPAS_HOSTED_LIVE: origin, WAPAS_OWNER_TOKEN: 'b'.repeat(64), SARVAM_API_KEY: 'fixture',
}
const auth = 'Bearer ' + env.WAPAS_OWNER_TOKEN
const site = serverSettings(env, false)
const clip = () => Buffer.from(questionWave(new Float32Array(4000).fill(.1)))
const signal = new AbortController().signal
const transcript = () => Response.json({ transcript: 'कल', language_code: 'hi-IN' })

test('no inference from a key, preview, local or alternate HTTPS origin', () => {
  for (const changed of [
    { RENDER: '' }, { NODE_ENV: 'development' }, { IS_PULL_REQUEST: 'true' },
    { WAPAS_HOSTED_LIVE: '' }, { RENDER_EXTERNAL_URL: 'https://other.onrender.com' },
    { WAPAS_OWNER_TOKEN: '' }, { WAPAS_OWNER_TOKEN: 'a'.repeat(63) }, { SARVAM_API_KEY: '' },
    { SARVAM_API_KEY: env.WAPAS_OWNER_TOKEN }, { WAPAS_HOSTED_LIVE: origin + '/' },
  ]) expect(hostedLive(site, { ...env, ...changed }, vi.fn())).toBeUndefined()
  expect(hostedLive(serverSettings({}, false), env, vi.fn())).toBeUndefined()
})

test('failed owner checks have a shared rolling limit independent of room creation', () => {
  let time = 0
  const host = hostedLive(site, env, vi.fn(), () => time)!
  for (let i = 0; i < 6; i++) expect(host.authorize('Bearer ' + 'a'.repeat(64))).toBe(false)
  expect(host.authorize(auth)).toBe(false)
  time += 60_000
  expect(host.authorize(auth)).toBe(true)
})

test('one request at a time, six in ten seconds, ten reservations per room and three sessions per process', async () => {
  let time = 0
  const first = deferred<Response>()
  const send = vi.fn<typeof fetch>(async () => transcript()).mockImplementationOnce(() => first.promise)
  const host = hostedLive(site, env, send, () => time)!
  const { meter } = host.activate('one', 600_000)!
  const upload = () => meter.recognize('one', clip(), 'unknown', signal)
  const pending = upload()
  expect(await upload()).toBeNull()
  expect(await meter.recognize('elsewhere', clip(), 'hi-IN', signal)).toBeNull()
  expect(host.activate('another', 600_000)).toBeUndefined()
  first.resolve(transcript())
  expect(await pending).toEqual({ transcript: 'कल', language: 'hi-IN' })
  for (let i = 1; i < 6; i++) expect(await upload()).toBeTruthy()
  expect(await upload()).toBeNull()
  expect(send).toHaveBeenCalledTimes(6)
  time += 10_000
  for (let i = 0; i < 4; i++) expect(await upload()).toBeTruthy()
  expect(await upload()).toBeNull()
  expect(meter.status).toMatchObject({ attempts: 10, reserved: 10 })
  meter.disable()
  const next = host.activate('two', 600_000)!
  for (let i = 0; i < 3; i++) await next.meter.recognize('two', clip(), 'hi-IN', signal)
  expect(send).toHaveBeenCalledTimes(12)
  next.meter.disable()
  host.activate('three', 600_000)!.meter.disable()
  expect(host.activate('four', 600_000)).toBeUndefined()
  expect(host.authorize(auth)).toBe(false)
})

test('uncertain results stay charged, unsupported detections get no assumed language, errors shut off access', async () => {
  const send = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ transcript: 'Hello', language_code: 'xx' }))
    .mockResolvedValueOnce(new Response('provider failure', { status: 429 }))
  const { meter } = hostedLive(site, env, send)!.activate('test', Date.now() + 60_000)!
  expect(await meter.recognize('test', clip(), 'unknown', signal)).toBeNull()
  expect(meter.live('test')).toBe(true)
  expect(await meter.recognize('test', clip(), 'unknown', signal)).toBeNull()
  expect(meter.status).toMatchObject({ attempts: 2, reserved: 2 })
  expect(meter.live('test')).toBe(false)
  expect(await meter.recognize('test', clip(), 'unknown', signal)).toBeNull()
  expect(send).toHaveBeenCalledTimes(2)
})
