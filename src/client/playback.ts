import type { Socket } from 'socket.io-client'
import { sampleRate } from '../languages.ts'
import type { ClientEvents, ServerEvents } from '../protocol.ts'
import { Receiver } from '../receiver.ts'
import type { Room, Ticket } from '../room.ts'

type Connection = Socket<ServerEvents, ClientEvents>
type Pending = {
  peer: Connection
  ticket: Ticket
  pcm: ArrayBuffer
  display: (ticket: Ticket | null) => void
  onFailure: () => void
  replay?: boolean
  checking: boolean
}

// Unlock on the join gesture if permitted. A suspended context needs a second,
// explicit gesture before asking the server for the one playback grant.
export class Playback {
  #context: AudioContext | null = null
  #receiver: Receiver | null = null
  #generation = -1
  #pending: Pending | null = null
  #source: AudioBufferSourceNode | null = null

  unlock() {
    try {
      this.#context ??= new AudioContext()
      void this.#context.resume().catch(() => {})
    } catch { /* Play can retry on a later gesture. */ }
  }

  sync(room: Room) {
    if (room.generation <= this.#generation) return
    this.stop()
    this.#generation = room.generation
    this.#receiver ??= new Receiver(room)
    this.#receiver.sync(room)
  }

  startInput() {
    this.#receiver?.startInput()
    this.stop()
  }

  pause(id: string) {
    const job = this.#pending
    if (!job || job.ticket.sendId !== id || (job.replay && !this.#source)) return
    job.replay = true
    job.checking = false
    this.#silence()
  }

  #silence() {
    if (this.#source) {
      this.#source.onended = null
      this.#source.stop()
      this.#source.disconnect()
      this.#source = null
    }
  }

  stop(id?: string) {
    const job = this.#pending
    if (!job || (id && job.ticket.sendId !== id)) return
    this.#pending = null
    new Uint8Array(job.pcm).fill(0)
    this.#receiver?.finish(job.ticket, false)
    this.#silence()
    job.display(null)
  }

  close() {
    this.stop()
    this.#generation = -1
    this.#receiver = null
    void this.#context?.close().catch(() => {})
    this.#context = null
  }

  receive(peer: Connection, ticket: Ticket, pcm: ArrayBuffer, display: Pending['display'], onFailure: () => void,
    requestedHere: boolean) {
    if (this.#pending || !this.#receiver?.queue(ticket)) return
    this.#pending = { peer, ticket, pcm, display, onFailure, checking: false }
    display(ticket)
    // Only the participant's explicit private check requested local playback.
    // Family consent at join never starts this or subsequent replies.
    if (requestedHere && this.#context?.state === 'running') void this.play()
  }

  async play() {
    const job = this.#pending
    if (!job || job.checking || this.#source) return
    job.checking = true
    const { peer, ticket, pcm } = job
    try {
      this.#context ??= new AudioContext()
      const context = this.#context
      if (context.state !== 'running') {
        await Promise.race([context.resume(), new Promise(resolve => setTimeout(resolve, 2000))])
      }
      if (job !== this.#pending) return
      if (context.state !== 'running' || !peer.connected) throw new Error()
      const allowed = await peer.timeout(4000).volatile.emitWithAck(job.replay ? 'replay' : 'play', ticket.sendId)
      if (job !== this.#pending) return
      if (!peer.connected || context.state !== 'running' ||
          (job.replay ? allowed !== true : !this.#receiver?.finish(ticket, allowed === true))) throw new Error()
      const buffer = context.createBuffer(1, pcm.byteLength / 2, sampleRate)
      const data = new DataView(pcm)
      const channel = buffer.getChannelData(0)
      for (let i = 0; i < channel.length; i++) channel[i] = data.getInt16(i * 2, true) / 32768
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      source.onended = () => {
        if (job !== this.#pending) return
        if (ticket.voice === 'personal') this.stop()
        else this.pause(ticket.sendId)
        if (peer.connected) peer.emit('playback', ticket.sendId, 'finished')
      }
      source.start()
      this.#source = source
      job.display(null)
      peer.emit('playback', ticket.sendId, 'started')
    } catch {
      if (job !== this.#pending) return
      this.stop()
      job.onFailure()
      if (peer.connected) peer.emit('playback', ticket.sendId, 'failed')
    }
  }
}
