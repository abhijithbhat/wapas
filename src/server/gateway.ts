import type { Review } from '../room.ts'
import { convert, requestBody } from './bulbul.ts'
import { personalText } from '../personal.ts'
import { clone, type Reference } from './personal.ts'
import type { Language } from '../languages.ts'
import { questionFile, transcribe } from './saaras.ts'
import { inspectQuestion, type IdeaResult } from '../ideas.ts'
import { classify, defaults, type Thresholds } from './prism.ts'
import { planFor } from '../choices.ts'
import { draftOptions } from './drafting.ts'
import { translate, translationBody } from './translate.ts'
import type { Translation } from '../translation.ts'

export const liveLifetime = 5 * 60_000
const creditsPerThousand = 2
const timeout = 10_000

type Grant = { roomId: string; expires: number; key: string }

// One lease per operator budget. Stopping or changing
// rooms never restores a reservation, even if the response was lost.
export class Gateway {
  #readKey: () => string | undefined
  #send: typeof fetch
  #now: () => number
  #grant: Grant | null = null
  #pending: AbortController | null = null
  #attempts = 0
  #reserved = 0
  #bytes = 0
  #cloneStarts: number[] = []
  #limits: Thresholds
  #ideas = { prism: 0, drafts: 0, accepted: 0, neutral: 0, unavailable: 0 }

  #limit: number
  #reserve: ((charge: number) => boolean) | undefined
  #guestUntil: number | undefined

  constructor(readKey: () => string | undefined, send: typeof fetch, now = Date.now, limits = defaults,
    hosted?: { limit: number; reserve: (charge: number) => boolean; guestUntil?: number }) {
    this.#guestUntil = hosted?.guestUntil
    this.#limit = hosted?.limit ?? 5
    this.#reserve = hosted?.reserve
    this.#readKey = readKey
    this.#send = send
    this.#now = now
    this.#limits = limits
  }

