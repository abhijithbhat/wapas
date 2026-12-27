import { expect, test } from 'vitest'
import { advance, at, maxReplies, newRoom, sameBinding } from '../src/room.ts'
import { RoomGuard, roomLifetime } from '../src/server/guard.ts'
import { binding, initialTurn, turn, type Action, type Turn } from '../src/turn.ts'

const id = 'm_' + 'a'.repeat(32)
const separate = 'm_' + 'b'.repeat(32)
const open = { type: 'openClarification', id, originalId: 'sent', source: null } as const
const room = { ...newRoom('home'), questions: [{ id: 'mon', revision: 1, text: 'Monday?', language: 'en-IN' }] } as const
const start = initialTurn(room, 'en-IN')
const apply = (state: Turn, ...actions: Action[]) => actions.reduce(turn, state)
const draft = apply(start, open, { type: 'edit', text: 'I meant Sunday.' })

test('a clarification has its own binding, never consumes ideas and requires exact reapproval', () => {
  const approved = turn(draft, { type: 'approve' })
  const key = binding(approved)!
  if (key.kind !== 'clarification') throw new Error('Expected a clarification')
  expect(approved.approval).toEqual({ ...key, text: 'I meant Sunday.' })
  expect(key.questionId).toBeUndefined()
  const wrong = { ...key, originalId: 'elsewhere' }
  expect(sameBinding(key, wrong)).toBe(false)
  expect(turn(approved, { type: 'sent', review: { ...wrong, text: 'I meant Sunday.' } })).toBe(approved)
  expect(turn(draft, { type: 'suggestions', key: binding(draft)!, options: ['Guess'] })).toBe(draft)
  expect(turn(draft, { type: 'select', questionId: id, text: 'Yes' })).toBe(draft)
  for (const action of [
    { type: 'edit', text: 'I meant Tuesday.' }, { type: 'language', language: 'ml-IN' },
    { type: 'spoken', language: 'kn-IN' }, { type: 'voice', voice: 'personal' },
    { type: 'profile', index: 0, save: { label: 'Family', words: {} } },
  ] as const) {
    const changed = turn(approved, action)
    expect(changed.approval).toBeNull()
    expect(turn(changed, { type: 'sent', review: approved.approval! })).toBe(changed)
  }
})

test('cancel and delivery restore both other drafts, including edited wording, without approvals', () => {
  const previous = apply(start, { type: 'edit', text: 'Let me check.' }, { type: 'openMessage', id: separate },
    { type: 'edit', text: 'Shall we have tea?' }, { type: 'spoken', language: 'ml-IN' },
    { type: 'manual', purpose: 'spoken', text: 'ചായ വേണോ?' })
  const pending = apply(previous, open, { type: 'edit', text: 'I meant Sunday.' },
    { type: 'voice', voice: 'personal' }, { type: 'approve' })
  for (const returned of [turn(pending, { type: 'cancelClarification' }),
    turn(pending, { type: 'sent', review: pending.approval! })]) {
    expect(returned.clarification).toBeNull()
    expect(returned.selected).toBe(separate)
    expect(returned.drafts).toEqual(previous.drafts)
    expect(returned.preview).toEqual(previous.preview)
    expect(returned.checked).toEqual([])
    expect(returned.approval).toBeNull()
    expect(turn(returned, { type: 'cancelMessage' }).selected).toBe('mon')
  }
})

test('switching people isolates the correction and ignores a translation even on switching back', () => {
  const loading = apply(draft, { type: 'spoken', language: 'kn-IN' }, { type: 'translate', purpose: 'spoken' })
  const late = { type: 'translated', key: binding(loading)!, purpose: 'spoken', practice: false,
    text: 'ನಾನು ಹೇಳಿದ್ದು ಭಾನುವಾರ.' } as const
  const other = turn(loading, { type: 'profile', index: 0, save: { label: 'Friend', words: {} } })
  expect(other.drafts.has(id)).toBe(false)
  expect(other.clarification).toBeNull()
  const back = apply(other, { type: 'profile', index: null }, { type: 'resumeClarification' })
  expect(back.drafts.get(id)?.text).toBe('I meant Sunday.')
  expect(back.preview).toBeNull()
  expect(turn(back, late)).toBe(back)
  expect(turn(turn(loading, { type: 'cancelClarification' }), late).preview).toBeNull()
})

test('reconnect reconciles a missed acknowledgement without erasing a changed clarification', () => {
  const receipt = { type: 'receipt', messageId: id, replacement: separate,
    text: 'I meant Sunday.', language: 'en-IN' } as const
  const disconnected = advance(room, { type: 'interrupted' })
  const paused = turn(draft, { type: 'room', room: disconnected })
  expect(binding(paused)).toBeNull()
  expect(turn(paused, receipt).clarification).toBeNull()
  const edited = apply(draft, { type: 'edit', text: 'An edit' }, { type: 'room', room: disconnected }, receipt)
  expect(edited.selected).toBeNull()
  expect(edited.drafts.get(separate)?.text).toBe('An edit')
  expect(edited.drafts.has(id)).toBe(false)
  expect(edited.clarification?.originalId).toBe('sent')
})

