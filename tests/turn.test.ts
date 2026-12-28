import { expect, test } from 'vitest'
import { languages, type Language } from '../src/languages.ts'
import { advance, at, newRoom, type Room } from '../src/room.ts'
import { binding, initialTurn, turn, type Turn } from '../src/turn.ts'

const start = (room: Room) => advance(room, { ...at(room), type: 'inputStarted' })
function ask(room: Room, id: string, text: string, language: Language = 'en-IN') {
  const pending = start(room)
  return advance(pending, { ...at(pending), type: 'confirmed', id, text, language })
}
const sunday = ask(newRoom('home'), 'sun', 'അച്ഛാ, ഞായറാഴ്ച ഞാൻ വരട്ടേ?', 'ml-IN')
const monday = 'Actually, should I come on Monday instead?'

function approved() {
  const state = initialTurn(sunday, 'ml-IN')
  const choice = turn(state, { type: 'select', questionId: 'sun', text: 'വാ, മോളേ.' })
  return turn(choice, { type: 'approve' })
}

function snapshot(state: Turn) {
  return {
    generation: state.room.generation,
    input: state.room.input,
    draft: state.drafts.get('sun')?.text,
    approved: state.approval?.questionId ?? null,
  }
}

test('Sunday pauses at input start, before the Monday transcript exists', () => {
  const before = approved()
  const after = turn(before, { type: 'room', room: start(before.room) })
  expect([snapshot(before), snapshot(after)]).toEqual([
    { generation: 2, input: false, draft: 'വാ, മോളേ.', approved: 'sun' },
    { generation: 3, input: true, draft: 'വാ, മോളേ.', approved: null },
  ])
  expect(turn(after, { type: 'reselect', questionId: 'sun' }).approval).toBeNull()
})

test('Monday starts blank, explicit Sunday reselect approves only Sunday at the new generation', () => {
  const before = approved()
  const room = ask(sunday, 'mon', monday)
  const paused = turn(before, { type: 'room', room })
  expect(paused.approval).toBeNull()
  expect(paused.drafts.get('mon')?.text).toBe('')
  const back = turn(paused, { type: 'reselect', questionId: 'sun' })
  expect(back.approval).toMatchObject({ questionId: 'sun', text: 'വാ, മോളേ.', generation: 4 })
  expect(back.approval).not.toEqual(before.approval)
  const edited = turn(back, { type: 'edit', text: 'ഞായറാഴ്ച വാ, മോളേ.' })
  expect(edited.approval).toBeNull()
  expect(edited.drafts.get('mon')?.text).toBe('')
  expect(edited.room.questions[1]?.text).toBe(monday)
  expect(turn(edited, { type: 'approve' }).approval?.text).toBe('ഞായറാഴ്ച വാ, മോളേ.')
  expect(back.drafts.get('sun')?.text).toBe('വാ, മോളേ.')
})

test('correcting Sunday retains its ID and recoverable draft, invalidating the old revision', () => {
  const before = approved()
  const correction = { ...at(sunday), type: 'corrected', id: 'sun', revision: 1, text: 'Sunday evening?', language: 'en-IN' } as const
  const room = advance(sunday, correction)
  expect(room.questions).toEqual([{ id: 'sun', revision: 2, text: 'Sunday evening?', language: 'en-IN' }])
  expect(advance(room, { ...correction, ...at(room) })).toBe(room)
  const updated = turn(before, { type: 'room', room })
  expect(updated.approval).toBeNull()
  expect(updated.drafts.get('sun')?.text).toBe(before.approval?.text)
  expect(turn(updated, { type: 'reselect', questionId: 'sun' }).approval?.revision).toBe(2)
  expect(turn(updated, { type: 'room', room: sunday })).toBe(updated)
})

test('a typed correction pauses immediately and confirms only against its own input generation', () => {
  const typing = start(sunday)
  const correction = {
    ...at(typing), type: 'corrected', id: 'sun', revision: 1, text: 'ಭಾನುವಾರ ಸಂಜೆ?', language: 'kn-IN',
  } as const
  const corrected = advance(typing, correction)
  expect(corrected.input).toBe(false)
  expect(corrected.questions[0]).toEqual({ id: 'sun', revision: 2, text: correction.text, language: 'kn-IN' })
  expect(advance(corrected, correction)).toBe(corrected)
})

