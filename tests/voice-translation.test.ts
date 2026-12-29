import { expect, test, vi } from 'vitest'
import { languages, languageInfo, type Language } from '../src/languages.ts'
import { questionWave } from '../src/question-audio.ts'
import { candidate, yes } from '../src/translation.ts'
import { Report } from '../src/server/diagnostics.ts'
import { serverSettings } from '../src/server/hosting.ts'
import { publicLive } from '../src/server/public-live.ts'
import { wav } from './wav.ts'

const origin = 'https://fixture.onrender.com'
const env = { NODE_ENV: 'production', RENDER: 'true', RENDER_EXTERNAL_URL: origin,
  WAPAS_HOSTED_LIVE: origin, WAPAS_PUBLIC_LIVE: 'true', SARVAM_API_KEY: 'fixture' }
const site = serverSettings(env, false)
const clip = () => Buffer.from(questionWave(new Float32Array(4000).fill(.12)))

// All provider outputs here are offline fixtures. Exercise the actual guest meter,
// WAV validation, per-note cache, translation checks and stock speaker selection.
const positive = {
  'kn-IN': 'ಎಲ್ಲ ಚೆನ್ನಾಗಿದೆ.', 'ml-IN': 'എല്ലാം സുഖമാണ്.', 'en-IN': 'Everything is fine.',
  'hi-IN': 'सब ठीक है।', 'ta-IN': 'எல்லாம் நன்றாக இருக்கிறது.', 'te-IN': 'అంతా బాగుంది.',
  'mr-IN': 'सगळं ठीक आहे.', 'bn-IN': 'সব ভালো আছে।', 'gu-IN': 'બધું સારું છે.',
  'pa-IN': 'ਸਭ ਠੀਕ ਹੈ।', 'od-IN': 'ସବୁ ଠିକ୍ ଅଛି।',
}
const affirmative = { ...yes, 'hi-IN': 'हां', 'ml-IN': 'ഉവ്വ്', 'ta-IN': 'ஆமாம்', 'en-IN': 'Yeah', 'mr-IN': 'होय' }
const negative = {
  'kn-IN': 'ಇಲ್ಲ', 'ml-IN': 'ഇല്ല', 'en-IN': 'No', 'hi-IN': 'नहीं', 'ta-IN': 'இல்லை', 'te-IN': 'లేదు',
  'mr-IN': 'नाही', 'bn-IN': 'না', 'gu-IN': 'ના', 'pa-IN': 'ਨਹੀਂ', 'od-IN': 'ନାହିଁ',
}

for (const { code: source } of languages) for (const { code: target } of languages) {
  test('both listeners · ' + source + ' → ' + target, async () => {
    for (const sender of ['participant', 'family'] as const) {
      const receiver = sender === 'participant' ? 'family' : 'participant'
      const hint = sender === 'participant' ? source : 'unknown'
      const voice = languageInfo(target).voices[0].speaker
      const send = vi.fn<typeof fetch>(async (url, init) => {
        if (init?.body instanceof FormData) return Response.json({ language_code: source, transcript: positive[source] })
        if (String(url).endsWith('/translate')) return Response.json({ source_language_code: source,
          target_language_code: target, translated_text: positive[target] })
        return Response.json({ audios: [wav()] })
      })
      const guest = publicLive(site, env, send, () => 1)!('room', 10000)
      guest.accept(sender)
      expect(guest.accept(receiver)).toBe(true)
      const { store, meter } = guest
      const note = store.add(clip(), sender, hint, true)!
      const process = (language?: Language, speaker?: string) => store.run(new AbortController(), signal =>
        store.process(meter, 'room', receiver, note.id, language, speaker, signal))
      expect(await process()).toEqual({ transcript: positive[source], language: source })
      expect(await process(source)).toMatchObject({ text: positive[source] })
      expect(await process(target)).toMatchObject({ language: source, target, text: positive[target] })
      const audio = await process(target, voice)
      expect(Buffer.isBuffer(audio)).toBe(true)
      expect(await process(target, voice)).toBe(audio)
      expect(store.get(note.id)?.wav).toEqual(clip())
      const calls = send.mock.calls
      expect(calls.length).toBe(source === target ? 2 : 3)
      expect((calls[0]![1]!.body as FormData).get('language_code')).toBe(hint)
      if (source !== target) expect(JSON.parse(String(calls[1]![1]!.body))).toMatchObject({
        input: positive[source], source_language_code: source, target_language_code: target,
      })
      expect(JSON.parse(String(calls.at(-1)![1]!.body))).toMatchObject({
        language_code: target, speaker: voice, text: positive[target],
      })
      guest.pause()
      expect(store.get(note.id)?.original).toBeUndefined()
    }
    if (source === target) return
    const check = (input: string, text: string) => candidate({ input, source, target }, text)
    expect(check(affirmative[source], affirmative[target])).toBe(affirmative[target])
    expect(check(negative[source], negative[target])).toBe(negative[target])
    expect(check(affirmative[source], negative[target])).toBeNull()
    expect(check(negative[source], affirmative[target])).toBeNull()
    expect(check(affirmative[source], positive[target])).toBeNull()
  })
}

test('a bad translation is blocked before synthesis, then a deliberate retry reuses only the original transcript', async () => {
  const send = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ language_code: 'kn-IN', transcript: 'ಭಾನುವಾರ ಬಾ.' }))
    .mockResolvedValueOnce(Response.json({ source_language_code: 'kn-IN', translated_text: 'Come on Monday.' }))
    .mockResolvedValueOnce(Response.json({ source_language_code: 'kn-IN', translated_text: 'Come on Sunday.' }))
    .mockResolvedValueOnce(Response.json({ audios: [wav()] }))
  const guest = publicLive(site, env, send, () => 1)!('room', 10000)
  guest.accept('participant')
  guest.accept('family')
  const { store, meter } = guest
  const note = store.add(clip(), 'participant', 'unknown', true)!
  const listen = (report: Report) => store.run(new AbortController(), signal => store.process(meter, 'room',
    'family', note.id, 'en-IN', 'sanchita_en_companion', signal, report))
  const failed = new Report()
  expect(await listen(failed)).toBeNull()
  expect(failed.issue).toBe('unsafe')
  expect(send).toHaveBeenCalledTimes(2)
  expect(store.get(note.id)?.readings.size).toBe(0)
  expect(store.get(note.id)?.wav).toEqual(clip())
  expect(Buffer.isBuffer(await listen(new Report()))).toBe(true)
  expect(send).toHaveBeenCalledTimes(4)
  expect(JSON.parse(String(send.mock.calls[3]![1]!.body)).text).toBe('Come on Sunday.')
})
