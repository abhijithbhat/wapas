import { diagnostic, ProviderError, Report, type Stage } from './diagnostics.ts'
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

  async translate(roomId: string, request: Translation, cancelled: AbortSignal, report = new Report()) {
    const body = translationBody(request)
    if (!body) return report.fail('translate', 'validation')
    const bytes = Buffer.byteLength(request.input)
    const reserve = Math.ceil(bytes * creditsPerThousand / 1000)
    // Leave room for a separate Speak. Never retry via another language.
    if (this.#attempts + 1 >= this.#limit || this.#reserved + reserve >= this.#limit) return report.fail('translate', 'limit')
    return this.#run('translate', report, roomId, cancelled, bytes, reserve, (key, signal) =>
      translate(this.#send, key, request, body, signal, report), false, 6000)
  }

  // One deliberate request may consume two separately reserved attempts.
  // No history, work keys, private drafts or voice settings reach either service.
  async suggest(roomId: string, question: string, language: Language, cancelled: AbortSignal): Promise<IdeaResult> {
    const unavailable = () => {
      if (!cancelled.aborted) this.#ideas.unavailable++
      return { status: 'unavailable' } as const
    }
    const neutral = (local = false) => {
      if (local) diagnostic('suggestions', 'unsafe')
      else diagnostic('prism', 'uncertain')
      this.#ideas.neutral++
      return { status: 'neutral' } as const
    }
    if (!this.live(roomId) || cancelled.aborted || this.#pending) return unavailable()
    const hint = inspectQuestion(question)
    if (!hint) return neutral(true)
    // Don't spend the last available Speak on a suggestion or exhaust the
    // lease between validating a batch and showing it to the participant.
    if (this.#attempts + 2 >= this.#limit || this.#reserved + 2 >= this.#limit) return unavailable()
    const bytes = Buffer.byteLength(question)
    const form = await this.#run('prism', new Report(), roomId, cancelled, bytes, 1, (key, signal) => {
      this.#ideas.prism++
      return classify(this.#send, key, question, signal, this.#limits)
    }, false, 2500)
    if (!form || cancelled.aborted) return unavailable()
    if (form === 'unclear' || (hint === 'question' ? form !== 'yes_no' && form !== 'open' : hint !== form)) {
      return neutral()
    }
    const plan = planFor(question, language, form)
    if (!plan) return neutral(true)
    const options = await this.#run('drafts', new Report(), roomId, cancelled, bytes, 1, (key, signal) => {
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

  async recognize(roomId: string, wav: Buffer, language: Language | 'unknown', cancelled: AbortSignal, report = new Report()) {
    const file = questionFile(wav, language)
    if (!file) return report.fail('saaras', 'validation')
    // At most 15 seconds. Reserve a full credit per attempt, including cancellations.
    return this.#run('saaras', report, roomId, cancelled, file.size, 1, (key, signal) =>
      transcribe(this.#send, key, file, language, signal), false, this.#guestUntil ? 20_000 : timeout)
  }

  async speak(review: Review | Pick<Review, 'roomId' | 'text' | 'voice' | 'language'>, cancelled: AbortSignal,
    reference?: Reference, listening = false, report = new Report()): Promise<ArrayBuffer | null> {
    const body = reference ? null : requestBody(review, listening && !!this.#guestUntil)
    if (reference ? review.voice !== 'personal' || !personalText(review.language, review.text) : !body) return report.fail('bulbul', 'validation')
    // Count UTF-8 bytes as characters and round each attempt up to a whole credit.
    const bytes = Buffer.byteLength(review.text)
    const reserve = Math.ceil(bytes * creditsPerThousand / 1000)
    return this.#run('bulbul', report, review.roomId, cancelled, bytes, reserve, (key, signal) => reference
      ? clone(this.#send, key, review, reference, signal)
      : convert(this.#send, key, body!, signal), !!reference)
  }

  async #run<T>(stage: Stage, report: Report, roomId: string, cancelled: AbortSignal, bytes: number, reserve: number,
    run: (key: string, signal: AbortSignal) => Promise<T>, reference = false, deadline = timeout): Promise<T | null> {
    const grant = this.#grant
    if (!grant || !this.live(roomId)) return report.fail(stage, 'consent')
    if (cancelled.aborted) return report.fail(stage, 'cancelled')
    if (this.#pending) return report.fail(stage, 'busy')
    if (this.depleted || !(reserve > 0 && this.#reserved + reserve <= this.#limit)) return report.fail(stage, 'limit')
    if (reference) {
      const now = this.#now()
      this.#cloneStarts = this.#cloneStarts.filter(at => now - at < 2000)
      if (this.#cloneStarts.length >= 2) return null
      this.#cloneStarts.push(now)
    }
    if (this.#reserve && !this.#reserve(reserve)) return report.fail(stage, 'rate')
    this.#attempts++
    this.#reserved += reserve
    this.#bytes += bytes
    const pending = new AbortController()
    this.#pending = pending
    const timer = AbortSignal.timeout(deadline)
    const signal = AbortSignal.any([pending.signal, cancelled, timer])
    let abort: () => void
    const stop = new Promise<never>((_, reject) => {
      abort = () => reject(new Error('Request stopped'))
    })
    signal.addEventListener('abort', abort!, { once: true })
    try {
      signal.throwIfAborted()
      const result = await Promise.race([run(grant.key, signal), stop])
      signal.throwIfAborted()
      if (this.#grant !== grant || !this.live(roomId)) return report.fail(stage, 'stale')
      if (result === null && !report.issue) return report.fail(stage, stage === 'drafts' ? 'unsafe' : 'response', 200)
      return result
    } catch (error) {
      // Never propagate provider errors or retry automatically. Private operator
      // grants require a new check. Guest retries keep the original reservations.
      if (cancelled.aborted || pending.signal.aborted) return report.fail(stage, 'cancelled')
      const failure = error instanceof ProviderError ? error : null
      if (this.#grant === grant && !this.#guestUntil && failure?.issue !== 'language') this.disable()
      return report.fail(stage, timer.aborted ? 'timeout' : failure?.issue ?? 'unavailable', failure?.status)
    } finally {
      signal.removeEventListener('abort', abort!)
      this.#pending = null
    }
  }
}
