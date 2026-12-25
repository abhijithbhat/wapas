import { current, type Review, type Ticket } from '../room.ts'
import type { Conversation } from './practice.ts'
import type { Gateway } from './gateway.ts'

type Job = {
  ticket: Ticket
  interim: boolean
  abort: AbortController
  until: number
  ack: (ok: boolean) => void
  phase: 'synthesis' | 'ready' | 'checking' | 'granted' | 'playing'
}

// Exists only for the operator's paired room. Audio is a one-time socket event,
// never part of a snapshot, a reconnect payload or a download endpoint.
export class Speech {
  #room: Conversation
  #gateway: Gateway
  #now: () => number
  #update: () => void
  #job: Job | null = null

  constructor(room: Conversation, gateway: Gateway, now: () => number, update: () => void) {
    this.#room = room
    this.#gateway = gateway
    this.#now = now
    this.#update = update
  }

  get playing() { return this.#job?.phase === 'playing' }

  get live() {
    return this.#gateway.live(this.#room.guard.room.roomId) && (!!this.#job || !this.#gateway.depleted)
  }

  #valid(job: Job) {
    const { guard, participant, family } = this.#room
    return this.#job === job && !!participant.socket?.connected && !!family?.socket?.connected &&
      this.#now() < job.until && this.live && current(guard.room, job.ticket)
  }

  // An edit might still be in transit. Ask the originating tab about the exact
  // approval both after synthesis and after any wait for a playback gesture.
  async #approved(job: Job) {
    const peer = this.#room.participant.socket
    if (!peer || !this.#valid(job)) return false
    const approved = await peer.timeout(2000).emitWithAck('current', job.ticket).catch(() => false)
    return approved === true && this.#valid(job)
  }

  sweep() {
    if (!this.#job || this.#valid(this.#job)) return false
    this.cancel()
    return true
  }

  cancel(version?: number) {
    const job = this.#job
    if (!job || (version !== undefined && (this.playing || job.ticket.draftVersion !== version))) return
    this.#job = null
    job.abort.abort()
    this.#room.guard.cancelSpeech()
    this.#room.family?.socket?.emit('stop', job.ticket.sendId)
    if (job.phase !== 'playing') job.ack(false)
  }

  async speak(review: Review, interim: boolean, ack: Job['ack']) {
    const { guard, participant, family } = this.#room
    if (this.#job || !this.live || !participant.socket || !family?.socket || !guard.track(review)) return ack(false)
    const ticket = guard.approve(review)
    if (!ticket || !guard.speak(ticket.sendId)) return ack(false)
    const job: Job = {
      ticket, interim, ack, abort: new AbortController(), until: this.#now() + 45_000, phase: 'synthesis',
    }
    this.#job = job
    const audio = await this.#gateway.speak(ticket, job.abort.signal)
    if (audio && await this.#approved(job) && guard.dispatch(ticket)) {
      job.phase = 'ready'
      family.socket.emit('clip', ticket, audio)
      return
    }
    if (this.#job === job) {
      this.cancel()
      this.#update()
    }
  }

  async play(id: string) {
    const job = this.#job
    if (!job || job.phase !== 'ready' || job.ticket.sendId !== id) return false
    job.phase = 'checking'
    if (!await this.#approved(job) || !this.#room.guard.play(job.ticket)) {
      if (this.#job === job) {
        this.cancel()
        this.#update()
      }
      return false
    }
    job.phase = 'granted'
    return true
  }

  playback(id: string, state: 'started' | 'finished' | 'failed') {
    const job = this.#job
    if (!job || job.ticket.sendId !== id || !this.#valid(job)) return
    if (state === 'started' && job.phase === 'granted') {
      const { sendId, text, language, voice, questionId } = job.ticket
      const source = this.#room.guard.room.questions.find(q => q.id === questionId)!
      job.phase = 'playing'
      job.until = this.#now() + 30_000
      this.#room.replies.push({ sendId, text, language, voice, source, interim: job.interim })
      job.ack(true)
    } else if (state === 'failed' || (state === 'finished' && this.playing)) {
      this.cancel()
    } else return
    this.#update()
  }
}
