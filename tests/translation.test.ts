import { examples, phrasesFor } from '../src/local-examples.ts'
import { expect, test, vi } from 'vitest'
import { languages, type Language } from '../src/languages.ts'
import { advance, at, newRoom } from '../src/room.ts'
import { Gateway } from '../src/server/gateway.ts'
import { candidate, practiceTranslation } from '../src/translation.ts'
import { binding, checks, initialTurn, translationFor, turn, verified, type Turn } from '../src/turn.ts'
import { deferred } from './wav.ts'

const positive = { ...phrasesFor('positive'),
  'en-IN': 'Maya will come on Sunday at 5:30.',
  'kn-IN': 'ಮಾಯಾ ಭಾನುವಾರ 5:30ಕ್ಕೆ ಬರುತ್ತಾಳೆ.',
  'ml-IN': 'മായ ഞായറാഴ്ച 5:30ന് വരും.',
}
const negative = { ...phrasesFor('negative'),
  'en-IN': 'Maya will not come on Monday at 5:30.',
  'kn-IN': 'ಮಾಯಾ ಸೋಮವಾರ 5:30ಕ್ಕೆ ಬರುವುದಿಲ್ಲ.',
  'ml-IN': 'മായ തിങ്കളാഴ്ച 5:30ന് വരില്ല.',
}
const wrongDay = {
  ...Object.fromEntries(Object.entries(examples).map(([code, p]) => [code, p.positive.replace(p.sunday, p.monday)])) as Record<keyof typeof examples, string>,
  'en-IN': 'Maya will come on Monday at 5:30.',
  'kn-IN': 'ಮಾಯಾ ಸೋಮವಾರ 5:30ಕ್ಕೆ ಬರುತ್ತಾಳೆ.',
  'ml-IN': 'മായ തിങ്കളാഴ്ച 5:30ന് വരും.',
}
const yes = { ...phrasesFor('yes'), 'en-IN': 'Yes', 'kn-IN': 'ಹೌದು', 'ml-IN': 'അതെ' }
const come = { ...phrasesFor('come'), 'en-IN': 'Come on Sunday.', 'kn-IN': 'ಭಾನುವಾರ ಬಾ.', 'ml-IN': 'ഞായറാഴ്ച വാ.' }
const room = { ...newRoom('home'), questions: [{ id: 'sun', revision: 1, language: 'kn-IN', text: 'ಭಾನುವಾರ ಬರಲಾ?' } as const] }
const fresh = () => initialTurn(room, 'en-IN')
const signal = () => new AbortController().signal
function ready(send: typeof fetch) {
  const gateway = new Gateway(() => 'fixture', send)
  expect(gateway.enable('home', 'verified-5')).toBe(true)
  return gateway
}

function draft(input: string, source: Language, language: Language, start = fresh()) {
  const typed = turn(turn(start, { type: 'language', language: source }), { type: 'edit', text: input })
  return turn(typed, { type: 'spoken', language })
}
function finish(state: Turn, text: string | null, from = state) {
  return turn(state, { type: 'translated', purpose: 'spoken', key: binding(from)!, text, practice: false })
}
function checkAll(state: Turn) {
  return checks.reduce((s, item) => turn(s, { type: 'check', item, checked: true }), state)
}
const start = { type: 'translate', purpose: 'spoken' } as const

