import { createServer } from 'node:http'
import { io, type Socket } from 'socket.io-client'
import { expect, test } from 'vitest'
import { at, type Room, type Ticket } from '../src/room.ts'
import { binding, initialTurn, turn } from '../src/turn.ts'
import type { ClientEvents, ServerEvents } from '../src/protocol.ts'
import { practice } from '../src/server/practice.ts'

type Client = Socket<ServerEvents, ClientEvents>
const snapshot = (socket: Client) => new Promise<Room>(resolve => socket.once('room', resolve))

test('two local sockets share only confirmed questions until a valid deliberate Speak', async () => {
  const http = createServer()
  const server = practice(http)
  const clients: Client[] = []
  try {
    await new Promise<void>((resolve, reject) => {
      http.once('error', reject)
      http.listen(0, '127.0.0.1', resolve)
    })
    const address = http.address()
    if (!address || typeof address === 'string') throw new Error('Missing local port')
    const url = 'http://127.0.0.1:' + address.port
    function connect(roomId?: string) {
      const socket: Client = io(url, {
        auth: { roomId }, transports: ['websocket'], reconnection: false, forceNew: true,
      })
      clients.push(socket)
      return socket
    }
    const participant = connect()
    const initial = await snapshot(participant)
    const family = connect(initial.roomId)
    const received: unknown[][] = []
    family.onAny((...args) => received.push(args))
    await snapshot(family)
    const started = snapshot(family)
    family.emit('input', { ...at(initial), type: 'inputStarted' })
    const recording = await started
    const confirmed = snapshot(participant)
    family.emit('input', { ...at(recording), type: 'confirmed', text: 'ಚಹಾ ಬೇಕಾ?', language: 'kn-IN' })
    const room = await confirmed
    const privateDraft = turn(initialTurn(room, 'kn-IN'), { type: 'edit', text: 'Private draft' })
    const state = turn(turn(privateDraft, { type: 'edit', text: 'ಹೌದು.' }), { type: 'approve' })
    const review = state.approval!
    expect(JSON.stringify(binding(privateDraft))).not.toContain('Private draft')
    expect(await family.emitWithAck('approve', review)).toBeNull()
    participant.emit('track', binding(state)!)
    const ticket = await participant.emitWithAck('approve', review)
    expect(ticket?.text).toBe('ಹೌದು.')
    expect(JSON.stringify(received)).not.toContain('ಹೌದು.')
    expect(await family.emitWithAck('speak', ticket!.sendId)).toBe(false)
    const delivery = new Promise<Ticket>(resolve => family.once('delivery', resolve))
    expect(await participant.emitWithAck('speak', ticket!.sendId)).toBe(true)
    const packet = await delivery
    expect(packet).toEqual(ticket)
    expect(await participant.emitWithAck('speak', packet.sendId)).toBe(false)
    expect(await participant.emitWithAck('play', packet)).toBe(false)
    expect(await family.emitWithAck('play', packet)).toBe(true)
    expect(await family.emitWithAck('play', packet)).toBe(false)
    const left = snapshot(participant)
    family.disconnect()
    expect((await left).generation).toBeGreaterThan(room.generation)
    const rejoined = connect(room.roomId)
    const restored = await snapshot(rejoined)
    expect(JSON.stringify(restored)).not.toContain('ಹೌದು.')
    expect(await rejoined.emitWithAck('play', packet)).toBe(false)
    expect(JSON.stringify(received)).not.toContain('Private draft')
    expect(received.filter(([name]) => name === 'delivery')).toHaveLength(1)
  } finally {
    for (const client of clients) client.disconnect()
    await server.close()
  }
})
