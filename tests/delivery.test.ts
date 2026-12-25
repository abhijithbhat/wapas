import { expect, test } from 'vitest'
import { at } from '../src/room.ts'
import { initialTurn, turn } from '../src/turn.ts'
import { RoomGuard } from '../src/server/guard.ts'
import { Receiver } from '../src/receiver.ts'

function setup() {
  let time = 0
  const guard = new RoomGuard(() => time)
  guard.change({ ...at(guard.room), type: 'inputStarted' })
  guard.change({ ...at(guard.room), type: 'confirmed', text: 'Sunday?', language: 'en-IN' })
  const base = initialTurn(guard.room, 'en-IN')
  const edited = turn(base, { type: 'edit', text: 'Sunday works.' })
  const review = turn(edited, { type: 'approve' }).approval!
  if (review.kind === 'message') throw new Error('Expected a question-bound reply')
  const receiver = new Receiver(guard.room)
  return { guard, review, receiver, expire: () => { time = Number.MAX_SAFE_INTEGER } }
}

test('only a current exact review permits deliberate Speak and a single dispatch', () => {
  const { guard, review } = setup()
  expect(guard.track(review)).toBe(true)
  for (const patch of [
    { roomId: 'other' }, { questionId: 'other' }, { generation: 0 }, { revision: 7 },
    { draftVersion: 0 }, { language: 'kn-IN' as const }, { voice: 'stock-2' }, { text: ' ' },
  ]) {
    expect(guard.approve({ ...review, ...patch })).toBeNull()
  }
  const ticket = guard.approve(review)!
  expect(ticket.sendId).toBeTruthy()
  expect(guard.approve(review)).toBeNull()
  expect(guard.dispatch(ticket)).toBe(false)
  expect(guard.speak(ticket.sendId)).toEqual(ticket)
  expect(guard.speak(ticket.sendId)).toBeNull()
  expect(guard.dispatch({ ...ticket, text: 'different' })).toBe(false)
  expect(guard.dispatch(ticket)).toBe(true)
  expect(guard.dispatch(ticket)).toBe(false)
  expect(guard.play({ ...ticket, sendId: 'wrong' })).toBe(false)
  expect(guard.play(ticket)).toBe(true)
  expect(guard.play(ticket)).toBe(false)
  expect(guard.track(review)).toBe(false)
})

test('a late voice result fails after a new question, even if the recording is cancelled', () => {
  const { guard, review } = setup()
  guard.track(review)
  const ticket = guard.approve(review)!
  guard.speak(ticket.sendId)
  guard.change({ ...at(guard.room), type: 'inputStarted' })
  expect(guard.dispatch(ticket)).toBe(false)
  expect(guard.track({ ...review, ...at(guard.room) })).toBe(false)
  guard.change({ ...at(guard.room), type: 'inputCancelled' })
  expect(guard.approve(review)).toBeNull()
  expect(guard.dispatch(ticket)).toBe(false)
  expect(guard.play(ticket)).toBe(false)
})

test('Sunday can receive a new send ID against Monday’s generation while Monday stays available', () => {
  const { guard, review } = setup()
  guard.track(review)
  const old = guard.approve(review)!
  guard.change({ ...at(guard.room), type: 'inputStarted' })
  guard.change({ ...at(guard.room), type: 'confirmed', text: 'Monday?', language: 'en-IN' })
  expect(guard.speak(old.sendId)).toBeNull()
  expect(guard.track(review)).toBe(false)
  const fresh = { ...review, ...at(guard.room), draftVersion: review.draftVersion + 1 }
  expect(guard.track(fresh)).toBe(true)
  const ticket = guard.approve(fresh)!
  expect(ticket.sendId).not.toBe(old.sendId)
  expect(ticket.questionId).toBe(guard.room.questions[0]?.id)
  expect(guard.room.questions[1]?.text).toBe('Monday?')
  expect(guard.speak(ticket.sendId)).toEqual(ticket)
  expect(guard.dispatch(ticket)).toBe(true)
  expect(guard.play(ticket)).toBe(true)
})

test.each(['edit', 'correct', 'expire'] as const)('%s revokes pending voice and playback at the server', effect => {
  for (const stage of ['review', 'speak', 'dispatch', 'play']) {
    const { guard, review, expire } = setup()
    guard.track(review)
    const ticket = stage === 'review' ? null : guard.approve(review)!
    if (ticket && stage !== 'speak') guard.speak(ticket.sendId)
    if (ticket && stage === 'play') guard.dispatch(ticket)
    if (effect === 'edit') {
      expect(guard.track({ ...review, draftVersion: review.draftVersion + 1 })).toBe(true)
      expect(guard.track(review)).toBe(false)
    } else if (effect === 'correct') {
      guard.change({ ...at(guard.room), type: 'corrected', id: review.questionId, revision: 1, text: 'Saturday?', language: 'en-IN' })
      expect(guard.room.questions[0]?.revision).toBe(2)
    } else {
      expire()
    }
    if (!ticket) expect(guard.approve(review)).toBeNull()
    else if (stage === 'speak') expect(guard.speak(ticket.sendId)).toBeNull()
    else if (stage === 'dispatch') expect(guard.dispatch(ticket)).toBe(false)
    else expect(guard.play(ticket)).toBe(false)
    if (effect === 'expire') {
      const expired = guard.room
      expect(expired.closed).toBe(true)
      guard.change({ ...at(expired), type: 'inputStarted' })
      expect(guard.room).toBe(expired)
    }
  }
})