for (const { code: source } of languages) for (const { code: target } of languages) {
  if (source === target) {
    test(source + ' unchanged language bypasses the gateway and preserves exact input', async () => {
      const send = vi.fn<typeof fetch>()
      const gateway = ready(send)
      const input = ' ' + positive[source] + ' '
      expect(await gateway.translate('home', { source, target, input }, signal())).toBeNull()
      expect(send).not.toHaveBeenCalled()
      const state = draft(input, source, target)
      expect(translationFor(state, 'spoken')).toBeNull()
      expect(turn(state, start)).toBe(state)
      expect(turn(state, { type: 'approve' }).approval).toMatchObject({ language: target, text: input })
    })
    continue
  }
  const pair = source + ' → ' + target
  test.each([['positive', positive], ['negative', negative]] as const)(pair + ' · %s with name, day and time',
    async (_, fixture) => {
      const input = fixture[source]
      const translated = fixture[target]
      const send = vi.fn<typeof fetch>(async () => Response.json({ source_language_code: source, translated_text: translated }))
      const gateway = ready(send)
      const words = { source, target, input }
      expect(practiceTranslation(words)).toBe(translated)
      expect(await gateway.translate('home', words, signal())).toBe(translated)
      expect(send).toHaveBeenCalledTimes(1)
      const [url, init] = send.mock.calls[0]!
      expect(url).toBe('https://api.sarvam.ai/translate')
      expect(init).toMatchObject({ method: 'POST', redirect: 'error' })
      expect(JSON.parse(String(init?.body))).toEqual({
        model: 'sarvam-translate:v1', input, source_language_code: source, target_language_code: target,
        mode: 'formal', numerals_format: 'international',
      })
      const state = finish(turn(draft(input, source, target), start), translated)
      expect(state.preview?.text).toBe(translated)
      expect(state.drafts.get('sun')?.text).toBe(input)
      expect(turn(state, { type: 'approve' }).approval).toBeNull()
      expect(turn(checkAll(state), { type: 'approve' }).approval).toMatchObject({
        questionId: 'sun', revision: 1, language: target, text: translated,
      })
    })

  test(pair + ' · mismatches, lost negation, expansion and unsupported directions fail closed', async () => {
    const words = { source, target, input: positive[source] }
    expect(candidate(words, positive[target].replace('5:30', '5:03'))).toBeNull()
    expect(candidate(words, wrongDay[target])).toBeNull()
    expect(candidate({ ...words, input: negative[source] }, wrongDay[target])).toBeNull()
    expect(candidate({ ...words, input: yes[source] }, come[target])).toBeNull()
    expect(candidate({ ...words, input: yes[source] }, yes[target])).toBe(yes[target])
    const send = vi.fn<typeof fetch>(async () => new Response('unsupported', { status: 422 }))
    expect(await ready(send).translate('home', words, signal())).toBeNull()
    expect(send).toHaveBeenCalledTimes(1)
    const state = finish(turn(draft(words.input, source, target), start), null)
    expect(state.preview?.origin).toBe('unavailable')
    expect(state.drafts.get('sun')?.text).toBe(words.input)
    const manual = turn(state, { type: 'manual', purpose: 'spoken', text: positive[target] })
    expect(turn(checkAll(manual), { type: 'approve' }).approval?.text).toBe(positive[target])
    const original = turn(state, { type: 'spoken', language: null })
    expect(turn(original, { type: 'approve' }).approval?.text).toBe(words.input)
  })
}

test('timeout cancels the one request and drops a late response without retry or refund', async () => {
  const clock = new AbortController()
  const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(clock.signal)
  const pending = deferred<Response>()
  const send = vi.fn<typeof fetch>(() => pending.promise)
  const gateway = ready(send)
  try {
    const work = gateway.translate('home', { source: 'kn-IN', target: 'ml-IN', input: 'ಹೌದು' }, signal())
    expect(timeout).toHaveBeenCalledWith(6000)
    clock.abort()
    expect(await work).toBeNull()
    pending.resolve(Response.json({ source_language_code: 'kn-IN', translated_text: 'അതെ' }))
    expect(send).toHaveBeenCalledTimes(1)
    expect(send.mock.calls[0]![1]?.signal?.aborted).toBe(true)
    expect(gateway.status.reserved).toBe(1)
    expect(gateway.live('home')).toBe(false)
  } finally { timeout.mockRestore() }
})

test('untrusted response cannot change either declared language or inject hidden text', async () => {
  const request = { source: 'kn-IN', target: 'ml-IN', input: 'ಹೌದು' } as const
  for (const patch of [{ source_language_code: 'en-IN' }, { target_language_code: 'kn-IN' },
    { translated_text: 'Yes' }, { translated_text: 'അതെ\u202e' }, { translated_text: null }, { translated_text: ' ' }]) {
    const gateway = ready(async () => Response.json({ source_language_code: 'kn-IN', translated_text: 'അതെ', ...patch }))
    expect(await gateway.translate('home', request, signal())).toBeNull()
  }
})

