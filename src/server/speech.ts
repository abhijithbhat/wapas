import { randomUUID } from 'node:crypto'
import { current, type Ticket } from '../room.ts'
import type { Conversation } from './practice.ts'
import type { Gateway } from './gateway.ts'
import { stockVoice, type Language } from '../languages.ts'
import type { PersonalAction, Role, SpeakRequest } from '../protocol.ts'
import { Report } from './diagnostics.ts'
import { Consent } from './consent.ts'

type Job = {
  replay?: true
  ticket: Ticket
  recipient: Role
  interim: boolean
  abort: AbortController
  until: number
  ack: (ok: boolean) => void
  phase: 'synthesis' | 'ready' | 'checking' | 'granted' | 'playing'
}

// Approved participant speech uses one scoped socket delivery. The receiving
// browser can replay the same stock audio with fresh server permission.
export class Speech {
  #room: Conversation
  #gateway: Gateway
  #now: () => number
  #update: () => void
  #job: Job | null = null
  #replay: Job | null = null
  #recording: AbortController | null = null
  #lastAttempt = 0
  readonly recognition: string | undefined
  readonly personal: Consent | undefined

  constructor(room: Conversation, gateway: Gateway, now: () => number, update: () => void,
    read?: () => Buffer, listen = false) {
    this.#room = room
    this.#gateway = gateway
    this.#now = now
    this.#update = update
    if (listen) this.recognition = randomUUID()
    if (read) this.personal = new Consent(read)
  }

