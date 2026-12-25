import { test, expect, vi } from 'vitest'
import { personalLine, personalText } from '../src/personal.ts'
import { Gateway } from '../src/server/gateway.ts'
import { prepareReference } from '../src/server/personal.ts'
import { wav, ownerFixture } from './wav.ts'

const base = {
  roomId: 'private', questionId: 'q', generation: 2, revision: 1, draftVersion: 1, voice: 'personal',
  language: 'kn-IN', text: 'ಭಾನುವಾರ ಬನ್ನಿ.',
} as const

test.each(['kn-IN','ml-IN','en-IN'] as const)('inline clone uses only the approved three form fields for %s', async language => {
  const clip = prepareReference(ownerFixture())
  const send = vi.fn<typeof fetch>(async (_, init) => {
    const form = init?.body
    if (!(form instanceof FormData)) throw Error('Expected multipart')
    expect(Array.from(form.keys()).sort()).toEqual(['language_code', 'ref_audio', 'text'])
    expect(form.get('language_code')).toBe(language)
    expect(form.get('text')).toBe(personalLine[language])
    const file = form.get('ref_audio') as File
    expect(file.name).toBe('reference.wav')
    expect(file.type).toBe('audio/wav')
    expect(Buffer.from(await file.arrayBuffer()).equals(clip)).toBe(true)
    return Response.json({ audio_b64: wav(), audio: wav(), request_id: 'ignored' })
  })
  const g = new Gateway(() => 'fixture', send)
  g.enable('private', 'verified-5')
  const result = await g.speak({ ...base, language, text: personalLine[language] }, new AbortController().signal, clip)
  expect(result?.byteLength).toBe(4)
  expect(send).toHaveBeenCalledTimes(1)
  const [url, init] = send.mock.calls[0]!
  expect(url).toBe('https://api.sarvam.ai/voices/clone')
  expect(init?.method).toBe('POST')
  expect(init?.redirect).toBe('error')
  expect(new Headers(init?.headers).get('api-subscription-key') === 'fixture').toBe(true)
  expect(g.status.reserved).toBe(1)
})

test('native script, supported code and correct speaker are required before billing', async () => {
  expect(personalText('kn-IN', 'Naale banni')).toBe(false)
  expect(personalText('ml-IN', 'Njan varaam')).toBe(false)
  expect(personalText('kn-IN', 'മതി')).toBe(false)
  expect(personalText('en-IN', 'ನಾಳೆ')).toBe(false)
  const send = vi.fn(async () => Response.json({audio_b64:wav()}))
  const g = new Gateway(() => 'fixture', send)
  g.enable('private','verified-5')
  const signal = new AbortController().signal
  const clip = prepareReference(ownerFixture())
  expect(await g.speak(base, signal)).toBeNull()
  for (const patch of [{text:'Banni'}, {roomId:'other'}, {voice:'unrecognized'}, {voice:'chaitra_kn_conversation'}]) {
    expect(await g.speak({...base, ...patch}, signal, clip)).toBeNull()
  }
  expect(send).not.toHaveBeenCalled()
  expect(g.status.attempts).toBe(0)
})

test('reference checks actual PCM duration, sample format, bounds and silence', () => {
  for (const seconds of [10, 12, 15]) expect(prepareReference(ownerFixture(seconds)).length).toBe(44+44100*seconds)
  const corrupted = ownerFixture()
  corrupted.writeUInt16LE(2,22)
  const forged = ownerFixture()
  forged.writeUInt32LE(10, 40)
  for (const file of [ownerFixture(9), ownerFixture(16), corrupted, forged, Buffer.alloc(1_500_001),
    Buffer.from(wav(220500),'base64'), Buffer.from('not a wave')]) {
    expect(() => prepareReference(file)).toThrow()
  }
})

test('invalid clone output, errors and ambiguous aliases never trigger stock substitution', async () => {
  for (const result of [Response.json({audios:[wav()]}),Response.json({audio_b64:'?!',audio:wav()}),
    Response.json({audio_b64:wav(),audio:wav(5)}),Response.json({audio_b64:wav(0)}),Response.json({audio_b64:wav(2205)}),
    ...[400,401,402,403,422,429,500,503].map(status => new Response('private error',{status}))]) {
    const send = vi.fn(async () => result)
    const g = new Gateway(() => 'fixture',send)
    g.enable('private','verified-5')
    expect(await g.speak(base,new AbortController().signal,prepareReference(ownerFixture()))).toBeNull()
    expect(send).toHaveBeenCalledTimes(1)
    expect(g.live('private')).toBe(false)
  }
})

test('private checks and outgoing replies share one burst limit and the stock budget', async () => {
  let now = 0
  const send = vi.fn<typeof fetch>(async url => String(url).endsWith('/clone')
    ? Response.json({ audio_b64: wav() }) : Response.json({ audios: [wav()] }))
  const g = new Gateway(() => 'fixture', send, () => now)
  g.enable('private', 'verified-5')
  const signal = new AbortController().signal
  const file = prepareReference(ownerFixture())
  for (let i = 0; i < 2; i++) expect(await g.speak(base, signal, file)).toBeTruthy()
  expect(await g.speak(base, signal, file)).toBeNull()
  expect(g.status.attempts).toBe(2)
  expect(await g.speak({ ...base, voice:'chaitra_kn_conversation' }, signal)).toBeTruthy()
  now += 2000
  for (let i = 0; i < 2; i++) expect(await g.speak(base, signal, file)).toBeTruthy()
  now += 2000
  expect(await g.speak(base, signal, file)).toBeNull()
  expect(g.status.reserved).toBe(5)
  expect(send).toHaveBeenCalledTimes(5)
})

test('reference metadata is removed, clipped samples and untrusted formats are discarded', () => {
  const raw = ownerFixture()
  const tagged = Buffer.concat([raw.subarray(0,12), Buffer.from('LIST\x04\0\0\0test'), raw.subarray(12)])
  tagged.writeUInt32LE(tagged.length - 8, 4)
  expect(prepareReference(tagged).equals(raw)).toBe(true)
  expect(tagged.subarray(raw.length).every(byte => byte === 0)).toBe(true)
  const clipped = ownerFixture()
  for (let i = 44; i < clipped.length; i += 2) clipped.writeInt16LE(32767, i)
  const renamed = ownerFixture()
  renamed.write('ID3')
  for (const file of [clipped, renamed]) {
    expect(() => prepareReference(file)).toThrow()
    expect(file.every(byte => byte === 0)).toBe(true)
  }
})
