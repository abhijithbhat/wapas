import { createServer } from 'node:http'
import express from 'express'
import { io, type Socket } from 'socket.io-client'
import { expect, test, type TestContext } from 'vitest'
import { at } from '../src/room.ts'
import type { Access, ClientEvents, ServerEvents, Snapshot } from '../src/protocol.ts'
import { inviteLifetime, practice } from '../src/server/practice.ts'
import { roomLifetime } from '../src/server/guard.ts'

type Client = Socket<ServerEvents, ClientEvents>
const snapshot = (socket: Client) => new Promise<Snapshot>(resolve => socket.once('snapshot', resolve))
const ended = (socket: Client) => new Promise<string>(resolve => socket.once('ended', resolve))

async function setup({ onTestFinished }: TestContext) {
  let time = 0
  const app = express()
  const http = createServer(app)
  const server = practice(app, http, () => time)
  const clients: Client[] = []
  onTestFinished(async () => {
    for (const client of clients) client.disconnect()
    await server.close()
  })
  await new Promise<void>((resolve, reject) => {
    http.once('error', reject)
    http.listen(0, '127.0.0.1', resolve)
  })
  const address = http.address()
  if (!address || typeof address === 'string') throw new Error('Missing local port')
  const origin = 'http://127.0.0.1:' + address.port
  function post(path: string, body: object, from = origin) {
    return fetch(origin + '/api/' + path, {
      method: 'POST', headers: { 'content-type': 'application/json', origin: from }, body: JSON.stringify(body),
    })
  }
  function connect(session: string) {
    const socket: Client = io(origin, {
      auth: { session }, transports: ['websocket'], extraHeaders: { origin }, reconnection: false, forceNew: true,
    })
    clients.push(socket)
    return socket
  }
  const res = await post('rooms', {})
  expect(res.status).toBe(201)
  expect(res.headers.get('cache-control')).toBe('no-store')
  const access: Access = await res.json()
  const participant = connect(access.session)
  const initial = await snapshot(participant)
  return { connect, post, access, participant, initial, invite: initial.invite!.token, advance: (n: number) => { time += n } }
}

test('invites are distinct from sessions, role-scoped, revocable and atomically single-use', async ctx => {
  const { post, invite, participant, connect, initial, access } = await setup(ctx)
  expect((await post('rooms', {}, 'http://elsewhere.invalid')).status).toBe(403)
  expect((await post('join', { invite: initial.room.roomId })).status).toBe(410)
  expect((await post('join', { invite: access.session })).status).toBe(410)
  expect((await post('join', { invite, role: 'participant' })).status).toBe(410)
  expect(await ended(connect(invite))).toBe('expired')
  expect(await participant.emitWithAck('command', 'revoke')).toBe(true)
  expect((await post('join', { invite })).status).toBe(410)
  const renewed = snapshot(participant)
  await participant.emitWithAck('command', 'invite')
  const next = (await renewed).invite!.token
  const attempts = await Promise.all([post('join', { invite: next }), post('join', { invite: next })])
  expect(attempts.map(r => r.status).sort()).toEqual([200, 410])
  const familyAccess: Access = await attempts.find(r => r.ok)!.json()
  const family = connect(familyAccess.session)
  const view = await snapshot(family)
  expect(view.invite === null).toBe(true)
  expect(view.role).toBe('family')
  expect(view.room.roomId === initial.room.roomId).toBe(true)
  for (const command of ['end', 'invite', 'revoke'] as const) {
    expect(await family.emitWithAck('command', command)).toBe(false)
  }
  expect(await participant.emitWithAck('command', 'leave')).toBe(false)
  const closed = ended(participant)
  await family.emitWithAck('command', 'leave')
  expect(await closed).toBe('left')
  expect(await ended(connect(familyAccess.session))).toBe('expired')
})

test('expiry rejects joins and both session credentials even before the next timer tick', async ctx => {
  const { post, invite, participant, connect, access, advance } = await setup(ctx)
  advance(inviteLifetime)
  expect((await post('join', { invite })).status).toBe(410)
  const renewed = snapshot(participant)
  await participant.emitWithAck('command', 'invite')
  const next = (await renewed).invite!.token
  const member: Access = await (await post('join', { invite: next })).json()
  const closed = ended(participant)
  advance(roomLifetime)
  expect(await ended(connect(member.session))).toBe('expired')
  expect(await closed).toBe('expired')
  expect(await ended(connect(access.session))).toBe('expired')
})

test('only participant sends, stale and duplicate events fail, reconnect keeps the exact source', async ctx => {
  const { post, participant, connect, invite, access } = await setup(ctx)
  const member: Access = await (await post('join', { invite })).json()
  const family = connect(member.session)
  const { room } = await snapshot(family)
  expect(await participant.emitWithAck('input', { ...at(room), type: 'inputStarted' })).toBe(false)
  const started = snapshot(family)
  await family.emitWithAck('input', { ...at(room), type: 'inputStarted' })
  const pending = (await started).room
  const confirmed = snapshot(family)
  await family.emitWithAck('input', { ...at(pending), type: 'confirmed', text: 'ಚಹಾ ಬೇಕಾ?', language: 'kn-IN' })
  const question = (await confirmed).room
  const send = {
    ...at(question), questionId: question.questions[0]!.id, revision: 1, draftVersion: 3,
    language: 'ml-IN', text: 'ചായ മതി.',
  } as const
  expect(await family.emitWithAck('send', send)).toBe(false)
  expect(await participant.emitWithAck('send', { ...send, generation: 1 })).toBe(false)
  const sent = snapshot(family)
  expect(await participant.emitWithAck('send', send)).toBe(true)
  expect(await participant.emitWithAck('send', send)).toBe(false)
  const delivered = await sent
  expect(delivered.replies).toHaveLength(1)
  expect(delivered.replies[0]?.source.text).toBe('ಚಹಾ ಬೇಕಾ?')
  expect(delivered.replies[0]?.text).toBe(send.text)
  const corrected = snapshot(family)
  await family.emitWithAck('input', {
    ...at(question), type: 'corrected', id: send.questionId, revision: 1, text: 'Coffee?', language: 'en-IN',
  })
  const after = await corrected
  expect(after.replies[0]?.source.text).toBe('ಚಹಾ ಬೇಕಾ?')
  expect(after.room.questions[0]?.text).toBe('Coffee?')
  const away = snapshot(family)
  participant.disconnect()
  expect((await away).paired).toBe(false)
  const resumed = connect(access.session)
  const restored = await snapshot(resumed)
  expect(restored.replies).toHaveLength(1)
  expect(restored.role).toBe('participant')
  expect(await resumed.emitWithAck('send', send)).toBe(false)
  const closed = ended(family)
  await resumed.emitWithAck('command', 'end')
  expect(await closed).toBe('ended')
  expect(await ended(connect(member.session))).toBe('expired')
})