test('cancelling never revives Speak or admits a late transcript from a previous recording', () => {
  const recording = start(sunday)
  const cancelled = advance(recording, { ...at(recording), type: 'inputCancelled' })
  const state = turn(approved(), { type: 'room', room: cancelled })
  expect(state.room.input).toBe(false)
  expect(state.approval).toBeNull()
  expect(state.drafts.get('sun')?.text).toBe('വാ, മോളേ.')
  const next = start(cancelled)
  expect(advance(next, { ...at(recording), type: 'confirmed', id: 'late', text: monday, language: 'en-IN' })).toBe(next)
  expect(advance(next, { ...at(next), type: 'confirmed', id: 'sun', text: monday, language: 'en-IN' })).toBe(next)
  expect(advance(next, { ...at(next), roomId: 'elsewhere', type: 'inputCancelled' })).toBe(next)
})

test('switching Kannada to English preserves the draft and requires fresh approval', () => {
  const room = ask(newRoom('house'), 'tea', 'ಚಹಾ ಬೇಕಾ?', 'kn-IN')
  const choice = turn(initialTurn(room, 'kn-IN'), { type: 'edit', text: 'ಹೌದು, ಚಹಾ.' })
  const ready = turn(choice, { type: 'approve' })
  const changed = turn(ready, { type: 'locale', language: 'en-IN' })
  expect(changed.approval).toBeNull()
  expect(changed.locale).toBe('en-IN')
  expect(changed.drafts.get('tea')).toEqual(choice.drafts.get('tea'))
  expect(changed.drafts.get('tea')?.language).toBe('kn-IN')
  const outgoing = turn(ready, { type: 'language', language: 'en-IN' })
  expect(outgoing.approval).toBeNull()
  expect(outgoing.drafts.get('tea')?.text).toBe('ಹೌದು, ಚಹಾ.')
  const again = turn(outgoing, { type: 'approve' })
  expect(again.approval).toMatchObject({ text: 'ಹೌದು, ಚಹಾ.', language: 'en-IN' })
  expect(again.approval?.draftVersion).not.toBe(ready.approval?.draftVersion)
  expect(turn(again, { type: 'voice', voice: 'stock-2' }).approval).toBeNull()
})

test('late suggestions cannot replace current work, even after switching away and back', () => {
  const state = initialTurn(sunday, 'ml-IN')
  const key = binding(state)!
  if (key.kind) throw new Error('Expected a question-bound reply')
  const result = { type: 'suggestions', key, options: ['A', 'B', 'C', 'D'] } as const
  const current = turn(state, result)
  expect(current.suggestions).toEqual(['A', 'B', 'C'])
  expect(current.drafts.get('sun')?.text).toBe('')
  const changed = turn(current, { type: 'edit', text: 'Later' })
  const switched = turn(state, { type: 'language', language: 'kn-IN' })
  const back = turn(switched, { type: 'language', language: 'ml-IN' })
  for (const next of [changed, back, turn(state, { type: 'room', room: start(sunday) }), approved()]) {
    expect(turn(next, result)).toBe(next)
  }
  for (const patch of [
    { roomId: 'other' }, { questionId: 'mon' }, { revision: 2 }, { generation: 0 },
    { draftVersion: 99 }, { language: 'en-IN' as const }, { voice: 'stock-2' },
  ]) {
    expect(turn(state, { ...result, key: { ...key, ...patch } })).toBe(state)
  }
})

test('tea vs coffee keeps two independent drafts, including mixed script', () => {
  const tea = ask(newRoom('kitchen'), 't', 'ಚಹಾ ಬೇಕಾ?', 'kn-IN')
  const first = turn(initialTurn(tea, 'kn-IN'), { type: 'edit', text: 'Tea ಸಾಕು.' })
  const coffee = ask(tea, 'c', 'Coffee instead?')
  const next = turn(turn(first, { type: 'approve' }), { type: 'room', room: coffee })
  expect(next.approval).toBeNull()
  expect(turn(next, { type: 'edit', text: 'still typing' })).toBe(next)
  const coffeeTurn = turn(next, { type: 'reselect', questionId: 'c' })
  const second = turn(coffeeTurn, { type: 'edit', text: 'No coffee.' })
  expect(second.drafts.get('t')?.text).toBe('Tea ಸಾಕು.')
  expect(turn(second, { type: 'reselect', questionId: 't' }).approval?.text).toBe('Tea ಸಾಕು.')
  expect(second.drafts.get('c')?.text).toBe('No coffee.')
})

