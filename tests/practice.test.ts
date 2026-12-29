import { createServer } from 'node:http'
import express from 'express'
import { io, type Socket } from 'socket.io-client'
import { expect, test, vi, type TestContext } from 'vitest'
import { at, type Ticket } from '../src/room.ts'
import type { Access, ClientEvents, ServerEvents, Snapshot } from '../src/protocol.ts'
import { inviteLifetime, practice } from '../src/server/practice.ts'
import { roomLifetime } from '../src/server/guard.ts'
import { publicLive } from '../src/server/public-live.ts'
import { hostedLive } from '../src/server/hosted-live.ts'
import { serverSettings } from '../src/server/hosting.ts'
import { Gateway, liveLifetime } from '../src/server/gateway.ts'
import { deferred, ownerFixture, success, wav } from './wav.ts'
import { chat, prism } from './ideas.ts'
import { maxQuestionBytes, questionWave } from '../src/question-audio.ts'

type Client = Socket<ServerEvents, ClientEvents>
const snapshot = (socket: Client) => new Promise<Snapshot>(resolve => socket.once('snapshot', resolve))
const ended = (socket: Client) => new Promise<string>(resolve => socket.once('ended', resolve))

async function setup({ onTestFinished }: TestContext, send?: typeof fetch,
  readKey = (): string | undefined => 'fixture', read?: () => Buffer, hosted = false, guests = false) {
  let time = 0
  const app = express()
  const http = createServer(app)
  const url = 'https://fixture.onrender.com'
  const env = { RENDER: 'true', RENDER_EXTERNAL_URL: url, NODE_ENV: 'production', WAPAS_HOSTED_LIVE: url,
    WAPAS_OWNER_TOKEN: 'a'.repeat(64), SARVAM_API_KEY: 'fixture' }
  const host = hosted && send ? hostedLive(serverSettings(env, false), env, send, () => time) : undefined
  const publicRooms = guests && send
    ? publicLive(serverSettings(env, false), { ...env, WAPAS_PUBLIC_LIVE: 'true' }, send, () => time) : undefined
  const gateway = send && !host && !guests ? new Gateway(readKey, send, () => time) : undefined
  const { io: server, operator } = practice(app, http, () => time, gateway, undefined, read, false, host, publicRooms)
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
  function post(path: string, body: object, from = origin, authorization = '') {
    return fetch(origin + '/api/' + path, {
      method: 'POST', headers: { 'content-type': 'application/json', origin: from, authorization }, body: JSON.stringify(body),
    })
  }
  function connect(session: string, from = origin) {
    const socket: Client = io(origin, {
      auth: { session }, transports: ['websocket'], extraHeaders: { origin: from }, reconnection: false, forceNew: true,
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
  return { connect, post, origin, access, participant, initial, operator, invite: initial.invite!.token, advance: (n: number) => { time += n } }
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
  expect(delivered.replies[0]).toMatchObject({ kind: 'reply', source: { text: 'ಚಹಾ ಬೇಕಾ?' } })
  expect(delivered.replies[0]?.text).toBe(send.text)
  const corrected = snapshot(family)
  await family.emitWithAck('input', {
    ...at(question), type: 'corrected', id: send.questionId, revision: 1, text: 'Coffee?', language: 'en-IN',
  })
  const after = await corrected
  expect(after.replies[0]).toMatchObject({ kind: 'reply', source: { text: 'ಚಹಾ ಬೇಕಾ?' } })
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

async function paired(ctx: TestContext, send: typeof fetch, playback = true,
  readKey?: () => string | undefined, read?: () => Buffer) {
  const base = await setup(ctx, send, readKey, read)
  const { participant, post, connect, invite, operator } = base
  const member: Access = await (await post('join', { invite, playback })).json()
  const family = connect(member.session)
  const first = await snapshot(family)
  expect(first.operatorCode).toBeNull()
  expect(first.live).toBe(false)
  const start = snapshot(family)
  await family.emitWithAck('input', { ...at(first.room), type: 'inputStarted' })
  const asked = new Promise<Snapshot>(resolve => {
    function received(view: Snapshot) {
      if (!view.room.questions.length) return
      participant.off('snapshot', received)
      resolve(view)
    }
    participant.on('snapshot', received)
  })
  const input = (await start).room
  const confirmed = snapshot(family)
  await family.emitWithAck('input', {
    ...at(input), type: 'confirmed', language: 'kn-IN', text: 'ಭಾನುವಾರ ಬರಲಾ?',
  })
  // Both sockets must have consumed the question before observing a later grant.
  expect((await confirmed).room.questions).toHaveLength(1)
  const { room, operatorCode } = await asked
  const review = {
    ...at(room), questionId: room.questions[0]!.id, revision: 1, draftVersion: 2, interim: false,
    language: 'ml-IN', text: 'ഞായറാഴ്ച വരൂ.', voice: 'anagha_ml_companion',
  } as const
  const enable = () => operator('live ' + operatorCode + ' verified-5')
  return { ...base, family, member, room, review, operatorCode, enable }
}

function nextClip(socket: Client) {
  return new Promise<{ ticket: Ticket; audio: ArrayBuffer }>(resolve => {
    socket.once('clip', (ticket, audio) => resolve({ ticket, audio }))
  })
}

test('cross-origin HTTP and sockets, unpaired rooms and absent family consent cannot authorize spend', async ctx => {
  const send = vi.fn(async () => success())
  const { participant, operatorCode, review, enable, post, access, connect } = await paired(ctx, send, false)
  expect(operatorCode).toBeNull()
  expect(enable()).toMatch(/^Unavailable/)
  expect((await post('rooms', {}, 'https://elsewhere.invalid')).status).toBe(403)
  expect((await post('text-to-speech', {})).status).toBe(404)
  const bad = connect(access.session, 'https://elsewhere.invalid')
  await new Promise<void>(resolve => bad.once('connect_error', () => resolve()))
  expect(await participant.emitWithAck('speak', review)).toBe(false)
  expect(send).not.toHaveBeenCalled()
})

test('operator ignores blank lines and distinguishes stale codes from key setup without leaking input', async ctx => {
  const send = vi.fn(async () => success())
  const readKey = vi.fn((): string | undefined => { throw new Error('sensitive file error') })
  const { operator, operatorCode, enable, participant, review } = await paired(ctx, send, true, readKey)
  expect(operator('   ')).toBe('')
  expect(operator('live invalid verified-5')).toContain('live <code> verified-5')
  const stale = (operatorCode![0] === '0' ? '1' : '0') + operatorCode!.slice(1)
  expect(operator('live ' + stale + ' verified-5')).toContain('current code')
  expect(readKey).not.toHaveBeenCalled()
  const failure = enable()
  expect(failure).toContain('SARVAM_API_KEY')
  expect(failure.includes(operatorCode!)).toBe(false)
  expect(failure).not.toContain('sensitive file error')
  readKey.mockReturnValue(undefined)
  expect(enable()).toBe(failure)
  expect(operator('status')).toContain('Practice · 0/5 attempts')
  expect(await participant.emitWithAck('speak', review)).toBe(false)
  expect(send).not.toHaveBeenCalled()
})

test('operator selects one paired room, participant approves and only family gets one playable clip', async ctx => {
  const send = vi.fn(async () => success())
  const { participant, family, member, post, connect, operator, operatorCode, enable, review } = await paired(ctx, send)
  expect(await participant.emitWithAck('speak', review)).toBe(false)
  expect(operator('demo ' + operatorCode + ' verified-5')).toContain('Unavailable')
  expect(operator('live ' + operatorCode)).toContain('live <code> verified-5')
  expect(operator('live invalid verified-5')).toContain('live <code> verified-5')
  expect(enable()).toContain('Live')
  expect(enable()).toContain('already active')
  expect(await family.emitWithAck('speak', review)).toBe(false)
  const otherAccess: Access = await (await post('rooms', {})).json()
  const other = connect(otherAccess.session)
  const view = await snapshot(other)
  expect(view.live).toBe(false)
  expect(await other.emitWithAck('speak', review)).toBe(false)
  expect(await participant.emitWithAck('speak', { ...review, voice: 'chaitra_kn_conversation' })).toBe(false)
  expect(send).not.toHaveBeenCalled()
  const unexpected = vi.fn()
  participant.on('clip', unexpected)
  other.on('clip', unexpected)
  participant.on('current', (ticket, ack) => ack(ticket.text === review.text))
  const ready = nextClip(family)
  const fresh = { ...review, draftVersion: 3 }
  const result = participant.emitWithAck('speak', fresh)
  expect(await participant.emitWithAck('speak', fresh)).toBe(false)
  const { ticket, audio } = await ready
  expect(audio.byteLength).toBe(8)
  expect(ticket.voice).toBe(review.voice)
  expect(ticket.text).toBe(review.text)
  expect(await participant.emitWithAck('play', ticket.sendId)).toBe(false)
  expect(await other.emitWithAck('play', ticket.sendId)).toBe(false)
  expect(await family.emitWithAck('play', ticket.sendId)).toBe(true)
  expect(await family.emitWithAck('play', ticket.sendId)).toBe(false)
  const published = snapshot(family)
  family.emit('playback', ticket.sendId, 'started')
  expect(await result).toBe(true)
  const reply = (await published).replies[0]!
  expect(reply.text).toBe(review.text)
  expect(reply.kind === 'reply' && reply.source.id === review.questionId).toBe(true)
  expect(reply.voice).toBe(review.voice)
  expect('audio' in reply).toBe(false)
  family.emit('playback', ticket.sendId, 'finished')
  expect(await participant.emitWithAck('speak', { ...fresh, draftVersion: 4 })).toBe(false)
  const away = snapshot(participant)
  family.disconnect()
  await away
  const resumed = connect(member.session)
  resumed.on('clip', unexpected)
  const after = await snapshot(resumed)
  expect(after.live).toBe(false)
  expect(after.replies).toHaveLength(1)
  expect(await resumed.emitWithAck('play', ticket.sendId)).toBe(false)
  expect(unexpected).not.toHaveBeenCalled()
  expect(send).toHaveBeenCalledTimes(1)
  expect(operator('status')).toContain('1/5 credits')
})

for (const action of ['interrupt', 'edit', 'off', 'expiry', 'disconnect', 'close']) {
  test(action + ' aborts delayed synthesis and suppresses delivery', async ctx => {
    const response = deferred<Response>()
    const requested = deferred<AbortSignal>()
    const send = vi.fn<typeof fetch>((_, init) => {
      requested.resolve(init!.signal!)
      return response.promise
    })
    const { participant, family, review, room, operator, enable, advance } = await paired(ctx, send)
    enable()
    const clip = vi.fn()
    family.on('clip', clip)
    participant.on('current', (_, ack) => ack(true))
    const result = participant.emitWithAck('speak', review).catch(() => false)
    const signal = await requested.promise
    if (action === 'interrupt') await family.emitWithAck('input', { ...at(room), type: 'inputStarted' })
    if (action === 'edit') participant.emit('cancelSpeech', review.draftVersion)
    if (action === 'off') expect(operator('off')).toBe('Practice')
    if (action === 'expiry') {
      advance(liveLifetime)
      expect(operator('status')).toContain('Practice')
    }
    if (action === 'disconnect') family.disconnect()
    if (action === 'close') await participant.emitWithAck('command', 'end')
    expect(await result).toBe(false)
    expect(signal.aborted).toBe(true)
    response.resolve(success())
    if (action !== 'close') expect(await participant.emitWithAck('command', 'revoke')).toBe(false)
    expect(clip).not.toHaveBeenCalled()
    expect(send).toHaveBeenCalledTimes(1)
  })
}

test('the originating participant tab can reject a late result before audio is released', async ctx => {
  const send = vi.fn(async () => success())
  const { participant, family, review, enable } = await paired(ctx, send)
  enable()
  const clip = vi.fn()
  family.on('clip', clip)
  participant.on('current', (_, ack) => ack(false))
  expect(await participant.emitWithAck('speak', review)).toBe(false)
  expect(await participant.emitWithAck('speak', review)).toBe(false)
  expect(clip).not.toHaveBeenCalled()
  expect(send).toHaveBeenCalledTimes(1)
})

test('an intervening question revokes an already dispatched clip before Play', async ctx => {
  const { family, participant, review, enable, room } = await paired(ctx, async () => success())
  enable()
  participant.on('current', (_, ack) => ack(true))
  const ready = nextClip(family)
  const result = participant.emitWithAck('speak', review)
  const { ticket } = await ready
  const stopped = new Promise<string>(resolve => family.once('stop', resolve))
  await family.emitWithAck('input', { ...at(room), type: 'inputStarted' })
  expect(await stopped === ticket.sendId).toBe(true)
  expect(await family.emitWithAck('play', ticket.sendId)).toBe(false)
  expect(await result).toBe(false)
})

test('a change in the participant tab while waiting for a gesture denies the final play grant', async ctx => {
  const { family, participant, review, enable } = await paired(ctx, async () => success())
  enable()
  let approved = true
  participant.on('current', (_, ack) => ack(approved))
  const ready = nextClip(family)
  const result = participant.emitWithAck('speak', review)
  const { ticket } = await ready
  approved = false
  expect(await family.emitWithAck('play', ticket.sendId)).toBe(false)
  expect(await result).toBe(false)
  approved = true
  expect(await family.emitWithAck('play', ticket.sendId)).toBe(false)
})

const cloned = () => Response.json({ audio_b64: wav() })
async function privateRoom(ctx: TestContext, send: typeof fetch, file: Buffer = ownerFixture()) {
  const read = vi.fn(() => file)
  const pair = await paired(ctx, send, true, undefined, read)
  const { operator, operatorCode, participant, family, review } = pair
  const owner = snapshot(participant)
  const guest = snapshot(family)
  const enablePersonal = () => operator('personal ' + operatorCode + ' verified-5 own-voice')
  expect(enablePersonal()).toContain('Live')
  const { personal } = await owner
  expect(personal?.phase).toBe('consent')
  expect(read).not.toHaveBeenCalled()
  const grant = personal!.grant
  const guestView = await guest
  expect(guestView.personal).toBeUndefined()
  expect(JSON.stringify(guestView).includes(grant)).toBe(false)
  const consent = { grant, action: 'consent', ownVoice: true } as const
  const preview = { ...review, voice: 'personal', grant, preview: true }
  participant.on('current', (_, ack) => ack(true))
  return { ...pair, read, file, grant, consent, preview, enablePersonal }
}

test('the usual Live lease has no owner reference, clone or transcription capability', async ctx => {
  const send = vi.fn(async () => cloned())
  const { operator, operatorCode, enable, participant, family, review, post } = await paired(ctx, send)
  expect(operator('personal ' + operatorCode + ' verified-5 own-voice')).toContain('Unavailable')
  const view = snapshot(participant)
  const familyView = snapshot(family)
  enable()
  expect((await familyView).recognition).toBeUndefined()
  expect((await view).personal).toBeUndefined()
  expect((await post('voices/clone', {})).status).toBe(404)
  expect(await participant.emitWithAck('speak', { ...review, voice: 'personal' })).toBe(false)
  expect(send).not.toHaveBeenCalled()
})

test('only one participant can consent, hear a fixed check once, approve its language and then select', async ctx => {
  const send = vi.fn(async () => cloned())
  const { participant, family, consent, read, post, connect, preview, grant, file, operator } = await privateRoom(ctx, send)
  const other = connect(((await (await post('rooms', {})).json()) as Access).session)
  const outside = await snapshot(other)
  const otherFamily = connect(((await (await post('join', { invite: outside.invite!.token, playback: true })).json()) as Access).session)
  const otherCode = (await snapshot(other)).operatorCode
  for (const socket of [family, other, otherFamily]) {
    expect(await socket.emitWithAck('personal', consent)).toBe(false)
    expect(await socket.emitWithAck('speak', preview)).toBe(false)
  }
  const familyClip = vi.fn()
  family.on('clip', familyClip)
  const select = { grant, action: 'select', language: 'ml-IN' } as const
  const invalid = { ...consent, voice_id: 'not-allowed' }
  expect(await participant.emitWithAck('personal', invalid)).toBe(false)
  expect(await participant.emitWithAck('speak', preview)).toBe(false)
  expect(read).not.toHaveBeenCalled()
  expect(await participant.emitWithAck('personal', consent)).toBe(true)
  expect(await participant.emitWithAck('personal', consent)).toBe(false)
  expect(read).toHaveBeenCalledTimes(1)
  expect(await participant.emitWithAck('personal', select)).toBe(false)
  for (const change of [{text:'വേറെ വാക്കുകൾ'}, {voice_id:'test'}, {voice:'svc-test'}, {preview:false},
    {grant:crypto.randomUUID()}, {interim:true}]) {
    expect(await participant.emitWithAck('speak', { ...preview, ...change })).toBe(false)
  }
  expect(send).not.toHaveBeenCalled()
  const ready = nextClip(participant)
  const result = participant.emitWithAck('speak', preview)
  const { ticket } = await ready
  expect('grant' in ticket).toBe(false)
  const accept = { grant, action: 'accept', sendId: ticket.sendId } as const
  expect(await participant.emitWithAck('personal', accept)).toBe(false)
  expect(await family.emitWithAck('play', ticket.sendId)).toBe(false)
  expect(await participant.emitWithAck('play', ticket.sendId)).toBe(true)
  expect(await participant.emitWithAck('play', ticket.sendId)).toBe(false)
  participant.emit('playback', ticket.sendId, 'started')
  expect(await participant.emitWithAck('personal', accept)).toBe(false)
  participant.emit('playback', ticket.sendId, 'finished')
  expect(await result).toBe(true)
  expect(await participant.emitWithAck('personal', accept)).toBe(true)
  expect(await participant.emitWithAck('personal', accept)).toBe(false)
  const reply = { ...preview, preview:false, draftVersion: 3, text:'ചായ മതി.' }
  expect(await participant.emitWithAck('speak', reply)).toBe(false)
  expect(await participant.emitWithAck('personal', { ...select, language: 'kn-IN' })).toBe(false)
  expect(await participant.emitWithAck('personal', select)).toBe(true)
  expect(await participant.emitWithAck('speak', { ...reply, language: 'kn-IN', text: 'ಬನ್ನಿ.' })).toBe(false)
  expect(await participant.emitWithAck('speak', preview)).toBe(false)
  expect(familyClip).not.toHaveBeenCalled()
  expect(send).toHaveBeenCalledTimes(1)
  const incoming = nextClip(family)
  const speaking = participant.emitWithAck('speak', reply)
  const { ticket: sent } = await incoming
  expect(sent.voice).toBe('personal')
  expect(sent.text).toBe(reply.text)
  expect(await participant.emitWithAck('play', sent.sendId)).toBe(false)
  expect(await family.emitWithAck('personal', { grant, action:'revoke' })).toBe(false)
  const stopped = new Promise<string>(resolve => family.once('stop', resolve))
  expect(await participant.emitWithAck('personal', { grant, action:'revoke' })).toBe(true)
  expect(await stopped === sent.sendId).toBe(true)
  expect(await speaking).toBe(false)
  expect(file.every(b => b === 0)).toBe(true)
  expect(await family.emitWithAck('play', sent.sendId)).toBe(false)
  expect(await participant.emitWithAck('speak', { ...reply, draftVersion:4 })).toBe(false)
  expect(await participant.emitWithAck('personal', consent)).toBe(false)
  expect(send).toHaveBeenCalledTimes(2)
  operator('off')
  expect(operator('personal ' + otherCode + ' verified-5 own-voice')).toContain('Unavailable')
})

test('invalid reference is cleared and disables Speak until a new stock choice, text still works', async ctx => {
  const send = vi.fn(async () => cloned())
  const { file, participant, consent, grant, preview, review } = await privateRoom(ctx, send, ownerFixture(9))
  const changed = snapshot(participant)
  expect(await participant.emitWithAck('personal', consent)).toBe(false)
  expect((await changed).voiceMode).toBe('unavailable')
  expect(file.every(b => b === 0)).toBe(true)
  expect(await participant.emitWithAck('speak', preview)).toBe(false)
  expect(await participant.emitWithAck('speak', review)).toBe(false)
  expect(await participant.emitWithAck('personal', { grant, action:'stock' })).toBe(true)
  expect(send).not.toHaveBeenCalled()
  const { voice, ...text } = review
  expect(voice).toBeTruthy()
  expect(await participant.emitWithAck('send', text)).toBe(true)
})

for (const action of ['revoke','off','expiry','disconnect','end','provider failure']) {
  test('personal check clears reference and cannot play after ' + action, async ctx => {
    const requested = deferred<AbortSignal>()
    const response = deferred<Response>()
    const send = vi.fn<typeof fetch>((_, init) => {
      requested.resolve(init!.signal!)
      return response.promise
    })
    const { participant, family, grant, consent, preview, file, operator, advance, connect, access } = await privateRoom(ctx, send)
    expect(await participant.emitWithAck('personal', consent)).toBe(true)
    const unexpected = vi.fn()
    participant.on('clip', unexpected)
    family.on('clip', unexpected)
    const result = participant.emitWithAck('speak', preview).catch(() => false)
    const signal = await requested.promise
    expect(await participant.emitWithAck('speak', preview)).toBe(false)
    if (action === 'revoke') await participant.emitWithAck('personal', { grant, action:'revoke' })
    if (action === 'off') operator('off')
    if (action === 'expiry') {
      advance(liveLifetime)
      operator('status')
    }
    if (action === 'disconnect') {
      const paused = snapshot(family)
      participant.disconnect()
      await paused
      const resumed = connect(access.session)
      expect((await snapshot(resumed)).personal).toBeUndefined()
      expect(await resumed.emitWithAck('speak', preview)).toBe(false)
    }
    if (action === 'end') await participant.emitWithAck('command', 'end')
    if (action === 'provider failure') response.resolve(new Response('', {status:403}))
    expect(await result).toBe(false)
    expect(file.every(b => b === 0)).toBe(true)
    if (action !== 'provider failure') expect(signal.aborted).toBe(true)
    response.resolve(cloned())
    if (family.connected) await family.emitWithAck('play', crypto.randomUUID()).catch(() => false)
    expect(unexpected).not.toHaveBeenCalled()
    expect(send).toHaveBeenCalledTimes(1)
  })
}

test('declining is terminal for this grant and never loads the owner file', async ctx => {
  const send = vi.fn(async () => cloned())
  const { participant, consent, read, grant, preview } = await privateRoom(ctx, send)
  const denied = { ...consent, ownVoice: false } as unknown as typeof consent
  expect(await participant.emitWithAck('personal', denied)).toBe(false)
  expect(await participant.emitWithAck('personal', { grant, action: 'revoke' })).toBe(true)
  expect(await participant.emitWithAck('personal', consent)).toBe(false)
  expect(await participant.emitWithAck('speak', preview)).toBe(false)
  expect(read).not.toHaveBeenCalled()
  expect(send).not.toHaveBeenCalled()
})

test('a mixed-language interruption discards a private check and its delayed approval', async ctx => {
  const send = vi.fn(async () => cloned())
  const { participant, family, consent, grant, preview, room } = await privateRoom(ctx, send)
  expect(await participant.emitWithAck('personal', consent)).toBe(true)
  const check = nextClip(participant)
  const result = participant.emitWithAck('speak', preview)
  const { ticket } = await check
  expect(await participant.emitWithAck('play', ticket.sendId)).toBe(true)
  participant.emit('playback', ticket.sendId, 'started')
  const stopped = new Promise<string>(resolve => participant.once('stop', resolve))
  const writing = snapshot(family)
  await family.emitWithAck('input', { ...at(room), type:'inputStarted' })
  expect(await stopped === ticket.sendId).toBe(true)
  expect(await result).toBe(false)
  await family.emitWithAck('input', { ...at((await writing).room), type:'confirmed',
    text:'ಸೋಮವಾರ instead?', language:'kn-IN' })
  participant.emit('playback', ticket.sendId, 'finished')
  expect(await participant.emitWithAck('personal', { grant, action:'accept', sendId:ticket.sendId })).toBe(false)
  expect(await participant.emitWithAck('speak', preview)).toBe(false)
  expect(send).toHaveBeenCalledTimes(1)
})

async function listening(ctx: TestContext, send: typeof fetch) {
  const pair = await paired(ctx, send)
  const { participant, family, operator, operatorCode, room, origin } = pair
  const familyGrant = snapshot(family)
  const participantView = snapshot(participant)
  expect(operator('listen ' + operatorCode + ' verified-5')).toContain('Live')
  const permission = (await familyGrant).recognition
  expect(permission).toBeTruthy()
  expect((await participantView).recognition).toBeUndefined()
  function upload(headers = {}, body = questionWave(new Float32Array(8000).fill(.1))) {
    return fetch(origin + '/api/transcribe', {
      method: 'POST', body, headers: { 'Content-Type': 'audio/wav', Origin: origin,
        Authorization: 'Bearer ' + permission, 'X-Generation': String(room.generation + 1),
        'X-Language': 'ml-IN', 'X-Room': room.roomId, 'X-Attempt': '1', ...headers },
    })
  }
  const startInput = () => family.emitWithAck('input', { ...at(room), type: 'inputStarted' })
  return { ...pair, upload, startInput }
}

test('only one authorized family upload per attempt, no private text or audio on the participant socket', async ctx => {
  const line = 'ഉച്ചയ്ക്ക് വരട്ടേ?'
  const send = vi.fn(async () => Response.json({ transcript: line, request_id: 'ignored' }))
  const { participant, family, room, access, startInput, upload, operator, review } = await listening(ctx, send)
  const received: unknown[] = []
  participant.onAny((...args) => received.push(args))
  expect((await upload()).status).toBe(403)
  expect(await startInput()).toBe(true)
  expect(await participant.emitWithAck('speak', review)).toBe(false)
  for (const invalid of [
    { Authorization: 'Bearer ' + access.session }, { Origin: 'https://another.invalid' },
    { 'X-Generation': String(room.generation) }, { 'X-Language': 'fr-FR' },
    { 'X-Room': crypto.randomUUID() }, { 'Content-Type': 'audio/mp4' },
  ]) expect((await upload(invalid)).status).toBe(403)
  expect((await upload({}, new Uint8Array(maxQuestionBytes + 1))).ok).toBe(false)
  expect(send).not.toHaveBeenCalled()
  const answer = await upload()
  expect(answer.headers.get('cache-control')).toBe('no-store')
  expect(await answer.json()).toEqual({ transcript: line })
  expect((await upload()).ok).toBe(false)
  expect(await family.emitWithAck('input', { ...at(room), generation: room.generation + 1, type: 'inputCancelled' })).toBe(true)
  expect(await participant.emitWithAck('speak', review)).toBe(false)
  expect(JSON.stringify(received)).not.toContain(line)
  expect(JSON.stringify(received)).not.toContain('recognition')
  expect((await upload({ 'X-Attempt': '2' })).ok).toBe(false)
  expect(operator('status')).toContain('1/5 attempts')
  expect(send).toHaveBeenCalledTimes(1)
})

for (const action of ['cancel', 'confirmation', 'correction', 'off', 'expiry', 'disconnect', 'leave']) {
  test('late transcription cannot escape after ' + action, async ctx => {
    const request = deferred<AbortSignal>()
    const response = deferred<Response>()
    const { upload, startInput, family, participant, operator, advance, room } = await listening(ctx, async (_, init) => {
      request.resolve(init!.signal!)
      return response.promise
    })
    await startInput()
    const result = upload()
    const signal = await request.promise
    const key = { roomId: room.roomId, generation: room.generation + 1 }
    if (action === 'cancel') await family.emitWithAck('input', { ...key, type: 'inputCancelled' })
    if (action === 'confirmation') await family.emitWithAck('input', {
      ...key, type: 'confirmed', text: 'Tea?', language: 'en-IN',
    })
    if (action === 'correction') await family.emitWithAck('input', {
      ...key, type: 'corrected', id: room.questions[0]!.id, revision: 1, text: 'Coffee?', language: 'en-IN',
    })
    if (action === 'off') operator('off')
    if (action === 'expiry') { advance(liveLifetime); operator('status') }
    if (action === 'disconnect') {
      const away = snapshot(family)
      participant.disconnect()
      await away
    }
    if (action === 'leave') await family.emitWithAck('command', 'leave')
    expect(signal.aborted).toBe(true)
    response.resolve(Response.json({ transcript: 'Too late' }))
    const res = await result
    expect(res.ok).toBe(false)
    expect(await res.text()).not.toContain('Too late')
  })
}

test('the fifth valid response survives exhaustion and removes the upload permission', async ctx => {
  const send = vi.fn(async () => Response.json({ transcript: 'Tea?' }))
  const { upload, family, startInput, operator } = await listening(ctx, send)
  await startInput()
  for (let i = 1; i <= 5; i++) {
    const result = await upload({ 'X-Attempt': String(i) })
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual({ transcript: 'Tea?' })
  }
  expect(operator('status')).toMatch(/^Practice.*5\/5 attempts/)
  expect((await upload({ 'X-Attempt': '6' })).status).toBe(403)
  expect(send).toHaveBeenCalledTimes(5)
  expect(family.connected).toBe(true)
})

test('only the participant can hold a pending revision, with no text, replay or reconnect restoration', async ctx => {
  const send = vi.fn<typeof fetch>()
  const { participant, family, room, review, connect, access } = await paired(ctx, send)
  const target = { questionId: review.questionId, revision: 1 }
  const hold = { ...at(room), ...target, active: true, version: 0 }
  expect(await family.emitWithAck('hold', hold)).toBe(false)
  for (const patch of [
    { roomId: review.questionId }, { questionId: room.roomId }, { revision: 2 },
    { generation: 0 }, { version: 1 }, { text: 'draft' }, { draftVersion: 8 },
  ]) expect(await participant.emitWithAck('hold', { ...hold, ...patch })).toBe(false)
  const held = snapshot(family)
  expect(await participant.emitWithAck('hold', hold)).toBe(true)
  const view = await held
  expect(view.holding).toEqual(target)
  expect(view.room).toEqual(room)
  expect(view.replies).toEqual([])
  const released = snapshot(family)
  expect(await participant.emitWithAck('hold', { ...hold, active: false, version: 1 })).toBe(true)
  expect((await released).holding).toBeNull()
  expect(await participant.emitWithAck('hold', hold)).toBe(false)
  const again = snapshot(family)
  expect(await participant.emitWithAck('hold', { ...hold, version: 2 })).toBe(true)
  expect((await again).holding).toEqual(target)
  const dropped = snapshot(family)
  participant.disconnect()
  expect((await dropped).holding).toBeNull()
  const resumed = connect(access.session)
  const fresh = await snapshot(resumed)
  expect(fresh.holding).toBeNull()
  expect(await resumed.emitWithAck('hold', { ...hold, version: fresh.holdVersion })).toBe(false)
  const next = snapshot(resumed)
  const current = { ...hold, ...at(fresh.room), version: fresh.holdVersion }
  expect(await resumed.emitWithAck('hold', current)).toBe(true)
  expect((await next).holding).toEqual(target)
  const corrected = snapshot(resumed)
  expect(await family.emitWithAck('input', {
    ...at(fresh.room), type: 'corrected', id: target.questionId, revision: 1,
    text: 'ಏಳು ಗಂಟೆಗೆ ಬರಲಾ?', language: 'kn-IN',
  })).toBe(true)
  const changed = await corrected
  expect(changed.holding).toBeNull()
  expect(await resumed.emitWithAck('hold', { ...current, ...at(changed.room), version: changed.holdVersion })).toBe(false)
  expect(send).not.toHaveBeenCalled()
})

test('independent IDs are single use across reconnects and cannot be combined with question fields', async ctx => {
  const send = vi.fn<typeof fetch>()
  const { family, participant, member, room, connect, review } = await paired(ctx, send)
  const message = {
    ...at(room), kind: 'message', messageId: 'm_' + '1'.repeat(32),
    draftVersion: 1, text: 'Where are the library books?', language: 'en-IN',
  } as const
  expect(await family.emitWithAck('send', message)).toBe(false)
  const hybrid = { ...message, questionId: review.questionId, revision: 1 }
  // Exercise the wire validator with an impossible typed target.
  expect(await participant.emitWithAck('send', hybrid as never)).toBe(false)
  expect(await participant.emitWithAck('send', { ...message, interim: true })).toBe(false)
  expect(await participant.emitWithAck('send', { ...message, messageId: review.questionId })).toBe(false)
  expect(await participant.emitWithAck('send', { ...message, roomId: review.questionId })).toBe(false)
  const sent = snapshot(family)
  expect(await participant.emitWithAck('send', message)).toBe(true)
  const after = await sent
  expect(after.replies).toEqual([{
    kind: 'message', messageId: message.messageId, sendId: expect.any(String),
    text: message.text, language: message.language,
  }])
  expect(after.room).toEqual(room)
  expect(await participant.emitWithAck('send', { ...message, draftVersion: 2 })).toBe(false)
  const offline = snapshot(participant)
  family.disconnect()
  await offline
  const resumed = connect(member.session)
  const fresh = await snapshot(resumed)
  expect(fresh.replies).toEqual(after.replies)
  expect(await participant.emitWithAck('send', { ...message, ...at(fresh.room), draftVersion: 3 })).toBe(false)
  const reply = {
    ...at(fresh.room), questionId: review.questionId, revision: 1,
    draftVersion: 4, text: review.text, language: review.language,
  }
  const held = snapshot(resumed)
  const hold = { ...at(fresh.room), questionId: review.questionId, revision: 1, active: true, version: 0 }
  expect(await participant.emitWithAck('hold', hold)).toBe(true)
  expect((await held).holding).toBeTruthy()
  const done = snapshot(resumed)
  expect(await participant.emitWithAck('send', reply)).toBe(true)
  const final = await done
  expect(final.replies[1]).toMatchObject({ kind: 'reply', source: room.questions[0] })
  expect(final.holding).toBeNull()
  expect(await participant.emitWithAck('hold', { ...hold, version: final.holdVersion })).toBe(false)
  expect(send).not.toHaveBeenCalled()
})

async function suggestionRoom(ctx: TestContext, send: typeof fetch) {
  const pair = await paired(ctx, send)
  const { operator, operatorCode, family, participant, room, review } = pair
  const initial = snapshot(family)
  expect(operator('ideas ' + operatorCode + ' verified-5')).toContain('Live')
  const consent = (await initial).ideas!
  const target = { ...at(room), questionId: review.questionId, revision: 1, language: 'en-IN', attempt: 1 } as const
  const unavailable = { status: 'unavailable' }
  expect(consent.allowed).toBe(false)
  expect(await participant.emitWithAck('ideas', { ...target, grant: consent.grant })).toEqual(unavailable)
  expect(await participant.emitWithAck('allowIdeas', { ...consent, allowed: true })).toBe(false)
  const granted = snapshot(family)
  expect(await family.emitWithAck('allowIdeas', { ...consent, allowed: true })).toBe(true)
  const { ideas } = await granted
  expect(ideas?.allowed).toBe(true)
  expect(await family.emitWithAck('allowIdeas', { ...consent, allowed: true })).toBe(false)
  return { ...pair, request: { ...target, grant: ideas!.grant }, unavailable }
}

test('suggestions are participant-only, server sourced, revision-bound, private and unrelated to holding', async ctx => {
  const options = ['Could you tell me more?']
  const send = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(prism('open')))
    .mockResolvedValueOnce(Response.json(chat(options)))
  const { request, family, participant, operator, room, connect, member, unavailable } = await suggestionRoom(ctx, send)
  expect(await family.emitWithAck('ideas', request)).toEqual(unavailable)
  for (const patch of [
    { text: 'invented' }, { voice: 'personal' }, { kind: 'message' }, { draftVersion: 1 }, { revision: 2 },
    { questionId: request.roomId }, { roomId: request.questionId }, { generation: 0 }, { grant: request.roomId },
  ]) expect(await participant.emitWithAck('ideas', { ...request, ...patch })).toEqual(unavailable)
  expect(send).not.toHaveBeenCalled()
  const hold = { ...at(room), questionId: request.questionId, revision: 1, version: 0, active: true }
  const held = snapshot(family)
  expect(await participant.emitWithAck('hold', hold)).toBe(true)
  expect((await held).holding?.revision).toBe(1)
  const snapshots: Snapshot[] = []
  family.on('snapshot', view => snapshots.push(view))
  expect(await participant.emitWithAck('ideas', request)).toEqual({ status: 'ready', options })
  expect(await participant.emitWithAck('ideas', request)).toEqual(unavailable)
  expect(send).toHaveBeenCalledTimes(2)
  expect(JSON.parse(String(send.mock.calls[0]![1]!.body)).state).toBe(room.questions[0]!.text)
  expect(snapshots).toHaveLength(0)
  const report = operator('status')
  expect(report).toContain('Prism 1 · 105B 1 · validated 1')
  for (const secret of [room.questions[0]!.text, options[0]!, request.grant, room.roomId, 'fixture']) {
    expect(report.includes(secret)).toBe(false)
  }
  const paused = snapshot(family)
  await family.emitWithAck('input', { ...at(room), type: 'inputStarted' })
  const newer = await paused
  expect(newer.holding?.questionId).toBe(request.questionId)
  expect(await participant.emitWithAck('ideas', { ...request, ...at(newer.room), attempt: 2 })).toEqual(unavailable)
  const received = snapshot(family)
  await family.emitWithAck('input', { ...at(newer.room), type: 'confirmed', text: 'Blue or green?', language: 'en-IN' })
  const updated = await received
  expect(await participant.emitWithAck('ideas', { ...request, ...at(updated.room), attempt: 3 })).toEqual(unavailable)
  expect(send).toHaveBeenCalledTimes(2)
  const lost = snapshot(participant)
  family.disconnect()
  await lost
  const view = await snapshot(connect(member.session))
  expect(view.ideas).toBeUndefined()
  expect(view.replies).toEqual([])
  expect(JSON.stringify([...snapshots, view]).includes(options[0]!)).toBe(false)
})

for (const action of ['typing', 'input', 'revoke', 'off', 'expiry', 'disconnect']) {
  test(action + ' invalidates outstanding classification before 105B can start', async ctx => {
    const pending = deferred<Response>()
    const started = deferred<void>()
    const send = vi.fn<typeof fetch>(() => { started.resolve(); return pending.promise })
    const { participant, family, request, operator, advance, room, unavailable } = await suggestionRoom(ctx, send)
    const response = participant.emitWithAck('ideas', request)
    await started.promise
    if (action === 'typing') participant.emit('cancelIdeas', { grant: request.grant, attempt: request.attempt })
    if (action === 'input') await family.emitWithAck('input', { ...at(room), type: 'inputStarted' })
    if (action === 'revoke') expect(await family.emitWithAck('allowIdeas', { grant: request.grant, allowed: false })).toBe(true)
    if (action === 'off') operator('off')
    if (action === 'expiry') { advance(liveLifetime); operator('status') }
    if (action === 'disconnect') family.disconnect()
    expect(await response).toEqual(unavailable)
    expect(send.mock.calls[0]![1]?.signal?.aborted).toBe(true)
    pending.resolve(Response.json(prism('open')))
    expect(operator('status')).toContain('1/5 attempts')
    expect(send).toHaveBeenCalledTimes(1)
  })
}

test('translation grants are scoped to role, revision, generation and attempt, with no reconnection or diagnostics leak', async ctx => {
  const result = 'Shall I come on Sunday?'
  const privateWords = 'The blue cup.'
  const translated = 'ನೀಲಿ ಕಪ್.'
  const send = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({ source_language_code: 'kn-IN', translated_text: result }))
    .mockResolvedValueOnce(Response.json({ source_language_code: 'en-IN', translated_text: translated }))
  const { participant, operator, operatorCode, family, room, review, member, connect } = await paired(ctx, send)
  const initial = snapshot(family)
  expect(operator('translate ' + operatorCode + ' verified-5')).toContain('Live')
  const permission = (await initial).translation!
  expect(permission.allowed).toBe(false)
  const base = { ...at(room), questionId: review.questionId, revision: 1, attempt: 1, purpose: 'reading', target: 'en-IN' } as const
  expect(await participant.emitWithAck('translate', { ...base, grant: permission.grant })).toBeNull()
  expect(await participant.emitWithAck('allowTranslation', { ...permission, allowed: true })).toBe(false)
  const permitted = snapshot(family)
  expect(await family.emitWithAck('allowTranslation', { ...permission, allowed: true })).toBe(true)
  const request = { ...base, grant: (await permitted).translation!.grant }
  expect(await family.emitWithAck('translate', request)).toBeNull()
  for (const patch of [
    { grant: permission.grant }, { revision: 2 }, { generation: 0 }, { roomId: request.questionId },
    { input: privateWords }, { profile: 'My family' }, { target: 'kn-IN' as const }, { source: 'ml-IN' },
  ]) expect(await participant.emitWithAck('translate', { ...request, ...patch })).toBeNull()
  expect(send).not.toHaveBeenCalled()
  const snapshots: Snapshot[] = []
  family.on('snapshot', view => snapshots.push(view))
  expect(await participant.emitWithAck('translate', request)).toBe(result)
  expect(await participant.emitWithAck('translate', request)).toBeNull()
  expect(JSON.parse(String(send.mock.calls[0]![1]?.body)).input).toBe(room.questions[0]!.text)
  const draft = { ...request, purpose: 'spoken', source: 'en-IN', target: 'kn-IN', input: privateWords, attempt: 2 } as const
  expect(await family.emitWithAck('translate', draft)).toBeNull()
  expect(await participant.emitWithAck('translate', draft)).toBe(translated)
  expect(send).toHaveBeenCalledTimes(2)
  expect(snapshots).toHaveLength(0)
  const reconnecting = snapshot(participant)
  family.disconnect()
  await reconnecting
  const resumed = await snapshot(connect(member.session))
  expect(resumed.translation).toBeUndefined()
  for (const word of [result, privateWords, translated, request.grant]) {
    expect(JSON.stringify(resumed).includes(word)).toBe(false)
    expect(operator('status').includes(word)).toBe(false)
  }
})

for (const action of ['revoke', 'input', 'cancel', 'off', 'disconnect']) test(
  'translation in progress is dropped on ' + action + ' even if the provider ignores abort', async ctx => {
    const pending = deferred<Response>()
    const started = deferred<AbortSignal>()
    const send = vi.fn<typeof fetch>(async (_, init) => {
      started.resolve(init!.signal!)
      return pending.promise
    })
    const { participant, operator, operatorCode, family, room, review } = await paired(ctx, send)
    const initial = snapshot(family)
    expect(operator('translate ' + operatorCode + ' verified-5')).toContain('Live')
    const permission = (await initial).translation!
    const permitted = snapshot(family)
    await family.emitWithAck('allowTranslation', { ...permission, allowed: true })
    const { grant } = (await permitted).translation!
    const request = { ...at(room), questionId: review.questionId, revision: 1, grant,
      purpose: 'reading', target: 'en-IN', attempt: 1 } as const
    const completion = participant.emitWithAck('translate', request)
    const signal = await started.promise
    if (action === 'revoke') await family.emitWithAck('allowTranslation', { grant, allowed: false })
    if (action === 'input') await family.emitWithAck('input', { ...at(room), type: 'inputStarted' })
    if (action === 'cancel') participant.emit('cancelTranslation', { grant, attempt: 1 })
    if (action === 'off') operator('off')
    if (action === 'disconnect') family.disconnect()
    expect(await completion).toBeNull()
    expect(signal.aborted).toBe(true)
    pending.resolve(Response.json({ source_language_code: 'kn-IN', translated_text: 'Shall I come on Sunday?' }))
    expect(send).toHaveBeenCalledTimes(1)
  })

test('only the delivering room and participant can clarify, including across retries and reconnects', async ctx => {
  const provider = vi.fn<typeof fetch>()
  const { participant, family, room, review, access, connect, advance, post } = await paired(ctx, provider)
  const original = { ...at(room), kind: 'message', messageId: 'm_' + '1'.repeat(32),
    draftVersion: 1, text: 'The train leaves at five.', language: 'en-IN' } as const
  const first = snapshot(family)
  expect(await participant.emitWithAck('send', original)).toBe(true)
  const delivered = (await first).replies[0]!
  const clarify = { ...original, kind: 'clarification', messageId: 'm_' + '2'.repeat(32),
    originalId: delivered.sendId, draftVersion: 2, text: 'I meant five in the morning.' } as const
  const other: Access = await (await post('rooms', {})).json()
  const stranger = connect(other.session)
  const empty = await snapshot(stranger)
  const joined: Access = await (await post('join', { invite: empty.invite!.token })).json()
  const guest = connect(joined.session)
  const foreign = await snapshot(guest)
  expect(await stranger.emitWithAck('send', { ...clarify, ...at(foreign.room) })).toBe(false)
  expect(await family.emitWithAck('send', clarify)).toBe(false)
  for (const patch of [
    { originalId: undefined }, { originalId: review.questionId }, { originalId: original.messageId },
    { messageId: original.messageId }, { roomId: foreign.room.roomId }, { interim: true },
    { questionId: review.questionId, revision: 1 }, { recipient: 'other' }, { source: room.questions[0] },
  ]) expect(await participant.emitWithAck('send', { ...clarify, ...patch } as never)).toBe(false)
  const accepted = snapshot(family)
  expect(await participant.emitWithAck('send', clarify)).toBe(true)
  const after = await accepted
  expect(after.replies).toEqual([delivered, {
    kind: 'clarification', sendId: expect.any(String), messageId: clarify.messageId,
    originalId: delivered.sendId, text: clarify.text, language: clarify.language,
  }])
  expect(after.replies[1]!.sendId).not.toBe(delivered.sendId)
  expect(after.room).toEqual(room)
  expect(await participant.emitWithAck('send', { ...clarify, draftVersion: 3 })).toBe(false)
  expect(await participant.emitWithAck('send', { ...clarify, draftVersion: 4,
    messageId: 'm_' + '3'.repeat(32), originalId: after.replies[1]!.sendId })).toBe(false)
  const offline = snapshot(family)
  participant.disconnect()
  await offline
  const resumed = connect(access.session)
  const fresh = await snapshot(resumed)
  expect(fresh.replies).toEqual(after.replies)
  expect(await resumed.emitWithAck('send', { ...clarify, ...at(fresh.room), draftVersion: 5 })).toBe(false)
  const expired = ended(resumed)
  advance(roomLifetime)
  expect(await ended(connect(access.session))).toBe('expired')
  expect(await expired).toBe('expired')
  expect(provider).not.toHaveBeenCalled()
})

test('a corrected source invalidates synthesis and stale sends but its original question stays linked', async ctx => {
  const ready = deferred<Response>()
  const called = deferred<void>()
  const provider = vi.fn(async () => { called.resolve(); return ready.promise })
  const { participant, family, room, review, enable } = await paired(ctx, provider)
  const sent = snapshot(family)
  const text = { ...at(room), questionId: review.questionId, revision: 1, draftVersion: 1,
    language: review.language, text: review.text }
  expect(await participant.emitWithAck('send', text)).toBe(true)
  const original = (await sent).replies[0]!
  const live = snapshot(family)
  expect(enable()).toContain('Live')
  await live
  const correction = { ...at(room), kind: 'clarification', originalId: original.sendId,
    messageId: 'm_' + 'a'.repeat(32), draftVersion: 2, language: review.language, text: 'ഞായറാഴ്ച രാവിലെ വരൂ.' } as const
  const clip = vi.fn()
  family.on('clip', clip)
  const voice = { ...correction, voice: review.voice, interim: false }
  expect(await family.emitWithAck('speak', voice)).toBe(false)
  expect(await participant.emitWithAck('speak', { ...voice, originalId: review.questionId })).toBe(false)
  expect(provider).not.toHaveBeenCalled()
  const speaking = participant.emitWithAck('speak', voice)
  await called.promise
  const corrected = snapshot(family)
  expect(await family.emitWithAck('input', { ...at(room), type: 'corrected', id: review.questionId, revision: 1,
    language: 'kn-IN', text: 'ಸೋಮವಾರ ಬರಲಾ?' })).toBe(true)
  const changed = await corrected
  expect(await speaking).toBe(false)
  ready.resolve(success())
  expect(await participant.emitWithAck('send', correction)).toBe(false)
  const accepted = snapshot(family)
  expect(await participant.emitWithAck('send', { ...correction, ...at(changed.room), draftVersion: 3 })).toBe(true)
  const after = await accepted
  expect(after.replies[0]).toMatchObject({ kind: 'reply', source: room.questions[0] })
  expect(after.replies[1]).toMatchObject({ kind: 'clarification', originalId: original.sendId })
  expect(after.room.questions[0]?.revision).toBe(2)
  expect(clip).not.toHaveBeenCalled()
  expect(provider).toHaveBeenCalledTimes(1)
})

test('only the original speaker can confirm a reviewed interpretation in the current room', async ctx => {
  const { participant, family, room, review, connect, member, advance } = await paired(ctx, async () => success())
  const delivery = snapshot(family)
  const text = { ...at(room), questionId: review.questionId, revision: 1, draftVersion: 1,
    language: review.language, text: review.text }
  expect(await participant.emitWithAck('send', text)).toBe(true)
  const originalId = (await delivery).replies[0]!.sendId
  const started = snapshot(family)
  await family.emitWithAck('input', { ...at(room), type: 'inputStarted' })
  const input = (await started).room
  const ask = { ...at(input), originalId, language: 'en-IN', text: 'You mean Monday after lunch?' } as const
  expect(await participant.timeout(700).emitWithAck('understand', ask).catch(() => null)).toBe(false)
  expect(await family.emitWithAck('understand', { ...ask, originalId: room.roomId })).toBe(false)
  const sent = snapshot(family)
  expect(await family.emitWithAck('understand', ask)).toBe(true)
  const view = await sent
  expect(view.checks).toHaveLength(1)
  expect(view.checks[0]).toMatchObject({ originalId, text: ask.text, confirmed: false, moment: false })
  expect(await family.emitWithAck('understand', ask)).toBe(false)
  const answer = { ...at(view.room), checkId: view.checks[0]!.id, action: 'confirm', afterMoment: false } as const
  expect(await family.emitWithAck('respond', answer)).toBe(false)
  expect(await participant.emitWithAck('respond', { ...answer, checkId: originalId })).toBe(false)
  const other = await paired(ctx, async () => success())
  expect(await other.participant.emitWithAck('respond', { ...answer, ...at(other.room) })).toBe(false)
  const moment = snapshot(family)
  expect(await participant.emitWithAck('respond', { ...answer, action: 'moment' })).toBe(true)
  expect((await moment).checks[0]).toMatchObject({ moment: true, confirmed: false })
  expect(await participant.emitWithAck('respond', answer)).toBe(false)
  const away = new Promise<void>(resolve => participant.on('snapshot', view => {
    if (!view.paired) resolve()
  }))
  family.disconnect()
  await away
  const resumed = connect(member.session)
  const again = await snapshot(resumed)
  expect(again.checks[0]).toMatchObject({ id: answer.checkId, confirmed: false, moment: true })
  const stale = { ...answer, afterMoment: true }
  expect(await participant.emitWithAck('respond', stale)).toBe(false)
  const now = { ...stale, ...at(again.room) }
  const final = snapshot(resumed)
  expect(await participant.emitWithAck('respond', now)).toBe(true)
  expect((await final).checks[0]?.confirmed).toBe(true)
  expect(await participant.emitWithAck('respond', now)).toBe(false)
  const expired = ended(participant)
  advance(roomLifetime)
  participant.emit('respond', now, () => {})
  expect(await expired).toBe('expired')
})

const ownerAuth = 'Bearer ' + 'a'.repeat(64)
async function authorizeRoom(ctx: TestContext) {
  const send = vi.fn<typeof fetch>(async () => Response.json({ source_language_code: 'hi-IN', translated_text: 'నేను రేపు వస్తున్నాను.' }))
  const server = await setup(ctx, send, undefined, undefined, true)
  const { participant, invite, access, initial, post, operator } = server
  expect(initial.canInviteLive).toBe(true)
  expect(operator('status')).toBe('Practice only')
  const body = { session: access.session, invite }
  const prepare = (authorization: string, origin?: string) => post('live/invite', body, origin, authorization)
  for (const bad of ['', 'Bearer ' + invite, 'Bearer ' + 'e'.repeat(64)]) expect((await prepare(bad)).status).toBe(403)
  expect((await prepare(ownerAuth, 'https://untrusted.example')).status).toBe(403)
  const pending = snapshot(participant)
  expect((await prepare(ownerAuth)).status).toBe(204)
  const view = await pending
  expect(view.pendingLive?.expiresAt).toBe(inviteLifetime)
  expect(view.live).toBe(false)
  expect((await prepare(ownerAuth)).status).toBe(403)
  expect((await post('join', { invite, playback: true })).status).toBe(410)
  return { ...server, liveToken: view.invite!.token, send }
}

async function liveRoom(ctx: TestContext) {
  const server = await authorizeRoom(ctx)
  const { liveToken: invite, post, connect, participant } = server
  const body = { invite, playback: true }
  const grant = await (await post('join', body)).json()
  const family = connect(grant.session)
  const view = await snapshot(family)
  const code = view.pendingLive!.code!
  const event = { code, verified: true } as const
  expect(code).toMatch(/^\d{6}$/)
  expect(view.live).toBe(false)
  expect((await post('join', body)).status).toBe(410)
  expect(await family.emitWithAck('activateLive', event)).toBe(false)
  expect(await participant.emitWithAck('activateLive', { code: '000000', verified: true })).toBe(false)
  const familyState = snapshot(family)
  const ownerState = snapshot(participant)
  expect(await participant.emitWithAck('activateLive', event)).toBe(true)
  const owner = await ownerState
  const listener = await familyState
  expect(owner.live && listener.live).toBe(true)
  expect(owner.usage?.attempts).toBe(0)
  expect(listener.usage).toBeUndefined()
  expect(owner.recognition).toBeUndefined()
  expect(listener.recognition).toBeTruthy()
  expect(listener.translation?.allowed).toBe(false)
  expect(listener.ideas?.allowed).toBe(false)
  expect(owner.personal).toBeUndefined()
  expect(owner.operatorCode).toBeNull()
  expect(JSON.stringify([owner, listener])).not.toMatch(/fixture|a{64}/)
  expect(await participant.emitWithAck('activateLive', event)).toBe(false)
  return { ...server, event, family, listener, owner, familySession: grant.session as string }
}

test('hosted owner check, single-use invite, role-specific permissions and stale duplicate spend prevention', async ctx => {
  const { participant, listener, family, send, event } = await liveRoom(ctx)
  const allowed = snapshot(participant)
  await family.emitWithAck('allowTranslation', { grant: listener.translation!.grant, allowed: true })
  const { translation } = await allowed
  const began = snapshot(participant)
  await family.emitWithAck('input', { ...at(listener.room), type: 'inputStarted' })
  const started = await began
  const asked = snapshot(participant)
  await family.emitWithAck('input', { ...at(started.room), type: 'confirmed', text: 'मैं कल आ रही हूँ।', language: 'hi-IN' })
  const { room } = await asked
  const question = room.questions[0]!
  const reading = { ...at(room), questionId: question.id, revision: question.revision,
    grant: translation!.grant, target: 'te-IN', purpose: 'reading', attempt: 1 } as const
  expect(await family.emitWithAck('translate', reading)).toBeNull()
  expect(await participant.emitWithAck('translate', reading)).toBe('నేను రేపు వస్తున్నాను.')
  expect(await participant.emitWithAck('translate', reading)).toBeNull()
  expect(await participant.emitWithAck('replay', question.id)).toBe(false)
  expect(await family.emitWithAck('replay', question.id)).toBe(false)
  expect(await family.emitWithAck('stopLive')).toBe(true)
  expect(await participant.emitWithAck('translate', { ...reading, attempt: 2 })).toBeNull()
  expect(await participant.emitWithAck('activateLive', event)).toBe(false)
  expect(send).toHaveBeenCalledTimes(1)
})

test('hosted expiry and a declined invite fail closed without provider access', async ctx => {
  const first = await authorizeRoom(ctx)
  first.advance(inviteLifetime)
  expect((await first.post('join', { invite: first.liveToken, playback: true })).status).toBe(410)
  const other = await authorizeRoom(ctx)
  const family = other.connect((await (await other.post('join', { invite: other.liveToken })).json()).session)
  const view = await snapshot(family)
  expect(view.pendingLive).toBeUndefined()
  expect(view.live).toBe(false)
  const live = await liveRoom(ctx)
  live.advance(liveLifetime)
  const off = snapshot(live.family)
  expect(await live.participant.emitWithAck('activateLive', live.event)).toBe(false)
  expect((await off).live).toBe(false)
  live.advance(roomLifetime)
  const closed = ended(live.family)
  await live.post('rooms', {})
  expect(await closed).toBe('expired')
  for (const server of [first, other, live]) expect(server.send).not.toHaveBeenCalled()
})

test('a disconnected or restarted hosted room cannot restore an invitation, session or authorization', async ctx => {
  const live = await liveRoom(ctx)
  const offline = snapshot(live.participant)
  live.family.disconnect()
  expect((await offline).live).toBe(false)
  const resumed = await snapshot(live.connect(live.familySession))
  expect(resumed.recognition).toBeUndefined()
  expect(await live.participant.emitWithAck('activateLive', live.event)).toBe(false)
  const fresh = await setup(ctx, live.send, undefined, undefined, true)
  expect(await ended(fresh.connect(live.access.session))).toBe('expired')
  expect(await ended(fresh.connect(live.familySession))).toBe('expired')
  expect((await fresh.post('join', { invite: live.liveToken })).status).toBe(410)
  expect(await fresh.participant.emitWithAck('activateLive', live.event)).toBe(false)
  expect((await fresh.post('live/invite', { session: fresh.access.session, invite: fresh.invite })).status).toBe(403)
  expect(fresh.initial.live).toBe(false)
  expect(live.send).not.toHaveBeenCalled()
})

test('public voice requires the current paired seat and isolates audio and transcripts even with a known note ID', async ctx => {
  const send = vi.fn<typeof fetch>(async () => Response.json({ transcript: 'One red pot', language_code: 'en-IN' }))
  const { post, participant, connect, initial, origin } = await setup(ctx, send, undefined, undefined, true, true)
  async function pair(p: Client, start: Snapshot) {
    const access: Access = await (await post('join', { invite: start.invite!.token })).json()
    const family = connect(access.session)
    const before = await snapshot(family)
    const accepted = snapshot(family)
    expect(await p.emitWithAck('guestConsent', { grant: start.guest!.grant, allowed: true })).toBe(true)
    await accepted
    const active = snapshot(p)
    const other = snapshot(family)
    expect(await family.emitWithAck('guestConsent', { grant: before.guest!.grant, allowed: true })).toBe(true)
    const auth = async (view: Promise<Snapshot>) => 'Bearer ' + (await view).guest!.grant
    return { family, room: before.room, first: await auth(active), second: await auth(other) }
  }
  const a = await pair(participant, initial)
  const access: Access = await (await post('rooms', {})).json()
  const p2 = connect(access.session)
  const b = await pair(p2, await snapshot(p2))
  const writing = snapshot(participant)
  await a.family.emitWithAck('input', { type: 'inputStarted', ...at(a.room) })
  const input = (await writing).room
  const clip = questionWave(new Float32Array(4000).fill(.1))
  const upload = (auth: string, body = clip) => fetch(origin + '/api/voice', {
    method: 'POST', body, headers: { origin, authorization: auth, 'content-type': 'audio/wav',
      'X-Voice': JSON.stringify({ op: 'send', ...at(input), language: 'en-IN', auto: true, attempt: 1, process: true }) },
  })
  expect((await upload('Bearer ' + initial.guest!.grant)).status).toBe(403)
  expect((await upload(b.second)).status).toBe(409)
  expect((await upload(a.second, new Uint8Array(maxQuestionBytes + 1))).status).toBe(400)
  const received = snapshot(participant)
  expect((await upload(a.second)).status).toBe(204)
  const view = await received
  const room = view.room
  expect(room.questions.length).toBe(1)
  const id = room.questions[0]!.note!.id
  expect(JSON.stringify(view)).not.toContain('wav')
  expect((await upload(a.second)).status).toBe(409)
  const read = { op: 'read', ...at(room), id, attempt: 2 }
  expect((await post('voice', read)).status).toBe(403)
  expect((await post('voice', read, 'https://elsewhere.invalid', a.first)).status).toBe(403)
  expect((await post('voice', read, origin, b.first)).status).toBe(409)
  expect((await post('voice', { ...read, ...at(b.room) }, origin, b.first)).status).toBe(404)
  const played = await post('voice', read, origin, a.first)
  expect(played.headers.get('cache-control')).toBe('no-store')
  expect(new Uint8Array(await played.arrayBuffer())).toEqual(clip)
  const process = { ...read, op: 'process', consent: true }
  const denied = await post('voice', { ...process, consent: false }, origin, a.first)
  expect(denied.status).toBe(400)
  expect(denied.headers.get('X-Wapas-Issue')).toBe('consent')
  const unsupported = await post('voice', { ...process, source: 'invalid' }, origin, a.first)
  expect(unsupported.headers.get('X-Wapas-Issue')).toBe('language')
  const forged = await post('voice', { ...process, gender: 'Male' }, origin, a.first)
  expect(forged.headers.get('X-Wapas-Issue')).toBe('validation')
  expect((await post('voice', process, origin, a.second)).status).toBe(503)
  expect(send).not.toHaveBeenCalled()
  expect(await (await post('voice', process, origin, a.first)).json()).toEqual({ transcript: 'One red pot', language: 'en-IN' })
  expect((await post('voice', { ...process, ...at(b.room) }, origin, b.first)).status).toBe(503)
  expect((await post('voice', { ...process, attempt: 3 }, origin, a.first)).status).toBe(200)
  expect(send).toHaveBeenCalledTimes(1)
  const stopped = snapshot(participant)
  expect(await participant.emitWithAck('stopLive')).toBe(true)
  const current = await stopped
  expect(JSON.stringify(current)).not.toContain('One red pot')
  expect((await post('voice', read, origin, a.first)).status).toBe(403)
  const fresh = 'Bearer ' + current.guest!.grant
  expect((await post('voice', read, origin, fresh)).status).toBe(200)
  expect((await post('voice', process, origin, fresh)).status).toBe(429)
  expect(await participant.emitWithAck('command', 'end')).toBe(true)
  expect((await post('voice', read, origin, fresh)).status).toBe(403)
})