test('the receiver drops queued playback on local input, even before the server knows', () => {
  const { guard, review, receiver } = setup()
  guard.track(review)
  const ticket = guard.approve(review)!
  guard.speak(ticket.sendId)
  expect(guard.dispatch(ticket)).toBe(true)
  expect(receiver.queue(ticket)).toBe(true)
  const allowed = guard.play(ticket)
  expect(allowed).toBe(true)
  receiver.startInput()
  receiver.sync(guard.room)
  expect(receiver.finish(ticket, allowed)).toBe(false)
  expect(receiver.queue(ticket)).toBe(false)
  guard.change({ ...at(guard.room), type: 'inputStarted' })
  receiver.sync(guard.room)
  expect(receiver.queue(ticket)).toBe(false)
})

test('a retry, double tap or reconnect cannot replay a consumed send ID', () => {
  const { guard, review, receiver } = setup()
  guard.track(review)
  const ticket = guard.approve(review)!
  guard.speak(ticket.sendId)
  guard.dispatch(ticket)
  expect(receiver.queue(ticket)).toBe(true)
  expect(receiver.finish(ticket, guard.play(ticket))).toBe(true)
  expect(receiver.finish(ticket, true)).toBe(false)
  expect(receiver.queue(ticket)).toBe(false)
  const reconnected = new Receiver(guard.room)
  expect(reconnected.queue(ticket)).toBe(true)
  expect(reconnected.finish(ticket, guard.play(ticket))).toBe(false)
})

test('holding never changes approval and releases only the matching instance, even during input', () => {
  const { guard, review, expire } = setup()
  const target = { questionId: review.questionId, revision: review.revision }
  const hold = { ...at(guard.room), ...target, version: 0, active: true }
  expect(guard.track(review)).toBe(true)
  expect(guard.changeHold(hold)).toBe(true)
  expect(guard.approve(review)).toBeTruthy()
  expect(guard.changeHold(hold)).toBe(false)
  guard.change({ ...at(guard.room), type: 'inputStarted' })
  expect(guard.holding).toEqual(target)
  const release = { ...hold, version: 1, active: false }
  expect(guard.changeHold(release)).toBe(true)
  expect(guard.changeHold({ ...hold, ...at(guard.room), version: 2 })).toBe(false)
  guard.change({ ...at(guard.room), type: 'inputCancelled' })
  expect(guard.changeHold({ ...hold, version: 2 })).toBe(false)
  expect(guard.changeHold({ ...hold, ...at(guard.room), version: 2 })).toBe(true)
  expect(guard.changeHold(release)).toBe(false)
  expect(guard.holding).toEqual(target)
  expire()
  expect(guard.room.closed).toBe(true)
  expect(guard.holding).toBeNull()
  expect(guard.changeHold({ ...hold, ...at(guard.room), version: guard.holdVersion })).toBe(false)
})

test('message playback is scoped by room, ID, approval and generation, including local interruption', () => {
  const { guard, review, receiver } = setup()
  const message = {
    ...at(guard.room), kind: 'message', messageId: 'm_' + 'f'.repeat(32),
    draftVersion: review.draftVersion, language: review.language, voice: review.voice, text: review.text,
  } as const
  expect(guard.track({ ...message, roomId: 'foreign' })).toBe(false)
  expect(guard.track(message)).toBe(true)
  expect(guard.approve(review)).toBeNull()
  const ticket = guard.approve(message)!
  guard.speak(ticket.sendId)
  const switched = { ...ticket, kind: 'message', messageId: 'm_' + 'b'.repeat(32) } as const
  if (ticket.kind !== 'message') throw new Error('Expected independent message')
  expect(guard.dispatch({ ...ticket, messageId: switched.messageId })).toBe(false)
  expect(guard.dispatch(ticket)).toBe(true)
  expect(receiver.queue(ticket)).toBe(true)
  expect(receiver.queue(ticket)).toBe(false)
  expect(receiver.finish({ ...ticket, messageId: switched.messageId }, true)).toBe(false)
  receiver.startInput()
  expect(receiver.finish(ticket, true)).toBe(false)
  guard.change({ ...at(guard.room), type: 'inputStarted' })
  expect(guard.play(ticket)).toBe(false)
  receiver.sync(guard.room)
  expect(receiver.queue(ticket)).toBe(false)
})