test('room closure is terminal, including for stale snapshots and async work', () => {
  const state = approved()
  const room = advance(sunday, { type: 'closed' })
  const closed = turn(state, { type: 'room', room })
  expect(closed.approval).toBeNull()
  expect(closed.drafts.size).toBe(0)
  expect(start(room)).toBe(room)
  expect(turn(closed, { type: 'edit', text: 'late' })).toBe(closed)
  expect(turn(closed, { type: 'room', room: { ...sunday, generation: 99 } })).toBe(closed)
  expect(turn(state, { type: 'room', room: { ...room, roomId: 'different' } })).toBe(state)
})

test('all interface pairs select independently using native labels', () => {
  expect(new Set(languages.map(item => item.label)).size).toBe(languages.length)
  expect(languages.slice(0, 3).map(item => item.label)).toEqual(['മലയാളം', 'ಕನ್ನಡ', 'English'])
  for (const a of languages) for (const b of languages) {
    const participant = initialTurn(sunday, a.code)
    const family = initialTurn(sunday, b.code)
    expect(participant.locale).toBe(a.code)
    expect(family.locale).toBe(b.code)
    expect(participant.drafts.get('sun')?.language).toBe(a.code)
  }
})

test('discard affects only the chosen draft, and a late send acknowledgement cannot erase an edit', () => {
  const first = approved()
  const paused = turn(first, { type: 'room', room: ask(sunday, 'mon', monday) })
  const second = turn(paused, { type: 'select', questionId: 'mon', text: 'Maybe Monday.' })
  const discarded = turn(second, { type: 'discard', questionId: 'mon' })
  expect(discarded.drafts.get('mon')?.text).toBe('')
  expect(discarded.drafts.get('sun')?.text).toBe('വാ, മോളേ.')
  const back = turn(discarded, { type: 'reselect', questionId: 'sun' })
  const changed = turn(back, { type: 'edit', text: 'ഞായറാഴ്ച വാ.' })
  expect(turn(changed, { type: 'sent', review: back.approval! })).toBe(changed)
  const sent = turn(back, { type: 'sent', review: back.approval! })
  expect(sent.approval).toBeNull()
  expect(sent.drafts.get('sun')?.text).toBe('')
})

test('a quick phrase is an editable local draft and a correction preserves its original source', () => {
  const state = turn(initialTurn(sunday, 'en-IN'), {
    type: 'select', questionId: 'sun', text: 'Please repeat', interim: true,
  })
  expect(state.approval).toBeNull()
  expect(state.drafts.get('sun')?.interim).toBe(true)
  const edit = turn(state, { type: 'edit', text: 'Later.' })
  expect(edit.drafts.get('sun')?.interim).toBe(false)
  const room = advance(sunday, {
    ...at(sunday), type: 'corrected', id: 'sun', revision: 1, text: 'Friday?', language: 'en-IN',
  })
  const paused = turn(edit, { type: 'room', room })
  expect(paused.selected).toBeNull()
  expect(paused.drafts.get('sun')?.source).toEqual(sunday.questions[0])
})

const messageId = 'm_' + 'a'.repeat(32)
const open = { type: 'openMessage', id: messageId } as const

test('an independent draft has its own work key, language and speaker, never suggestions or a question', () => {
  const reply = approved()
  const message = turn(reply, open)
  expect(message.approval).toBeNull()
  expect(message.drafts.get(messageId)).toMatchObject({ text: '', source: null, interim: false })
  expect(turn(message, { type: 'suggestions', key: reply.approval!, options: ['late'] })).toBe(message)
  expect(turn(message, { type: 'suggestions', key: binding(message)!, options: ['invented'] })).toBe(message)
  const typed = turn(message, { type: 'edit', text: 'When is the library open?' })
  expect(binding(typed)).toMatchObject({ kind: 'message', messageId, language: 'en-IN' })
  expect(binding(typed)).not.toHaveProperty('questionId')
  const manual = turn(typed, { type: 'language', language: 'ml-IN' })
  const voice = turn(manual, { type: 'voice', voice: 'midhun_ml_companion' })
  const checked = turn(voice, { type: 'approve' })
  expect(checked.approval).toMatchObject({ text: 'When is the library open?', voice: 'midhun_ml_companion' })
  expect(turn(checked, { type: 'sent', review: reply.approval! })).toBe(checked)
  const back = turn(checked, { type: 'cancelMessage' })
  expect(back.selected).toBe('sun')
  expect(back.approval).toBeNull()
  expect(back.drafts.get('sun')).toEqual(reply.drafts.get('sun'))
  expect(back.drafts.has(messageId)).toBe(false)
  const sent = turn(checked, { type: 'sent', review: checked.approval! })
  expect(sent.message).toBeNull()
  expect(sent.drafts).toEqual(reply.drafts)
})

