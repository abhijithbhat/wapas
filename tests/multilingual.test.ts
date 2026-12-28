import { expect, test, vi } from 'vitest'
import { languages, htmlLang } from '../src/languages.ts'
import { practiceOptions, copy } from '../src/client/copy.ts'
import { questionCopy } from '../src/client/question-copy.ts'
import { storyCopy } from '../src/client/story-copy.ts'
import { firstUse } from '../src/client/first-use-copy.ts'
import { understandingCopy } from '../src/client/understanding-copy.ts'
import { translationCopy } from '../src/client/translation-copy.ts'
import { recordingCopy } from '../src/client/recording-copy.ts'
import { examples, hasLocalExamples } from '../src/local-examples.ts'
import { detectReplyLanguage } from '../src/detect.ts'
import { personalText } from '../src/personal.ts'
import { Gateway } from '../src/server/gateway.ts'
import { questionWave } from '../src/question-audio.ts'
import { practicePhrases, candidate, practiceTranslation, visitQuestion, yes } from '../src/translation.ts'
import { success } from './wav.ts'
import { chat, prism } from './ideas.ts'

for (const { code, script, voices } of languages) {
  test('native interface, conservative suggestions and personal voice scope · ' + code, () => {
    const t = copy[code]
    const check = understandingCopy[code]
    const scriptLines = [t.send, t.draft, t.hold, t.initiate, t.correctMe, t.stopAudio,
      t.decline, firstUse[code].try, storyCopy[code].finish, check.ask, check.clarify,
      check.right, check.misheard, check.fix, translationCopy[code].unavailable,
      recordingCopy[code].failed, questionCopy[code].type, ...t.visit]
    for (const line of scriptLines) expect(line).toMatch(script)
    expect(htmlLang(code)).toMatch(/^[a-z]{2}-IN$/)
    expect(detectReplyLanguage(yes[code])).toBe(code)
    for (const other of languages) {
      expect(practiceOptions(visitQuestion[code], other.code)).toEqual(copy[other.code].visit)
    }
    if (hasLocalExamples(code)) {
      const p = examples[code]
      expect(personalText(code, p.yes)).toBe(false)
      expect(practiceOptions(p.alternatives, code)).toEqual([p.tea + '.', p.coffee + '.', p.other])
      expect(practiceOptions(p.negative + ' ' + p.visitQuestion, code)).toEqual([])
    }
  })

  test('mock classification, target wording and neutral fallback · ' + code, async () => {
    const input = hasLocalExamples(code) ? examples[code].alternatives : 'Tea or coffee?'
    const options = practiceOptions(input, code).slice(0, 2)
    expect(options).toHaveLength(2)
    const send = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(prism()))
      .mockResolvedValueOnce(Response.json(chat(options)))
    const gateway = new Gateway(() => 'fixture', send)
    gateway.enable('home', 'verified-5')
    const signal = new AbortController().signal
    expect(await gateway.suggest('home', input, code, signal)).toEqual({ status: 'ready', options })
    expect(await gateway.suggest('home', input + ' Pay now?', code, signal)).toEqual({ status: 'neutral' })
    expect(send).toHaveBeenCalledTimes(2)
  })

  test('Saaras language and mode, both stock voices, failed speech · ' + code, async () => {
    const transcript = visitQuestion[code]
    const send = vi.fn<typeof fetch>(async () => success())
      .mockResolvedValueOnce(Response.json({ transcript, language_code: code }))
    const gateway = new Gateway(() => 'fixture', send)
    gateway.enable('home', 'verified-5')
    const signal = new AbortController().signal
    const audio = Buffer.from(questionWave(new Float32Array(4000).fill(.08)))
    expect(await gateway.recognize('home', audio, code, signal)).toBe(transcript)
    const body = send.mock.calls[0]![1]!.body as FormData
    expect(body.get('model')).toBe('saaras:v4')
    expect(body.get('mode')).toBe(code === 'en-IN' ? 'transcribe' : 'codemix')
    expect(body.get('language_code')).toBe(code)
    expect(audio.every(n => n === 0)).toBe(true)
    const review = { roomId: 'home', questionId: 'sun', generation: 2, revision: 1, draftVersion: 3,
      text: yes[code], language: code, voice: voices[0].speaker }
    for (const { speaker } of voices) {
      expect(await gateway.speak({ ...review, voice: speaker }, signal)).toBeTruthy()
      expect(JSON.parse(String(send.mock.lastCall![1]?.body))).toMatchObject({
        speaker, language_code: code, model: 'bulbul:v4-flash', text: yes[code],
      })
    }
    send.mockResolvedValueOnce(new Response(null, { status: 422 }))
    expect(await gateway.speak(review, signal)).toBeNull()
    expect(send).toHaveBeenCalledTimes(4)
  })

  test('direct Practice reading, checks and unsupported wording · ' + code, () => {
    for (const { code: target } of languages) {
      if (target === code) continue
      const request = { source: code, target, input: 'An unlisted question?' }
      expect(practiceTranslation(request)).toBeNull()
      for (const line of practicePhrases) {
        const words = { ...request, input: line[code] }
        expect(practiceTranslation(words)).toBe(line[target])
        expect(candidate(words, line[target]), code + ' → ' + target + ' ' + words.input).toBe(line[target])
      }
      for (const field of ['misheard', 'fix'] as const) {
        const words = { ...request, input: understandingCopy[code][field] }
        const result = practiceTranslation(words)
        expect(result, target + ' ' + field).toBeTruthy()
        expect(candidate(words, result!), target + ' ' + field).toBe(result)
      }
    }
  })
}

test('Odia uses a distinct HTML tag and Marathi and Hindi share a script', () => {
  expect(htmlLang('od-IN')).toBe('or-IN')
  expect(detectReplyLanguage('रविवार')).toBeNull()
  expect(detectReplyLanguage('मी रविवारी येऊ का?')).toBe('mr-IN')
  expect(detectReplyLanguage('क्या मैं रविवार को आऊँ?')).toBe('hi-IN')
  expect(detectReplyLanguage('ನಾನು Monday ಬರಲಾ?')).toBe('kn-IN')
})

test.each(['५:३०', '৫:৩০', '૫:૩૦', '੫:੩੦', '୫:୩୦', '௫:௩௦', '౫:౩౦', '೫:೩೦', '൫:൩൦'])(
  'native numerals preserve the time without rewriting the source · %s', time => {
    const words = { input: 'रविवार ' + time, source: 'hi-IN', target: 'en-IN' } as const
    expect(candidate(words, 'Sunday 5:30')).toBe('Sunday 5:30')
    expect(candidate(words, 'Sunday 5:03')).toBeNull()
    expect(words.input).toContain(time)
  })