  get status() {
    return { attempts: this.#attempts, reserved: this.#reserved, bytes: this.#bytes }
  }

  get depleted() {
    return this.#attempts >= this.#limit || this.#reserved >= this.#limit
  }

  get busy() {
    return !!(this.#grant || this.#pending)
  }

  get diagnostics() { return { ...this.#ideas } }

  async translate(roomId: string, request: Translation, cancelled: AbortSignal) {
    const body = translationBody(request)
    if (!body) return null
    const bytes = Buffer.byteLength(request.input)
    const reserve = Math.ceil(bytes * creditsPerThousand / 1000)
    // Leave room for a separate Speak. Never retry via another language.
    if (this.#attempts + 1 >= this.#limit || this.#reserved + reserve >= this.#limit) return null
    return this.#run(roomId, cancelled, bytes, reserve, (key, signal) =>
      translate(this.#send, key, request, body, signal), false, 6000)
  }

  // One deliberate request may consume two separately reserved attempts.
  // No history, work keys, private drafts or voice settings reach either service.
  async suggest(roomId: string, question: string, language: Language, cancelled: AbortSignal): Promise<IdeaResult> {
    const unavailable = () => {
      if (!cancelled.aborted) this.#ideas.unavailable++
      return { status: 'unavailable' } as const
    }
    const neutral = () => {
      this.#ideas.neutral++
      return { status: 'neutral' } as const
    }
    if (!this.live(roomId) || cancelled.aborted || this.#pending) return unavailable()
    const hint = inspectQuestion(question)
    if (!hint) return neutral()
    // Don't spend the last available Speak on a suggestion or exhaust the
    // lease between validating a batch and showing it to the participant.
    if (this.#attempts + 2 >= this.#limit || this.#reserved + 2 >= this.#limit) return unavailable()
    const bytes = Buffer.byteLength(question)
    const form = await this.#run(roomId, cancelled, bytes, 1, (key, signal) => {
      this.#ideas.prism++
      return classify(this.#send, key, question, signal, this.#limits)
    }, false, 2500)
    if (!form || cancelled.aborted) return unavailable()
    if (form === 'unclear' || (hint === 'question' ? form !== 'yes_no' && form !== 'open' : hint !== form)) {
      return neutral()
    }
    const plan = planFor(question, language, form)
    if (!plan) return neutral()
    const options = await this.#run(roomId, cancelled, bytes, 1, (key, signal) => {
      this.#ideas.drafts++
      return draftOptions(this.#send, key, question, language, form, plan, signal)
    }, false, 5000)
    if (!options || cancelled.aborted) return unavailable()
    this.#ideas.accepted++
    return { status: 'ready', options }
  }

  enable(roomId: string, confirmation: string) {
    if (this.#guestUntil !== undefined || confirmation !== 'verified-' + this.#limit) return false
    return this.#open(roomId)
  }

  enableGuest(roomId: string) {
    if (!this.#guestUntil || this.#guestUntil <= this.#now()) return false
    return this.#open(roomId)
  }

  #open(roomId: string) {
    if (!roomId || this.busy || this.depleted) return false
    try {
      const key = this.#readKey()
      if (!key || !/^[!-~]{1,512}$/.test(key)) return false
      this.#grant = { roomId, key, expires: this.#guestUntil ?? this.#now() + liveLifetime }
      return true
    } catch { return false }
  }

  live(roomId: string) {
    return this.#grant?.roomId === roomId && this.#now() < this.#grant.expires
  }

  disable() {
    this.#grant = null
    this.#pending?.abort()
  }

  async recognize(roomId: string, wav: Buffer, language: Language | 'unknown', cancelled: AbortSignal) {
    const file = questionFile(wav, language)
    if (!file) return null
    // At most 15 seconds. Reserve a full credit per attempt, including cancellations.
    return this.#run(roomId, cancelled, file.size, 1, (key, signal) =>
      transcribe(this.#send, key, file, language, signal))
  }

  async speak(review: Review | Pick<Review, 'roomId' | 'text' | 'voice' | 'language'>, cancelled: AbortSignal,
    reference?: Reference, listening = false): Promise<ArrayBuffer | null> {
    const body = reference ? null : requestBody(review, listening && !!this.#guestUntil)
    if (reference ? review.voice !== 'personal' || !personalText(review.language, review.text) : !body) return null
    // Count UTF-8 bytes as characters and round each attempt up to a whole credit.
    const bytes = Buffer.byteLength(review.text)
    const reserve = Math.ceil(bytes * creditsPerThousand / 1000)
    return this.#run(review.roomId, cancelled, bytes, reserve, (key, signal) => reference
      ? clone(this.#send, key, review, reference, signal)
      : convert(this.#send, key, body!, signal), !!reference)
  }

  async #run<T>(roomId: string, cancelled: AbortSignal, bytes: number, reserve: number,
    run: (key: string, signal: AbortSignal) => Promise<T>, reference = false, deadline = timeout): Promise<T | null> {
    const grant = this.#grant
    if (!grant || !this.live(roomId) || this.depleted || this.#pending || cancelled.aborted ||
        !(reserve > 0 && this.#reserved + reserve <= this.#limit)) return null
    if (reference) {
      const now = this.#now()
      this.#cloneStarts = this.#cloneStarts.filter(at => now - at < 2000)
      if (this.#cloneStarts.length >= 2) return null
      this.#cloneStarts.push(now)
    }
    if (this.#reserve && !this.#reserve(reserve)) return null
    this.#attempts++
    this.#reserved += reserve
    this.#bytes += bytes
    const pending = new AbortController()
    this.#pending = pending
    const signal = AbortSignal.any([pending.signal, cancelled, AbortSignal.timeout(deadline)])
    let abort: () => void
    const stop = new Promise<never>((_, reject) => {
      abort = () => reject(new Error('Request stopped'))
    })
    signal.addEventListener('abort', abort!, { once: true })
    try {
      signal.throwIfAborted()
      const result = await Promise.race([run(grant.key, signal), stop])
      signal.throwIfAborted()
      return this.#grant === grant && this.live(roomId) ? result : null
    } catch {
      // Never propagate provider errors or retry automatically. Private operator
      // grants require a new check. Guest retries keep the original reservations.
      if (this.#grant === grant && !cancelled.aborted && !this.#guestUntil) this.disable()
      return null
    } finally {
      signal.removeEventListener('abort', abort!)
      this.#pending = null
    }
  }
}