test('the first question interrupts a standalone message without redirecting typing or restoring approval', () => {
  const room = newRoom('home')
  const message = turn(initialTurn(room, 'en-IN'), open)
  const typed = turn(message, { type: 'edit', text: 'ಪುಸ್ತಕ ಎಲ್ಲಿದೆ?' })
  const ready = turn(typed, { type: 'approve' })
  expect(ready.approval).toMatchObject({ language: 'kn-IN', messageId })
  const paused = turn(ready, { type: 'room', room: start(room) })
  expect(paused.selected).toBeNull()
  expect(paused.approval).toBeNull()
  expect(turn(paused, { type: 'edit', text: 'late IME' })).toBe(paused)
  expect(binding(turn(paused, open))).toBeNull()
  const received = turn(paused, { type: 'room', room: sunday })
  expect(received.selected).toBeNull()
  expect(received.drafts.get('sun')?.text).toBe('')
  const resumed = turn(received, open)
  expect(resumed.drafts.get(messageId)).toEqual(typed.drafts.get(messageId))
  expect(resumed.approval).toBeNull()
  expect(turn(resumed, { type: 'sent', review: ready.approval! })).toBe(resumed)
  expect(turn(resumed, { type: 'approve' }).approval).toMatchObject({ messageId, generation: sunday.generation })
  const closed = turn(resumed, { type: 'room', room: advance(sunday, { type: 'closed' }) })
  expect(closed.message).toBeNull()
  expect(closed.drafts.size).toBe(0)
})

test('history resolves a missed message acknowledgement without clearing a newer edit or switching replies', () => {
  const original = turn(approved(), open)
  const message = turn(original, { type: 'edit', text: 'The train is here.' })
  const offline = turn(message, { type: 'pause' })
  const receipt = {
    type: 'receipt', messageId, text: 'The train is here.', language: 'en-IN', replacement: 'm_' + 'c'.repeat(32),
  } as const
  const resolved = turn(offline, receipt)
  expect(resolved.message).toBeNull()
  expect(resolved.selected).toBeNull()
  expect(resolved.drafts.get('sun')).toEqual(original.drafts.get('sun'))
  const edited = turn(offline, { type: 'edit', text: 'I am on the train.' })
  const recovered = turn(edited, receipt)
  expect(binding(recovered)).toMatchObject({ kind: 'message', messageId: receipt.replacement })
  expect(recovered.drafts.get(receipt.replacement)).toEqual(edited.drafts.get(messageId))
  expect(recovered.approval).toBeNull()
  expect(turn(recovered, receipt)).toBe(recovered)
  const answering = turn(offline, { type: 'reselect', questionId: 'sun' })
  expect(turn(answering, receipt).approval).toEqual(answering.approval)
  expect(turn(answering, receipt).selected).toBe('sun')
})

test('selecting AI wording requires a current, empty question editor and still needs a deliberate send', () => {
  const state = initialTurn(sunday, 'ml-IN')
  const key = binding(state)!
  const options = ['കുറച്ചുകൂടി പറയാമോ?']
  const result = { type: 'suggestions', key, options } as const
  const choice = { type: 'select', questionId: 'sun', ideaKey: key, text: options[0]! } as const
  expect(turn(state, choice)).toBe(state)
  const ready = turn(state, result)
  expect(ready.drafts).toBe(state.drafts)
  expect(ready.approval).toBeNull()
  expect(turn(ready, { ...choice, text: 'unoffered' })).toBe(ready)
  const selected = turn(ready, choice)
  expect(selected.approval).toBeNull()
  expect(selected.drafts.get('sun')?.text).toBe(choice.text)
  const edited = turn(ready, { type: 'edit', text: 'My own words.' })
  expect(turn(edited, choice)).toBe(edited)
  expect(turn(edited, { ...result, key: binding(edited)! })).toBe(edited)
  const independent = turn(ready, open)
  expect(turn(independent, choice)).toBe(independent)
  expect(turn(independent, result)).toBe(independent)
  const returned = turn(independent, { type: 'cancelMessage' })
  expect(turn(returned, choice)).toBe(returned)
  expect(turn(returned, result)).toBe(returned)
  const other = turn(ready, { type: 'room', room: ask(sunday, 'mon', monday) })
  const earlier = turn(other, { type: 'reselect', questionId: 'sun' })
  expect(turn(earlier, { ...result, key: binding(earlier)! })).toBe(earlier)
})