test('an edit, source, target, voice, reading, profile or interruption invalidates both pending and approved output', () => {
  const pending = turn(draft('ಹೌದು', 'kn-IN', 'ml-IN'), start)
  const done = finish(pending, 'അതെ')
  const approved = turn(checkAll(done), { type: 'approve' })
  expect(approved.approval?.text).toBe('അതെ')
  for (const action of [
    { type: 'edit', text: 'ಇಲ್ಲ' }, { type: 'spoken', language: 'en-IN' }, { type: 'voice', voice: 'midhun_ml_companion' },
    { type: 'language', language: 'en-IN' }, { type: 'reading', language: 'ml-IN' }, { type: 'locale', language: 'kn-IN' },
    { type: 'room', room: advance(room, { ...at(room), type: 'inputStarted' }) },
    { type: 'profile', index: 0, save: { label: 'Daughter', words: {} } },
    { type: 'openMessage', id: 'm_' + 'a'.repeat(32) },
  ] as const) {
    const changed = turn(approved, action)
    expect(changed.approval).toBeNull()
    expect(changed.preview).toBeNull()
    expect(verified(changed)).toBe(false)
    const raced = turn(pending, action)
    expect(finish(raced, 'അതെ', pending)).toBe(raced)
  }
  const edit = { type: 'manual', purpose: 'spoken', text: 'ഇല്ല' } as const
  for (const s of [approved, pending]) {
    const changed = turn(s, edit)
    expect(finish(changed, 'അതെ', pending)).toBe(changed)
    expect(changed.preview?.text).toBe('ഇല്ല')
    expect(turn(changed, { type: 'approve' }).approval).toBeNull()
  }
})

test('approved words stay with their relationship, including parked messages, with no generated address', () => {
  const first = turn(fresh(), { type: 'profile', index: 0, save: {
    label: 'Daughter', words: { 'kn-IN': { address: 'ಮಗಳೇ', phrases: ['ಭಾನುವಾರ ಬಾ.'] } },
  } })
  const pending = turn(draft('ಭಾನುವಾರ ಬಾ.', 'kn-IN', 'ml-IN', first), start)
  expect(finish(pending, 'ഞായറാഴ്ച വാ, മോളേ.').preview?.origin).toBe('unavailable')
  const message = turn(pending, { type: 'openMessage', id: 'm_' + 'b'.repeat(32) })
  const typed = turn(message, { type: 'edit', text: 'ಮಗಳೇ' })
  const second = turn(typed, { type: 'profile', index: 1, save: { label: 'Friend', words: {} } })
  expect(second.drafts.get('sun')?.text).toBe('')
  expect(second.message).toBeNull()
  expect(second.profiles[second.profile!]?.words).toEqual({})
  expect(turn(second, { type: 'profile', index: 2, save: { label: 'Third', words: {} } }).profiles).toHaveLength(2)
  const restored = turn(second, { type: 'profile', index: 0 })
  expect(restored.drafts.get(restored.message!.id)?.text).toBe('ಮಗಳೇ')
  expect(restored.drafts.get('sun')?.text).toBe('ಭಾನುವಾರ ಬಾ.')
  expect(restored.preview).toBeNull()
  expect(turn(restored, { type: 'room', room: advance(room, { type: 'closed' }) }).profiles).toHaveLength(0)
})

test('names need a participant check even when the time and day look right', () => {
  const pending = turn(draft(positive['kn-IN'], 'kn-IN', 'en-IN'), start)
  const mistaken = finish(pending, 'Mira will come on Sunday at 5:30.')
  expect(verified(mistaken)).toBe(false)
  expect(turn(mistaken, { type: 'approve' }).approval).toBeNull()
  expect(mistaken.drafts.get('sun')?.text).toBe(positive['kn-IN'])
  const correction = turn(mistaken, { type: 'manual', purpose: 'spoken', text: positive['en-IN'] })
  expect(turn(checkAll(correction), { type: 'approve' }).approval?.text).toBe(positive['en-IN'])
})