test('clarifications count towards the same room limit and expire with the original', () => {
  let time = 0
  const guard = new RoomGuard(() => time)
  const send = { ...at(guard.room), kind: 'message', messageId: id, language: 'en-IN',
    text: 'Test', voice: 'text', draftVersion: 1 } as const
  const ticket = guard.sendText(send)!
  const correction = { ...send, kind: 'clarification', originalId: ticket.sendId, messageId: separate, draftVersion: 2 } as const
  expect(guard.sendText(correction)).toBeNull()
  guard.delivered(ticket, false)
  for (let i = 2; i <= maxReplies; i++) {
    const next = guard.sendText({ ...correction, messageId: 'm_' + String(i).padStart(32, '0'), draftVersion: i })!
    guard.delivered(next, false)
  }
  expect(guard.replies).toHaveLength(maxReplies)
  expect(guard.sendText({ ...correction, draftVersion: maxReplies + 1 })).toBeNull()
  time += roomLifetime
  expect(guard.room.closed).toBe(true)
  expect(guard.replies).toEqual([])
  expect(guard.sendText(correction)).toBeNull()
})

test('a translated receipt after an interruption retires only the submitted source draft', () => {
  const approved = apply(draft, { type: 'spoken', language: 'kn-IN' },
    { type: 'manual', purpose: 'spoken', text: 'ನಾನು ಹೇಳಿದ್ದು ಭಾನುವಾರ.' },
    { type: 'check', item: 'meaning', checked: true }, { type: 'check', item: 'natural', checked: true },
    { type: 'check', item: 'approve', checked: true }, { type: 'approve' })
  const receipt = { type: 'receipt', messageId: id, replacement: separate,
    text: approved.approval!.text, language: 'kn-IN' } as const
  const interrupt = { type: 'room', room: advance(room, { type: 'interrupted' }) } as const
  expect(apply(approved, interrupt, receipt).clarification).toBeNull()
  const edited = apply(approved, { type: 'edit', text: 'Newer private edit' }, interrupt, receipt)
  expect(edited.drafts.get(separate)?.text).toBe('Newer private edit')
  expect(edited.preview).toBeNull()
  expect(edited.approval).toBeNull()
})

test('an interpretation is bound to one final delivery, through correction, cancellation and expiry', () => {
  let now = 0
  const guard = new RoomGuard(() => now)
  const input = () => guard.change({ ...at(guard.room), type: 'inputStarted' })
  const language = 'en-IN' as const
  input()
  guard.change({ ...at(guard.room), type: 'confirmed', text: 'Sunday?', language })
  const source = guard.room.questions[0]!
  const answer = { ...at(guard.room), questionId: source.id, revision: 1, language, voice: 'text' }
  const interim = guard.sendText({ ...answer, draftVersion: 1, text: 'A moment.' })!
  guard.delivered(interim, true)
  const send = guard.sendText({ ...answer, draftVersion: 2, text: 'Yes.' })!
  guard.delivered(send, false)
  const other = guard.sendText({ ...at(guard.room), kind: 'message', messageId: separate,
    language, voice: 'text', draftVersion: 3, text: 'Bring lunch.' })!
  guard.delivered(other, false)
  const request = (originalId: string) => guard.understand({ ...at(guard.room), originalId, language, text: 'Monday?' })
  expect(request(send.sendId)).toBe(false)
  input()
  expect(request(interim.sendId)).toBe(false)
  expect(request(send.sendId)).toBe(true)
  const checkId = guard.checks[0]!.id
  input()
  expect(request(send.sendId)).toBe(false)
  guard.change({ ...at(guard.room), type: 'inputCancelled' })
  const linked = { ...at(guard.room), kind: 'clarification', messageId: id, checkId, originalId: send.sendId,
    language, voice: 'text', draftVersion: 4, text: 'Sunday.' } as const
  expect(sameBinding(linked, { ...linked, checkId: 'wrong' })).toBe(false)
  expect(guard.sendText({ ...linked, originalId: other.sendId })).toBeNull()
  expect(guard.sendText({ ...linked, checkId: 'wrong' })).toBeNull()
  const confirm = () => guard.respond({ ...at(guard.room), checkId, action: 'confirm', afterMoment: false })
  expect(guard.track(linked)).toBe(true)
  const spoken = guard.approve(linked)!
  expect(confirm()).toBe(false)
  expect(guard.speak(spoken.sendId)).toBe(spoken)
  expect(guard.dispatch(spoken)).toBe(true)
  expect(guard.play(spoken)).toBe(true)
  // Receiving permission to Play does not mean playback has started.
  expect(confirm()).toBe(false)
  guard.cancelSpeech()
  expect(guard.pendingCheck(checkId)).toBeTruthy()
  guard.change({ ...at(guard.room), type: 'corrected', id: source.id, revision: 1, language, text: 'Saturday?' })
  expect(confirm()).toBe(false)
  expect(guard.sendText({ ...linked, ...at(guard.room) })).toBeNull()
  expect(guard.checks[0]?.confirmed).toBe(false)
  expect(guard.replies[1]).toMatchObject({ source, text: 'Yes.' })
  now += roomLifetime
  expect(guard.room.closed).toBe(true)
  expect(guard.checks).toEqual([])
})
