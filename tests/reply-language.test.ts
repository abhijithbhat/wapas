import { expect, test } from 'vitest'
import { detectReplyLanguage } from '../src/detect.ts'
import { advance, at, newRoom } from '../src/room.ts'
import { initialTurn, turn } from '../src/turn.ts'
import { requestBody } from '../src/server/bulbul.ts'

const empty = newRoom('home')
const started = advance(empty, { ...at(empty), type: 'inputStarted' })
const room = advance(started, { ...at(started), type: 'confirmed', id: 'q', text: 'Tea?', language: 'en-IN' })

test.each([
  ['ಹೌದು.', 'kn-IN'], ['ಬಾ!', 'kn-IN'], ['  ಭಾನುವಾರ ಬನ್ನಿ.  ', 'kn-IN'],
  ['ചായ മതി.', 'ml-IN'], ['വാ.', 'ml-IN'], ['നാളെ വരാം', 'ml-IN'],
  ['The morning train.', 'en-IN'], ['YES!', 'en-IN'], ['No.', 'en-IN'],
  ['Naanu barthini', 'kn-IN'], ['Naale banni', 'kn-IN'], ['Njan varaam', 'ml-IN'],
  ['Chaya mathi.', 'ml-IN'], ['ನಾಳೆ morning ಬನ್ನಿ', 'kn-IN'],
  ['Sunday ഞാൻ വരാം', 'ml-IN'], ['Please come ನಾಳೆ', 'en-IN'], ['I’ll be there', 'en-IN'],
] as const)('identifies the outgoing reply %s', (text, expected) => {
  expect(detectReplyLanguage(text)).toBe(expected)
})

test.each(['', '🙂', '12:30', 'OK', 'aa', 'I', 'naale', 'Amma', 'Alex', 'ചായ ಬೇಕು', 'ಬನ್ನಿവാ', 'Tea മതി', 'yes banni', 'कुछ'])(
  'uncertain input %s uses the participant preference, independently of the question', text => {
    expect(detectReplyLanguage(text)).toBeNull()
    for (const locale of ['ml-IN', 'kn-IN', 'en-IN'] as const) {
      const draft = turn(initialTurn(room, locale), { type: 'edit', text }).drafts.get('q')
      expect(draft).toMatchObject({ text, language: locale, languageSource: 'preferred' })
    }
  })

test('a new preference applies to an empty Auto editor and leaves a started reply intact', () => {
  const empty = turn(initialTurn(room, 'en-IN'), { type: 'locale', language: 'ml-IN' })
  expect(empty.drafts.get('q')).toMatchObject({ language: 'ml-IN', voice: 'anagha_ml_companion' })
  const typed = turn(empty, { type: 'edit', text: 'OK' })
  const changed = turn(typed, { type: 'locale', language: 'kn-IN' })
  expect(changed.drafts.get('q')).toEqual(typed.drafts.get('q'))
  const edited = turn(changed, { type: 'edit', text: 'OK?' })
  expect(edited.drafts.get('q')).toMatchObject({ language: 'kn-IN', voice: 'chaitra_kn_conversation' })
})

test('changing the final words updates the binding, preserves exact Unicode and revokes approval', () => {
  const start = initialTurn(room, 'en-IN')
  const typed = turn(start, { type: 'edit', text: '  ചായ മതി.  ' })
  const before = turn(typed, { type: 'approve' })
  expect(before.approval).toMatchObject({ text: '  ചായ മതി.  ', language: 'ml-IN', voice: 'anagha_ml_companion' })
  const changed = turn(before, { type: 'edit', text: 'ಬನ್ನಿ.' })
  expect(changed.approval).toBeNull()
  const after = turn(changed, { type: 'approve' })
  expect(after.approval).toMatchObject({ language: 'kn-IN', voice: 'chaitra_kn_conversation' })
  expect(turn(after, { type: 'sent', review: before.approval! })).toBe(after)
  const option = turn(after, { type: 'select', questionId: 'q', text: 'Please repeat', interim: true })
  expect(option.approval).toBeNull()
  expect(option.drafts.get('q')).toMatchObject({ language: 'en-IN', interim: true })
})

test('a per-draft manual override lasts through edits and returning to Auto immediately checks the words', () => {
  const selected = turn(initialTurn(room, 'en-IN'), { type: 'language', language: 'kn-IN' })
  const typed = turn(selected, { type: 'edit', text: 'ചായ മതി.' })
  const approved = turn(typed, { type: 'approve' })
  expect(approved.approval).toMatchObject({ language: 'kn-IN', voice: 'chaitra_kn_conversation' })
  const auto = turn(approved, { type: 'language', language: 'auto' })
  expect(auto.approval).toBeNull()
  expect(auto.drafts.get('q')).toMatchObject({
    languageSource: 'detected', language: 'ml-IN', voice: 'anagha_ml_companion', text: 'ചായ മതി.',
  })
  expect(turn(auto, { type: 'edit', text: 'OK' }).drafts.get('q')?.language).toBe('en-IN')
})

test('each language remembers its own verified speaker and approvals use the actual choice', () => {
  const start = turn(initialTurn(room, 'en-IN'), { type: 'edit', text: 'ಬನ್ನಿ' })
  const old = turn(start, { type: 'approve' })
  const changed = turn(old, { type: 'voice', voice: 'chetan_kn_conversation' })
  expect(changed.approval).toBeNull()
  const other = turn(changed, { type: 'edit', text: 'വാ' })
  expect(other.drafts.get('q')?.voice).toBe('anagha_ml_companion')
  const back = turn(other, { type: 'edit', text: 'ಹೌದು' })
  const review = turn(back, { type: 'approve' }).approval!
  expect(JSON.parse(requestBody(review)!)).toMatchObject({ speaker: 'chetan_kn_conversation', language_code: 'kn-IN' })
  expect(requestBody({ ...review, language: 'ml-IN' })).toBeNull()
})

test('an unrecognized or personal voice stays selected and cannot reach the stock adapter', () => {
  const chosen = turn(initialTurn(room, 'en-IN'), { type: 'voice', voice: 'personal' })
  const typed = turn(chosen, { type: 'edit', text: 'ಹೌದು.' })
  expect(typed.drafts.get('q')).toMatchObject({ language: 'kn-IN', voice: 'personal' })
  const manual = turn(typed, { type: 'language', language: 'ml-IN' })
  const review = turn(manual, { type: 'approve' }).approval!
  expect(review.voice).toBe('personal')
  expect(requestBody(review)).toBeNull()
  const cleared = turn(manual, { type: 'discard', questionId: 'q' })
  expect(cleared.drafts.get('q')?.voice).toBe('personal')
  const input = advance(room, { ...at(room), type: 'inputStarted' })
  const another = advance(input, { ...at(input), type: 'confirmed', id: 'other', text: 'Next?', language: 'en-IN' })
  const next = turn(cleared, { type: 'room', room: another })
  expect(next.drafts.get('other')?.voice).toBe('personal')
  const selected = turn(next, { type: 'reselect', questionId: 'other' })
  const stock = turn(selected, { type: 'voice', voice: 'dev_en_conversational' })
  expect(stock.drafts.get('other')?.voice).toBe('dev_en_conversational')
})
