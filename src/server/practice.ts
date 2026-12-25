import { randomBytes } from 'node:crypto'
import type { Server as HttpServer } from 'node:http'
import express, { type Express, type ErrorRequestHandler } from 'express'
import { Server, type Socket } from 'socket.io'
import { z } from 'zod'
import { languages } from '../languages.ts'
import type { ClientEvents, Invite, Reply, Role, ServerEvents } from '../protocol.ts'
import { maxText } from '../room.ts'
import { RoomGuard, roomLifetime } from './guard.ts'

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
const send = z.strictObject({
  ...stamp, questionId: z.uuid(), revision, draftVersion: z.int().nonnegative(), language, text,
  interim: z.boolean().default(false),
})

const token = () => randomBytes(32).toString('base64url')
const credential = z.string().regex(/^[a-zA-Z0-9_-]{43}$/)
export const inviteLifetime = 5 * 60 * 1000
type Peer = Socket<ClientEvents, ServerEvents>
type Seat = { session: string; socket: Peer | null }
type Conversation = {
  participant: Seat
  family: Seat | null
  invite: Invite | null
  expiresAt: number
  guard: RoomGuard
  replies: Reply[]
}

function publish(c: Conversation) {
  const room = c.guard.room
  if (room.closed) return
  const shared = { room, paired: !!(c.participant.socket && c.family?.socket), joined: !!c.family, replies: c.replies }
  c.participant.socket?.emit('snapshot', { ...shared, role: 'participant', invite: c.invite })
  c.family?.socket?.emit('snapshot', { ...shared, role: 'family', invite: null })
}

export function practice(app: Express, http: HttpServer, now = Date.now) {
  const rooms = new Set<Conversation>()
  const sameOrigin = (origin?: string, host?: string) => !!host && origin === 'http://' + host
  const io = new Server<ClientEvents, ServerEvents>(http, {
    serveClient: false, maxHttpBufferSize: 16_384, transports: ['websocket'],
    // A phone losing connectivity can leave the TCP connection half-open.
    pingInterval: 3000, pingTimeout: 5000,
    allowRequest: (req, done) => done(null, sameOrigin(req.headers.origin, req.headers.host)),
  })

  function close(c: Conversation, reason: 'expired' | 'ended' | 'left') {
    if (!rooms.delete(c)) return
    c.guard.change({ type: 'closed' })
    c.invite = null
    c.replies.length = 0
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
      else if (c.invite && c.invite.expiresAt <= now()) {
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

  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (req.method === 'POST' && (!sameOrigin(req.headers.origin, req.headers.host) || !req.is('json'))) {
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
    rooms.add({ guard: new RoomGuard(now), participant, family: null, invite: issue(expiresAt), expiresAt, replies: [] })
    res.status(201).json({ session: participant.session, expiresAt })
  })
  app.post('/api/join', (req, res) => {
    const parsed = z.strictObject({ invite: credential }).safeParse(req.body)
    const c = parsed.success && [...rooms].find(x => x.invite?.token === parsed.data.invite)
    if (!c || !c.invite || c.family || c.invite.expiresAt <= now()) return void res.sendStatus(410)
    // Consume synchronously, before replying or notifying the participant.
    c.invite = null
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
      seat.socket = null
      guard.change({ type: 'interrupted' })
      publish(c)
    })
    socket.on('input', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const event = input.safeParse(raw)
      if (role !== 'family' || !event.success || !c.participant.socket) return ack(false)
      const before = guard.room
      guard.change(event.data)
      ack(guard.room !== before)
      publish(c)
    })
    socket.on('send', (raw, ack) => {
      if (typeof ack !== 'function' || !active()) return
      const parsed = send.safeParse(raw)
      if (role !== 'participant' || !parsed.success || !c.family?.socket || c.replies.length >= 64) return ack(false)
      const { interim, ...review } = parsed.data
      if (c.replies.some(r => !r.interim && r.source.id === review.questionId &&
          r.source.revision === review.revision)) return ack(false)
      const ticket = guard.sendText({ ...review, voice: 'text' })
      const source = ticket && guard.room.questions.find(q => q.id === ticket.questionId)
      if (!ticket || !source) return ack(false)
      c.replies.push({ source, sendId: ticket.sendId, text: ticket.text, language: ticket.language, interim })
      ack(true)
      publish(c)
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
        c.invite = command === 'invite' ? issue(c.expiresAt) : null
        ack(true)
        publish(c)
      } else ack(false)
    })
    publish(c)
  })
  return io
}
