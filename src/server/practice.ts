import type { Server as HttpServer } from 'node:http'
import { Server, type Socket } from 'socket.io'
import { z } from 'zod'
import { languages } from '../languages.ts'
import type { ClientEvents, ServerEvents } from '../protocol.ts'
import { maxText } from '../room.ts'
import { RoomGuard, roomLifetime } from './guard.ts'

const stamp = { roomId: z.uuid(), generation: z.int().nonnegative() }
const text = z.string().max(maxText)
const language = z.enum(languages.map(l => l.code))
const revision = z.int().positive()
const input = z.discriminatedUnion('type', [
  z.strictObject({ ...stamp, type: z.literal('inputStarted') }),
  z.strictObject({ ...stamp, type: z.literal('inputCancelled') }),
  z.strictObject({ ...stamp, type: z.literal('confirmed'), text, language }),
  z.strictObject({ ...stamp, type: z.literal('corrected'), id: z.uuid(), revision, text, language }),
])
const key = z.strictObject({
  ...stamp, questionId: z.uuid(), revision, draftVersion: z.int().nonnegative(),
  language, voice: z.string().min(1).max(64),
})
const review = key.extend({ text })
const packet = review.extend({ sendId: z.uuid() })

type Peer = Socket<ClientEvents, ServerEvents>
type Session = { owner: Peer; family?: Peer; guard: RoomGuard }

export function practice(http: HttpServer) {
  const io = new Server<ClientEvents, ServerEvents>(http, {
    serveClient: false, maxHttpBufferSize: 16_384,
  })
  const rooms = new Map<string, Session>()

  io.on('connection', socket => {
    // The creator owns approval for the lifetime of this connection. The link grants only the family role.
    const id: unknown = socket.handshake.auth.roomId
    const owner = id === undefined
    let session: Session
    if (owner) {
      if (rooms.size >= 32) return void socket.disconnect()
      session = { owner: socket, guard: new RoomGuard() }
      rooms.set(session.guard.room.roomId, session)
      const timer = setTimeout(() => {
        session.guard.change({ type: 'closed' })
        publish()
        socket.disconnect()
      }, roomLifetime)
      timer.unref()
      socket.on('disconnect', () => {
        clearTimeout(timer)
        rooms.delete(session.guard.room.roomId)
        session.guard.change({ type: 'closed' })
        session.family?.emit('room', session.guard.room, false)
        session.family?.disconnect()
      })
    } else {
      const found = typeof id === 'string' && rooms.get(id)
      if (!found || found.family || found.guard.room.closed) return void socket.disconnect()
      session = found
      session.family = socket
      socket.on('disconnect', () => {
        delete session.family
        session.guard.change({ type: 'interrupted' })
        publish()
      })
    }

    const { guard } = session
    function publish() {
      session.owner.emit('room', guard.room, !!session.family)
      session.family?.emit('room', guard.room, true)
    }
    publish()

    socket.on('input', raw => {
      const event = input.safeParse(raw)
      if (owner || !event.success) return
      guard.change(event.data)
      publish()
    })
    socket.on('track', raw => {
      const parsed = key.safeParse(raw)
      if (owner && parsed.success) guard.track(parsed.data)
    })
    socket.on('approve', (raw, reply) => {
      if (typeof reply !== 'function') return
      const parsed = review.safeParse(raw)
      reply(owner && parsed.success && session.family ? guard.approve(parsed.data) : null)
    })
    socket.on('speak', (sendId, reply) => {
      if (typeof reply !== 'function') return
      const send = owner && session.family && guard.speak(sendId)
      // Silent practice has no synthesis step. Only a still-current result may leave the server.
      if (!send || !guard.dispatch(send)) return reply(false)
      session.family?.emit('delivery', send)
      reply(true)
    })
    socket.on('play', (raw, reply) => {
      if (typeof reply !== 'function') return
      const parsed = packet.safeParse(raw)
      reply(!owner && parsed.success && guard.play(parsed.data))
    })
  })
  return io
}
