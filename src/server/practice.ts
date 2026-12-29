import { randomBytes, randomInt, randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import type { Server as HttpServer } from 'node:http'
import express, { type Express, type ErrorRequestHandler } from 'express'
import { Server, type Socket } from 'socket.io'
import { z } from 'zod'
import { languages } from '../languages.ts'
import type { ClientEvents, Invite, Role, ServerEvents, TranslationPermission } from '../protocol.ts'
import { originalFor } from '../protocol.ts'
import { maxText, messageIdPattern, type Target } from '../room.ts'
import { maxQuestionBytes } from '../question-audio.ts'
import { RoomGuard, roomLifetime } from './guard.ts'
import { sameOrigin, type Site } from './hosting.ts'
import type { Gateway } from './gateway.ts'
import type { HostedLive } from './hosted-live.ts'
import { Report } from './diagnostics.ts'
import { voiceApi } from './voice-api.ts'
import type { GuestRoom, PublicLive } from './public-live.ts'
import { Speech } from './speech.ts'
import { Ideas } from './ideas.ts'

const stamp = { roomId: z.uuid(), generation: z.int().nonnegative() }
const text = z.string().max(maxText).refine(s => !!s.trim())
const language = z.enum(languages.map(l => l.code))
const revision = z.int().positive()
const input = z.discriminatedUnion('type', [
  z.strictObject({ ...stamp, type: z.literal('inputStarted') }),
  z.strictObject({ ...stamp, type: z.literal('inputCancelled') }),
  z.strictObject({ ...stamp, type: z.literal('confirmed'), text, language }),
  z.strictObject({ ...stamp, type: z.literal('corrected'), id: z.uuid(), revision, text, language }),
])
const question = { questionId: z.uuid(), revision }
const interpretation = z.strictObject({ ...stamp, originalId: z.uuid(), text, language })
const responseChoice = z.strictObject({ ...stamp, checkId: z.uuid(), afterMoment: z.boolean(),
  action: z.enum(['confirm', 'moment']) })
const permission = z.strictObject({ grant: z.uuid(), allowed: z.boolean() })
const ideaAttempt = z.strictObject({ grant: z.uuid(), attempt: z.int().positive() })
const ideaRequest = ideaAttempt.extend({ ...stamp, ...question, language })
const translation = ideaAttempt.extend({ ...stamp, target: language })
const outgoing = translation.extend({ purpose: z.literal('spoken'), source: language, input: text, gender: z.enum(['Male', 'Female']).optional() })
const independent = { kind: z.literal('message'), messageId: z.string().regex(messageIdPattern) }
const clarification = { ...independent, kind: z.literal('clarification'), originalId: z.uuid(), checkId: z.uuid().optional() }
const translationRequest = z.union([
  translation.extend({ purpose: z.literal('interpretation'), checkId: z.uuid() }),
  translation.extend({ ...question, purpose: z.literal('reading') }),
  translation.extend({ ...clarification, purpose: z.literal('reading') }),
  outgoing.extend(question),
  outgoing.extend(independent),
  outgoing.extend(clarification),
])
const hold = z.strictObject({ ...stamp, ...question, version: z.int().nonnegative(), active: z.boolean() })
const common = { ...stamp, draftVersion: z.int().nonnegative(), language, text }
const answer = z.strictObject({ ...common, ...question, interim: z.boolean().default(false) })
const standalone = z.strictObject({ ...common, interim: z.literal(false).default(false) })
const message = standalone.extend(independent)
const clarify = standalone.extend(clarification)
const voice = { voice: z.string().max(48), preview: z.boolean().optional(), grant: z.uuid().optional() }
const send = z.union([answer, message, clarify])
const speak = z.union([answer.extend(voice), message.extend(voice), clarify.extend(voice)])
const personal = z.discriminatedUnion('action', [
  z.strictObject({ grant: z.uuid(), action: z.literal('consent'), ownVoice: z.literal(true) }),
  z.strictObject({ grant: z.uuid(), action: z.enum(['revoke', 'stock']) }),
  z.strictObject({ grant: z.uuid(), action: z.literal('accept'), sendId: z.uuid() }),
  z.strictObject({ grant: z.uuid(), action: z.literal('select'), language }),
])

const token = () => randomBytes(32).toString('base64url')
const credential = z.string().regex(/^[a-zA-Z0-9_-]{43}$/)
export const inviteLifetime = 5 * 60 * 1000
type Peer = Socket<ClientEvents, ServerEvents>
type Seat = { session: string; socket: Peer | null }
export type Conversation = {
  participant: Seat
  family: Seat | null
  invite: Invite | null
  expiresAt: number
  guard: RoomGuard
  guest?: GuestRoom
  hosted?: {
    pending?: { expiresAt: number; code?: string }
    active?: { meter: Gateway; expiresAt: number }
  }
  optIn: boolean
  code: string | null
  speech: Speech | null
  ideas: Ideas | null
  translation: { permission: TranslationPermission; last: number; job: AbortController | null } | null
}

function cancelTranslation(c: Conversation) {
  if (!c.translation) return
  c.translation.job?.abort()
  c.translation.job = null
}

function publish(c: Conversation) {
  const room = c.guard.room
  if (room.closed) return
  const owner = c.speech?.personal
  const active = c.hosted?.active
  const usage = active?.meter.status
  const shared = {
    ...(c.hosted?.pending && { pendingLive: c.hosted.pending }),
    ...(active && { liveUntil: active.expiresAt }),
    room, paired: !!(c.participant.socket && c.family?.socket), joined: !!c.family, replies: c.guard.replies,
    holding: c.guard.holding, holdVersion: c.guard.holdVersion, checks: c.guard.checks,
    ...(c.ideas && { ideas: c.ideas.permission }),
    ...(c.translation && { translation: c.translation.permission }),
    live: !!c.speech?.live, playing: !!c.speech?.playing,
    ...(c.speech?.playingId && { playingId: c.speech.playingId }),
    voiceMode: owner?.mode ?? 'stock' as const,
  }
  c.participant.socket?.emit('snapshot', { ...shared, role: 'participant', invite: c.invite, operatorCode: c.code,
    ...(c.guest && { guest: c.guest.view('participant') }),
    ...(usage && { usage: { attempts: usage.attempts, reserved: usage.reserved } }),
    ...(c.hosted && !c.family && !c.hosted.pending && c.invite && { canInviteLive: true }),
    ...(owner && { personal: owner.view() }) })
  const recognition = c.speech?.recognition
  c.family?.socket?.emit('snapshot', { ...shared, role: 'family', invite: null, operatorCode: null,
    ...(c.guest && { guest: c.guest.view('family') }),
    ...(c.speech?.replayId && { replayId: c.speech.replayId }),
    ...(recognition && { recognition }) })
}

export function practice(app: Express, http: HttpServer, now = Date.now, gateway?: Gateway, site?: Site,
  readReference?: () => Buffer, recording = false, hosted?: HostedLive, guests?: PublicLive) {
  const rooms = new Set<Conversation>()
  let personalUsed = false
  if ((site?.origin || hosted || guests) && (gateway || readReference || recording)) throw new Error('A hosted room cannot use the terminal operator or a personal reference')
  const io = new Server<ClientEvents, ServerEvents>(http, {
    serveClient: false, maxHttpBufferSize: 16_384, transports: ['websocket'],
    // A phone losing connectivity can leave the TCP connection half-open.
    pingInterval: 3000, pingTimeout: 5000,
    allowRequest: (req, done) => done(null, sameOrigin(req, site)),
  })

  function interrupt(c: Conversation) {
    c.ideas?.cancel()
    cancelTranslation(c)
    c.speech?.cancel()
    c.guest?.store.interrupt()
  }

  function disable(c: Conversation) {
    c.guest?.pause()
    if (c.hosted?.pending) {
      delete c.hosted.pending
      c.invite = null
    }
    if (!c.speech) return
    c.ideas?.cancel()
    c.ideas = null
    cancelTranslation(c)
    c.translation = null
    c.speech.personal?.revoke()
    c.speech.cancel()
    c.speech = null
    if (c.hosted?.active) {
      c.hosted.active.meter.disable()
      delete c.hosted.active
    } else gateway?.disable()
  }

  function update(c: Conversation) {
    if (c.speech && !c.speech.live) disable(c)
    if (gateway && !gateway.depleted && c.optIn && c.participant.socket && c.family?.socket && !c.speech) {
      c.code ??= randomBytes(6).toString('hex')
    } else c.code = null
    publish(c)
  }

  // This function is handed to the loopback server's terminal only.
  function operator(input: string) {
    const line = input.trim()
    if (!line) return ''
    sweep()
    if (!gateway) return 'Practice only'
    const active = [...rooms].find(c => c.speech)
    if (line === 'off') {
      if (active) {
        disable(active)
        update(active)
      }
      return 'Practice'
    }
    if (line === 'status') {
      const { attempts, reserved, bytes } = gateway.status
      const { prism, drafts, accepted, neutral, unavailable } = gateway.diagnostics
      return [active ? 'Live' : 'Practice', attempts + '/5 attempts', bytes + ' bytes',
        reserved + '/5 credits reserved (estimate)', 'Prism ' + prism, '105B ' + drafts,
        'validated ' + accepted, 'neutral ' + neutral, 'unavailable ' + unavailable].join(' · ')
    }
    const own = /^personal\s+([0-9a-f]{12})\s+(verified-5)\s+own-voice$/.exec(line)
    if (own && (!readReference || personalUsed)) return 'Unavailable · Personal voice is disabled or already used.'
    const listen = /^listen\s+([0-9a-f]{12})\s+(verified-5)$/.exec(line)
    const ideas = /^ideas\s+([0-9a-f]{12})\s+(verified-5)$/.exec(line)
    const translate = /^translate\s+([0-9a-f]{12})\s+(verified-5)$/.exec(line)
    // Only the local recorder opts in. All steps use one room, one grant
    // and the same gateway allowance. Family permissions remain independent.
    const demo = recording && !readReference ? /^demo\s+([0-9a-f]{12})\s+(verified-5)$/.exec(line) : null
    const match = demo ?? own ?? listen ?? ideas ?? translate ?? /^live\s+([0-9a-f]{12})\s+(verified-5)$/.exec(line)
    if (!match) return 'Unavailable · Use status, off, live <code> verified-5, ideas <code> verified-5, translate <code> verified-5 or listen <code> verified-5 after checking Indus.'
    if (active) return 'Unavailable · Live is already active. Type off to stop.'
    if (gateway.depleted) return 'Unavailable · Local test limit reached. Check status and Indus.'
    if (gateway.busy) return 'Unavailable · Waiting for the previous request to stop.'
    const c = [...rooms].find(r => r.code === match[1])
    if (!c || !c.optIn || !c.participant.socket?.connected || !c.family?.socket?.connected) {
      return 'Unavailable · Connect both people with family playback allowed. Use the current code from the participant screen.'
    }
    if (!gateway.enable(c.guard.room.roomId, match[2]!)) {
      return 'Unavailable · Cannot load SARVAM_API_KEY. Check the server environment or the project’s .env.local in development.'
    }
    if (own) personalUsed = true
    if (ideas || demo) c.ideas = new Ideas(gateway, c.guard)
    if (translate || demo) c.translation = { permission: { grant: randomUUID(), allowed: false }, last: 0, job: null }
    c.speech = new Speech(c, gateway, now, () => update(c), own ? readReference : undefined, !!listen || !!demo)
    update(c)
    return 'Live · up to 5 minutes · off to stop'
  }

  function close(c: Conversation, reason: 'expired' | 'ended' | 'left') {
    if (!rooms.delete(c)) return
    disable(c)
    c.guest?.store.close()
    c.guard.change({ type: 'closed' })
    c.invite = null
    for (const seat of [c.participant, c.family]) {
      if (!seat) continue
      const socket = seat.socket
      seat.session = ''
      seat.socket = null
      socket?.emit('ended', reason)
      socket?.disconnect(true)
    }
  }

  function sweep() {
    for (const c of rooms) {
      if (c.expiresAt <= now() || c.guard.room.closed) close(c, 'expired')
      else if (c.hosted?.pending && c.hosted.pending.expiresAt <= now()) {
        disable(c)
        publish(c)
      } else if (c.speech) {
        if (c.speech.sweep() || !c.speech.live) update(c)
      } else if (c.invite && c.invite.expiresAt <= now()) {
        c.invite = null
        publish(c)
      }
    }
  }
  const timer = setInterval(sweep, 1000)
  timer.unref()
  http.once('close', () => {
    clearInterval(timer)
    for (const c of rooms) close(c, 'ended')
  })

  function issue(expiresAt: number): Invite {
    return { token: token(), expiresAt: Math.min(expiresAt, now() + inviteLifetime) }
  }

  voiceApi(app, rooms, site, sweep, update, interrupt)
  // A public deployment advertises only the UI mode in the entry document.
  // The offline Practice story never needs a capabilities request.
  if (guests) app.get(['/', '/index.html'], async (_req, res) => {
    const html = await readFile('dist/client/index.html', 'utf8')
    res.set('Cache-Control', 'no-store').type('html').send(html.replace('<html ', '<html data-guest="true" '))
  })
  // Keep the socket's 16 KiB limit and the JSON API's 1 KiB limit intact.
  // Authenticate this one binary route before accepting any audio into memory.
  const audio = express.raw({ type: 'audio/wav', limit: maxQuestionBytes, inflate: false })
  app.post('/api/transcribe', (req, res) => {
    res.set('Cache-Control', 'no-store')
    sweep()
    const report = new Report()
    const c = [...rooms].find(r => r.speech?.recognition &&
      req.headers.authorization === 'Bearer ' + r.speech.recognition)
    const speech = c?.speech
    const generation = Number(req.get('X-Generation'))
    const attempt = Number(req.get('X-Attempt'))
    const code = language.or(z.literal('unknown')).safeParse(req.get('X-Language'))
    if (!sameOrigin(req, site) || !c || !speech?.live) return report.reject(res, 403, 'consent')
    if (!c.guard.room.input || c.guard.room.roomId !== req.get('X-Room') ||
        c.guard.room.generation !== generation) return report.reject(res, 403, 'stale')
    if (!code.success) return report.reject(res, 403, 'language')
    if (!Number.isSafeInteger(attempt) || attempt < 1 || !req.is('audio/wav')) {
      return report.reject(res, 403, 'validation')
    }
    const guest = c.guest
    if (guest) {
      if (guest.uploading.family) return report.reject(res, 429, 'busy')
      if (!guest.transfer.family() || !guest.allow.family()) return report.reject(res, 429, 'rate')
      guest.uploading.family = true
    }
    const abort = new AbortController()
    res.once('close', () => abort.abort())
    audio(req, res, async err => {
      if (guest) guest.uploading.family = false
      const bytes: unknown = req.body
      req.body = undefined
      sweep()
      if (err || !Buffer.isBuffer(bytes) || c.speech !== speech || abort.signal.aborted) {
        if (Buffer.isBuffer(bytes)) bytes.fill(0)
        return report.reject(res, 400, err ? 'validation' : 'stale')
      }
      const transcript = await speech.recognize(generation, attempt, code.data, bytes, abort, report)
      if (!res.destroyed) {
        if (transcript) res.json(typeof transcript === 'string' ? { transcript } : transcript)
        else report.reject(res, 503)
      }
      if (c.speech === speech) update(c)
    })
  })

  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if ((req.headers.origin !== undefined || req.method === 'POST') && !sameOrigin(req, site)) {
      return void res.sendStatus(403)
    }
    if (req.method === 'POST' && !req.is('json')) {
      return void res.sendStatus(403)
    }
    sweep()
    next()
  }, express.json({ limit: '1kb' }))

  app.get('/api/health', (_req, res) => { res.json({ mode: 'practice' }) })
  app.post('/api/rooms', (req, res) => {
    if (!z.strictObject({}).safeParse(req.body).success) return void res.sendStatus(400)
    if (rooms.size >= 32) return void res.sendStatus(503)
    const expiresAt = now() + roomLifetime
    const participant = { session: token(), socket: null }
    const guard = new RoomGuard(now)
    rooms.add({
      ...(guests && { guest: guests(guard.room.roomId, expiresAt) }),
      guard, participant, family: null, invite: issue(expiresAt), expiresAt,
      ...(hosted && { hosted: {} }),
      optIn: false, code: null, speech: null, ideas: null, translation: null,
    })
    res.status(201).json({ session: participant.session, expiresAt })
  })
  // Exchange the unused Practice invitation. The owner token never enters
  // room state. Only the connected creator can complete this on their socket.
  app.post('/api/live/invite', (req, res) => {
    const parsed = z.strictObject({ session: credential, invite: credential }).safeParse(req.body)
    const c = parsed.success && [...rooms].find(r => r.participant.session === parsed.data.session &&
      r.invite?.token === parsed.data.invite)
    if (!hosted || !c || !c.hosted || !c.participant.socket?.connected || c.family ||
        !hosted.authorize(req.headers.authorization) ||
        [...rooms].some(r => r.hosted?.pending || r.hosted?.active)) return void res.sendStatus(403)
    c.invite = issue(c.expiresAt)
    delete c.guest
    c.hosted.pending = { expiresAt: c.invite.expiresAt }
    publish(c)
    res.sendStatus(204)
  })
  app.post('/api/join', (req, res) => {
    const parsed = z.strictObject({ invite: credential, playback: z.boolean().default(false) }).safeParse(req.body)
    const c = parsed.success && [...rooms].find(x => x.invite?.token === parsed.data.invite)
    if (!c || !c.invite || c.family || c.invite.expiresAt <= now()) return void res.sendStatus(410)
    // Consume synchronously, before replying or notifying the participant.
    c.invite = null
    c.optIn = parsed.data.playback
    if (c.hosted?.pending) {
      if (c.optIn && c.participant.socket?.connected) c.hosted.pending.code = String(randomInt(100000, 1000000))
      else disable(c)
    }
    c.family = { session: token(), socket: null }
    publish(c)
    res.json({ session: c.family.session, expiresAt: c.expiresAt })
  })
  const badRequest: ErrorRequestHandler = (_err, _req, res, next) => {
    if (res.headersSent) return next()
    res.sendStatus(400)
  }
  app.use('/api', badRequest)

  io.on('connection', socket => {
    sweep()
    const auth = z.strictObject({ session: credential }).safeParse(socket.handshake.auth)
    socket.handshake.auth = {}
    const c = auth.success && [...rooms].find(r =>
      r.participant.session === auth.data.session || r.family?.session === auth.data.session)
    if (!c || !auth.success) {
      socket.emit('ended', 'expired')
      return void socket.disconnect(true)
    }
    const role: Role = c.participant.session === auth.data.session ? 'participant' : 'family'
    const seat = c[role]
    if (!seat || seat.socket) return void socket.disconnect(true)
    seat.socket = socket
    const { guard } = c
    const active = () => {
      sweep()
      return rooms.has(c) && seat?.socket === socket
    }
    socket.on('disconnect', () => {
      if (seat.socket !== socket) return
      disable(c)
      seat.socket = null
      guard.change({ type: 'interrupted' })
      update(c)
    })
    socket.on('guestConsent', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const parsed = permission.safeParse(raw)
      const guest = c.guest
      if (!guest || !parsed.success || guest.access[role] !== parsed.data.grant ||
          !c.family?.socket?.connected || !c.participant.socket?.connected) return ack(false)
      if (!parsed.data.allowed) disable(c)
      else if (c.speech || guard.room.input) return ack(false)
      else if (guest.accept(role)) {
        c.optIn = true
        c.ideas = new Ideas(guest.meter, guard)
        c.translation = { permission: { grant: randomUUID(), allowed: true }, last: 0, job: null }
        c.speech = new Speech(c, guest.meter, now, () => update(c), undefined, true)
      }
      update(c)
      ack(true)
    })
    socket.on('activateLive', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const parsed = z.strictObject({ code: z.string().regex(/^\d{6}$/), verified: z.literal(true) }).safeParse(raw)
      const pending = c.hosted?.pending
      if (!hosted || !c.hosted || !pending?.code || !c.optIn || !parsed.success ||
          parsed.data.code !== pending.code || role !== 'participant' || c.speech ||
          !c.family?.socket?.connected || guard.room.input || pending.expiresAt <= now()) return ack(false)
      const grant = hosted.activate(guard.room.roomId, c.expiresAt)
      if (!grant) return ack(false)
      delete c.hosted.pending
      c.hosted.active = grant
      c.ideas = new Ideas(grant.meter, guard)
      c.translation = { permission: { grant: randomUUID(), allowed: false }, last: 0, job: null }
      c.speech = new Speech(c, grant.meter, now, () => update(c), undefined, true)
      update(c)
      ack(true)
    })
    socket.on('stopLive', ack => {
      if (typeof ack !== 'function' || !active()) return
      if (!c.guest && !c.hosted?.active && !c.hosted?.pending) return ack(false)
      disable(c)
      update(c)
      ack(true)
    })
    socket.on('understand', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const parsed = interpretation.safeParse(raw)
      if (role !== 'family' || !c.participant.socket?.connected || !parsed.success ||
          !guard.understand(parsed.data)) return ack(false)
      interrupt(c)
      ack(true)
      update(c)
    })
    socket.on('respond', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const parsed = responseChoice.safeParse(raw)
      if (role !== 'participant' || !c.family?.socket?.connected || !parsed.success ||
          !guard.respond(parsed.data)) return ack(false)
      ack(true)
      publish(c)
    })
    socket.on('input', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const event = input.safeParse(raw)
      if (role !== 'family' || !event.success || !c.participant.socket) return ack(false)
      const before = guard.room
      guard.change(event.data)
      if (guard.room !== before) interrupt(c)
      ack(guard.room !== before)
      update(c)
    })
    const canAnswer = (review: Target) =>
      role === 'participant' && c.family?.socket?.connected && guard.canAnswer(review)
    socket.on('allowTranslation', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const result = permission.safeParse(raw)
      const lease = c.translation
      if (role !== 'family' || !lease || !result.success || result.data.grant !== lease.permission.grant ||
          result.data.allowed === lease.permission.allowed) return ack(false)
      cancelTranslation(c)
      lease.permission = { grant: randomUUID(), allowed: result.data.allowed }
      publish(c)
      ack(true)
    })
    socket.on('cancelTranslation', raw => {
      if (role !== 'participant' || !active()) return
      const parsed = ideaAttempt.safeParse(raw)
      if (parsed.success && c.translation?.permission.grant === parsed.data.grant &&
          c.translation.last === parsed.data.attempt) cancelTranslation(c)
    })
    socket.on('translate', async (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const parsed = translationRequest.safeParse(raw)
      const lease = c.translation
      const room = guard.room
      const provider = c.guest?.meter ?? c.hosted?.active?.meter ?? gateway
      if (!provider || !lease || lease.job || !c.speech?.live || c.speech.playing || !parsed.success ||
          room.closed || room.input || role !== 'participant' || !c.family?.socket?.connected) return ack(null)
      const event = parsed.data
      if (event.purpose !== 'interpretation' && !canAnswer(event)) return ack(null)
      if (room.roomId !== event.roomId || room.generation !== event.generation ||
          event.grant !== lease.permission.grant || event.attempt <= lease.last) return ack(null)
      // Read the confirmed question as delivered, even if the family later corrected it.
      const original = 'kind' in event && event.kind === 'clarification' && originalFor(guard.replies, event.originalId)
      const q = original && original.kind === 'reply' ? original.source
        : 'questionId' in event && room.questions.find(q => q.id === event.questionId && q.revision === event.revision)
      if (!q && !('kind' in event) && event.purpose !== 'interpretation') return ack(null)
      const source = event.purpose === 'interpretation' ? guard.pendingCheck(event.checkId) : q
      // Only sent family words with explicit translation permission can be read.
      // For a participant's own draft the request itself is the opt-in.
      if (event.purpose === 'reading' && q && q.note && !q.note.speaker) return ack(null)
      const words = event.purpose !== 'spoken'
        ? source && lease.permission.allowed && { input: source.text, source: source.language }
        : { input: event.input, source: event.source, ...(event.gender && { gender: event.gender }) }
      if (!words || words.source === event.target || (c.guest && !c.guest.allow.participant())) return ack(null)
      const job = new AbortController()
      lease.job = job
      lease.last = event.attempt
      const result = await provider.translate(room.roomId, { ...words, target: event.target }, job.signal)
      const valid = active() && c.translation === lease && lease.job === job && guard.room === room && c.speech?.live &&
        (event.purpose !== 'interpretation' || !!guard.pendingCheck(event.checkId))
      if (lease.job === job) lease.job = null
      // This acknowledgement is private. Never put the words or a job in a snapshot.
      ack(valid ? result : null)
      if (c.speech && (c.hosted || !c.speech.live)) update(c)
    })
    socket.on('allowIdeas', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const result = permission.safeParse(raw)
      if (role !== 'family' || !result.success || !c.ideas?.allow(result.data)) return ack(false)
      publish(c)
      ack(true)
    })
    socket.on('ideas', async (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const result = ideaRequest.safeParse(raw)
      const ideas = c.ideas
      if (!ideas || !result.success || !canAnswer(result.data) || !c.speech?.live || c.speech.playing ||
          (c.guest && !c.guest.allow.participant())) {
        return ack({ status: 'unavailable' })
      }
      const response = await ideas.request(result.data)
      if (!active() || c.ideas !== ideas) return ack({ status: 'unavailable' })
      // Only this requesting socket receives ideas. Never publish a completion.
      ack(response)
      if (c.hosted || c.guest) update(c)
    })
    socket.on('cancelIdeas', raw => {
      if (role !== 'participant' || !active()) return
      const result = ideaAttempt.safeParse(raw)
      if (result.success) c.ideas?.cancel(result.data)
    })
    socket.on('hold', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const event = hold.safeParse(raw)
      if (role !== 'participant' || !event.success || !c.family?.socket?.connected ||
          (event.data.active && !canAnswer(event.data)) || !guard.changeHold(event.data)) return ack(false)
      publish(c)
      ack(true)
    })
    socket.on('send', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const parsed = send.safeParse(raw)
      if (!parsed.success || !canAnswer(parsed.data)) return ack(false)
      const { interim, ...review } = parsed.data
      const ticket = guard.sendText({ ...review, voice: 'text' })
      if (!ticket) return ack(false)
      interrupt(c)
      guard.delivered(ticket, interim)
      ack(true)
      update(c)
    })
    socket.on('personal', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const event = personal.safeParse(raw)
      if (role !== 'participant' || !c.speech?.personal || !event.success) return ack(false)
      const ok = c.speech.change(event.data)
      update(c)
      ack(ok)
    })
    socket.on('speak', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const parsed = speak.safeParse(raw)
      if (!c.speech || !parsed.success || !canAnswer(parsed.data) ||
          (c.guest && !c.guest.allow.participant())) return ack(false)
      c.guest?.store.interrupt()
      c.ideas?.cancel()
      cancelTranslation(c)
      void c.speech.speak(parsed.data, ack)
    })
    socket.on('cancelSpeech', version => {
      if (active() && role === 'participant' && Number.isSafeInteger(version)) {
        c.speech?.cancel(version)
        update(c)
      }
    })
    socket.on('stopPlayback', (id, ack) => {
      if (typeof ack !== 'function') return
      if (!active() || typeof id !== 'string' || c.speech?.playingId !== id) return ack(false)
      c.speech.finish()
      update(c)
      ack(true)
    })
    socket.on('replay', (id, ack) => {
      if (typeof ack === 'function') ack(active() && !!c.speech?.replay(role, id))
    })
    socket.on('play', async (id, ack) => {
      if (typeof ack !== 'function') return
      if (!active() || !c.speech) return ack(false)
      ack(await c.speech.play(role, id))
    })
    socket.on('playback', (id, state) => {
      if (active()) c.speech?.playback(role, id, state)
    })
    socket.on('command', (command, ack) => {
      if (typeof ack !== 'function' || !active()) return
      if (role === 'participant' && command === 'end') {
        ack(true)
        close(c, 'ended')
      } else if (role === 'family' && command === 'leave') {
        ack(true)
        close(c, 'left')
      } else if (role === 'participant' && !c.family && (command === 'invite' || command === 'revoke')) {
        if (c.hosted) disable(c)
        if (guests && !c.guest) c.guest = guests(guard.room.roomId, c.expiresAt)
        c.invite = command === 'invite' ? issue(c.expiresAt) : null
        ack(true)
        publish(c)
      } else ack(false)
    })
    update(c)
  })
  return { io, operator }
}