test('international numerals can reflect a native time without accepting a changed minute', () => {
  for (const [source, input] of [['ml-IN', 'മായ ൫:൩൦ന് വരും.'], ['kn-IN', 'ಮಾಯಾ ೫:೩೦ಕ್ಕೆ ಬರುತ್ತಾಳೆ.']] as const) {
    const words = { source, target: 'en-IN', input } as const
    expect(candidate(words, 'Maya will come at 5:30.')).toBe('Maya will come at 5:30.')
    expect(candidate(words, 'Maya will come at 5:03.')).toBeNull()
  }
})

test('a permission change cannot overwrite a manually corrected preview or preserve its approval', () => {
  const state = draft('ಹೌದು', 'kn-IN', 'ml-IN')
  const checked = checkAll(turn(state, { type: 'manual', purpose: 'spoken', text: 'അതെ' }))
  const changed = turn(checked, { type: 'translationAccess' })
  expect(verified(changed)).toBe(false)
  expect(changed.preview?.text).toBe('അതെ')
})

test('a reply can vary in form without changing the answer, day, time or negation', () => {
  const tamil = (input: string, text: string) => candidate({ input, source: 'kn-IN', target: 'ta-IN' }, text)
  expect(tamil('ಹೌದು.', 'ஆமாம்!')).toBe('ஆமாம்!')
  expect(tamil('ಹೌದು', 'ஆமாம், நாளை வருகிறேன்.')).toBeNull()
  expect(tamil('ಹೌದು ಮಗಳೇ, ಭಾನುವಾರ ಮಧ್ಯಾಹ್ನ ಬಾ.', 'ஆம் மகளே, ஞாயிற்றுக்கிழமை மதியம் வா.')).toBeTruthy()
  expect(tamil('ಇಲ್ಲ, ಸೋಮವಾರ ಬರಬೇಡ.', 'ஆம், திங்கட்கிழமை வா.')).toBeNull()
  const english = (input: string, text: string) => candidate({ input, source: 'kn-IN', target: 'en-IN' }, text)
  expect(english('ಎಲ್ಲ ಚೆನ್ನಾಗಿದೆ.', 'Everything is fine.')).toBeTruthy()
  expect(english('ಇಲ್ಲಿ ಎಲ್ಲ ಸರಿಯಾಗಿದೆ.', 'Everything is fine here.')).toBeTruthy()
  expect(english('ಎಲ್ಲ ಚೆನ್ನಾಗಿದೆ.', 'Nothing is fine.')).toBeNull()
  expect(english('ಅವನು ಬರಲ್ಲ, ನಾನು ಬರುತ್ತೇನೆ.', 'He will come, I will come.')).toBeNull()
  expect(english('ಭಾನುವಾರ ಬಾ.', 'No.')).toBeNull()
  expect(english('ಮಂಗಳವಾರ ಬಾ.', 'Come on Wednesday.')).toBeNull()
  expect(english('ಭಾನುವಾರ ೫:೩೦ಕ್ಕೆ ಬಾ.', 'Come on Sunday at 6:30.')).toBeNull()
  expect(english('ಭಾನುವಾರ ಬಾ.', 'Do not come on Sunday.')).toBeNull()
  expect(english('ಇಲ್ಲ, ಭಾನುವಾರ ಬರಬೇಡ.', 'Yes, do not come on Sunday.')).toBeNull()
  expect(english('ಇಲ್ಲ, ಭಾನುವಾರ ಬರಬೇಡ.', 'No, come on Sunday.')).toBeNull()
  expect(english('ಇಲ್ಲ, ಭಾನುವಾರ ಬರಬೇಡ.', 'No, do not come on Sunday.')).toBeTruthy()
  expect(english('ಭಾನುವಾರ ಒಳ್ಳೆಯ ದಿನ.', 'Sunday is a good day.')).toBeTruthy()
  const malayalam = { input: 'നല്ല ദിവസം.', source: 'ml-IN', target: 'en-IN' } as const
  expect(candidate(malayalam, 'A good day.')).toBeTruthy()
  expect(candidate({ ...malayalam, input: 'നല്ല ദിവസമല്ല.' }, 'A good day.')).toBeNull()
})