  get playing() { return this.#job?.recipient === 'family' && this.#job.phase === 'playing' }

  get replayId() { return this.#replay?.ticket.sendId }

  get playingId() { return this.playing ? this.#job?.ticket.sendId : undefined }

  change(event: PersonalAction & { grant: string }) {
    if (!this.personal || event.grant !== this.personal.grant || !this.live) return false
    if (event.action !== 'revoke' && this.#job && event.action !== 'stock') return false
    const changed = this.personal.change(event)
    if (changed && event.action !== 'accept') this.cancel()
    return changed
  }

  get live() {
    const guest = this.#room.guest
    const available = guest ? !guest.limited() || guest.store.busy || !!this.#room.translation?.job : !this.#gateway.depleted
    return this.#gateway.live(this.#room.guard.room.roomId) &&
      (!!this.#job || !!this.#replay || !!this.#recording || available)
  }

  // Keep the transcript out of snapshots, question history and the other socket.
  async recognize(generation: number, attempt: number, language: Language | 'unknown', bytes: Buffer, abort: AbortController, report = new Report()) {
    const { guard, family, participant } = this.#room
    const valid = () => this.live && !!family?.socket?.connected && !!participant.socket?.connected &&
      guard.room.input && guard.room.generation === generation && !abort.signal.aborted
    if (!this.recognition || !valid() || this.#job || this.#recording || attempt <= this.#lastAttempt) {
      bytes.fill(0)
      return report.fail('voice', this.#job || this.#recording ? 'busy' : 'stale')
    }
    this.#lastAttempt = attempt
    this.#recording = abort
    try {
      const result = await this.#gateway.recognize(guard.room.roomId, bytes, language, abort.signal, report)
      return valid() && this.#recording === abort ? result : null
    } finally {
      if (this.#recording === abort) this.#recording = null
    }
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

  // A short local replay uses the already delivered stock PCM. Each replay
  // needs a fresh server check, never another delivery or provider call.
  replay(role: Role, id: string) {
    const job = this.#replay
    if (!job || role !== 'family' || this.#job || job.ticket.sendId !== id ||
        !this.live || this.#now() >= job.until || !current(this.#room.guard.room, job.ticket)) return false
    this.#replay = null
    job.phase = 'granted'
    this.#job = job
    this.#update()
    return true
  }

  finish() {
    const job = this.#job
    if (!job || !this.playing || (!this.#room.hosted && !this.#room.guest) || job.ticket.voice === 'personal' ||
        !this.#valid(job)) return this.cancel()
    this.#job = null
    if (!job.replay) job.until = this.#now() + 30_000
    job.replay = true
    this.#replay = job
  }

  #discardReplay() {
    if (this.#replay) this.#room.family?.socket?.emit('stop', this.#replay.ticket.sendId)
    this.#replay = null
  }

  sweep() {
    if (this.#replay && (this.#now() >= this.#replay.until || !current(this.#room.guard.room, this.#replay.ticket))) {
      this.#discardReplay()
      return true
    }
    if (!this.#job || this.#valid(this.#job)) return false
    this.cancel()
    return true
  }

  cancel(version?: number) {
    if (version === undefined) {
      this.#discardReplay()
      this.#recording?.abort()
      this.#recording = null
    }
    if (this.personal && (version === undefined || this.personal.heard?.draftVersion === version)) {
      this.personal.heard = null
    }
    const job = this.#job
    if (!job || (version !== undefined && (this.playing || job.ticket.draftVersion !== version))) return
    this.#job = null
    job.abort.abort()
    this.#room.guard.cancelSpeech()
    this.#room[job.recipient]?.socket?.emit('stop', job.ticket.sendId)
    if (!job.replay && (job.phase !== 'playing' || job.recipient === 'participant')) job.ack(false)
  }

  async speak(request: SpeakRequest, ack: Job['ack']) {
    const { guard, participant, family } = this.#room
    if (this.#job || !this.live || !participant.socket || !family?.socket) return ack(false)
    const { interim, preview = false, grant, ...review } = request
    const reference = this.personal?.authorize(review, grant, preview)
    const stock = !preview && !grant && (!this.personal || this.personal.mode === 'stock') &&
      stockVoice(review.language, review.voice)
    if ((!stock && !reference) || (preview && interim) || !guard.track(review)) return ack(false)
    if (this.personal) this.personal.heard = null
    const ticket = guard.approve(review)
    if (!ticket || !guard.speak(ticket.sendId)) return ack(false)
    this.#discardReplay()
    const job: Job = {
      ticket, interim, ack, recipient: preview ? 'participant' : 'family',
      abort: new AbortController(), until: this.#now() + 45_000, phase: 'synthesis',
    }
    this.#job = job
    const audio = await this.#gateway.speak(ticket, job.abort.signal, reference)
    if (audio && await this.#approved(job) && guard.dispatch(ticket)) {
      job.phase = 'ready'
      this.#room[job.recipient]?.socket?.emit('clip', ticket, audio)
      return
    }
    if (this.#job === job) {
      this.cancel()
      this.#update()
    }
  }

  async play(role: Role, id: string) {
    const job = this.#job
    if (!job || job.recipient !== role || job.phase !== 'ready' || job.ticket.sendId !== id) return false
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

  playback(role: Role, id: string, state: 'started' | 'finished' | 'failed') {
    const job = this.#job
    if (!job || job.recipient !== role || job.ticket.sendId !== id || !this.#valid(job)) return
    if (state === 'started' && job.phase === 'granted') {
      job.phase = 'playing'
      if (job.replay) return this.#update()
      job.until = this.#now() + 30_000
      if (role === 'participant') return
      this.#room.guard.delivered(job.ticket, job.interim)
      job.ack(true)
    } else if (state === 'finished' && job.phase === 'playing' && role === 'participant' && this.personal) {
      const { sendId, language, draftVersion } = job.ticket
      this.#job = null
      this.#room.guard.cancelSpeech()
      this.personal.heard = { sendId, language, draftVersion }
      job.ack(true)
    } else if (state === 'failed' || (state === 'finished' && this.playing)) {
      if (state === 'failed' && job.ticket.voice === 'personal') this.personal?.revoke()
      if (state === 'finished') this.finish()
      else this.cancel()
    } else return
    this.#update()
  }
}
