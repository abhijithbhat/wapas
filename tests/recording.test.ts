import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { lines } from '../scripts/demo/limits.ts'
import { Example, matchesRecording, sundayReply } from '../src/client/example.ts'
import { languages, sampleRate, type Language } from '../src/languages.ts'
import { turn } from '../src/turn.ts'

function exampleFor(locale: Language, tea = false, index = 0) {
  const example = new Example(locale, tea)
  example.act({ type: 'edit', text: sundayReply })
  example.interrupt()
  const { family } = example.view()
  example.act({ type: 'resumeDraft', questionId: family.questions[index]!.id })
  if (index) example.act({ type: 'edit', text: sundayReply })
  return example
}

test('the sole public WAV matches the reviewed stock take and contains no extra chunks', () => {
  const bytes = readFileSync('src/client/sunday-kn.wav')
  expect(createHash('sha256').update(bytes).digest('hex')).toBe('8ee578dd9e644a0614a857cbdfca839c1e354dd4d7477be191884de813b2bc88')
  expect(bytes.toString('ascii', 8, 16)).toBe('WAVEfmt ')
  expect(bytes.readUInt16LE(22)).toBe(1)
  expect(bytes.readUInt32LE(24)).toBe(sampleRate)
  expect(bytes.readUInt16LE(34)).toBe(16)
  expect(bytes.toString('ascii', 36, 40)).toBe('data')
  expect(bytes.readUInt32LE(40)).toBe(bytes.length - 44)
  expect(sundayReply).toBe(lines.reply)
})

for (const { code } of languages) test('only the approved Sunday receipt can play, until a check · ' + code, () => {
  const example = exampleFor(code)
  const { family, state } = example.view()
  expect(family.questions[0]?.text).toBe(lines.question)
  expect(matchesRecording(state)).toBe(true)
  expect(family.recordedId).toBeUndefined()
  expect(example.send(state)).toBe(true)
  expect(example.send(state)).toBe(false)
  const receipt = example.view().family
  const sent = receipt.replies[0]!
  expect(sent).toMatchObject({ language: 'kn-IN', text: sundayReply, source: state.room.questions[0] })
  expect(receipt.recordedId).toBe(sent.sendId)
  expect(example.interpret(sent.sendId, 'en-IN', lines.check)).toBe(true)
  expect(example.view().family.recordedId).toBeUndefined()
})

test('edits, other targets, manual language and changes to the review cannot reuse the recording', () => {
  const wrongLanguage = exampleFor('kn-IN')
  const snapshot = wrongLanguage.view().state
  expect(matchesRecording(turn(snapshot, { type: 'voice', voice: 'chetan_kn_conversation' }))).toBe(false)
  expect(matchesRecording({ ...snapshot, room: { ...snapshot.room, input: true } })).toBe(false)
  expect(matchesRecording({ ...snapshot, room: { ...snapshot.room,
    questions: snapshot.room.questions.map(q => ({ ...q, revision: 2 })) } })).toBe(false)
  wrongLanguage.act({ type: 'language', language: 'ml-IN' })
  expect(wrongLanguage.send(snapshot)).toBe(false)
  const edited = exampleFor('en-IN')
  edited.act({ type: 'edit', text: sundayReply + ' ' })
  const separate = exampleFor('ml-IN')
  separate.act({ type: 'openMessage', id: 'm_' + 'c'.repeat(32) })
  separate.act({ type: 'edit', text: sundayReply })
  for (const example of [wrongLanguage, edited, separate, exampleFor('kn-IN', true), exampleFor('kn-IN', false, 1)]) {
    const { state } = example.view()
    expect(matchesRecording(state)).toBe(false)
    expect(example.send(state)).toBe(true)
    expect(example.view().family.recordedId).toBeUndefined()
  }
})
