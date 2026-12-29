import { randomUUID } from 'node:crypto'
import type { Guest, Role } from '../protocol.ts'
import { Gateway } from './gateway.ts'
import type { Site } from './hosting.ts'
import { VoiceStore } from './voice-store.ts'

function numberSetting(value: string | undefined, fallback: number, max: number) {
  if (value === undefined) return fallback
  return /^\d+$/.test(value) && Number(value) <= max ? Number(value) : 0
}

function windowLimit(now: () => number, max: number) {
  let starts: number[] = []
  return () => {
    const at = now()
    starts = starts.filter(t => at - t < 30_000)
    if (starts.length >= max) return false
    starts.push(at)
    return true
  }
}

// One service-wide allowance. A room keeps its meter through a disconnect,
// permission change or retry. No automatic retry after a provider failure.
export function publicLive(site: Site, env: NodeJS.ProcessEnv, send: typeof fetch, now = Date.now) {
  if (env.WAPAS_PUBLIC_LIVE !== 'true' || !site.origin) return
  const key = env.SARVAM_API_KEY
  const enabled = env.RENDER === 'true' && env.IS_PULL_REQUEST !== 'true' && env.NODE_ENV === 'production' &&
    site.origin.hostname.endsWith('.onrender.com') && site.origin.origin === env.RENDER_EXTERNAL_URL &&
    env.WAPAS_HOSTED_LIVE === site.origin.origin && !!key && key !== env.WAPAS_OWNER_TOKEN && /^[!-~]{1,512}$/.test(key)
  const capacity = numberSetting(env.WAPAS_PUBLIC_ROOMS, 8, 32)
  let remaining = numberSetting(env.WAPAS_PUBLIC_CREDITS, 300, 10000)
  let active = 0
  const globalRate = windowLimit(now, 90)
  return (id: string, expires: number) => {
    const rate = windowLimit(now, 24)
    let held = false
    const limit = 120
    const meter = new Gateway(() => enabled ? key : undefined, send, now, undefined, {
      guestUntil: expires, limit,
      reserve(charge) {
        if (!held || charge > remaining || !rate() || !globalRate()) return false
        remaining -= charge
        return true
      },
    })
    return new GuestRoom(meter, now, () => {
      if (!enabled || !capacity) return 'offline'
      if (!remaining || meter.depleted) return 'limit'
      if (held) return 'open'
      if (active >= capacity) return 'full'
      if (!meter.enableGuest(id)) return 'retry'
      active++
      held = true
      return 'open'
    }, () => {
      if (held) active--
      held = false
      meter.disable()
    }, enabled && capacity ? 'open' : 'offline', () => remaining === 0 || meter.depleted)
  }
}
export type PublicLive = NonNullable<ReturnType<typeof publicLive>>

export class GuestRoom {
  readonly meter: Gateway
  readonly store = new VoiceStore()
  readonly allow: Record<Role, () => boolean>
  readonly transfer: Record<Role, () => boolean>
  readonly access = { participant: randomUUID(), family: randomUUID() }
  readonly consent = { participant: false, family: false }
  readonly uploading = { participant: false, family: false }
  readonly last = { participant: 0, family: 0 }
  #status: Guest['status']
  #begin: () => Guest['status']
  #release: () => void
  readonly limited: () => boolean
  constructor(meter: Gateway, now: () => number, begin: () => Guest['status'], release: () => void,
    status: Guest['status'], limited: () => boolean) {
    this.limited = limited
    this.meter = meter
    this.#begin = begin
    this.#release = release
    this.#status = status
    this.allow = { participant: windowLimit(now, 16), family: windowLimit(now, 16) }
    this.transfer = { participant: windowLimit(now, 40), family: windowLimit(now, 40) }
  }
  view(role: Role): Guest {
    return { grant: this.access[role], accepted: this.consent[role], status: this.#status !== 'offline' && this.limited() ? 'limit' : this.#status }
  }
  accept(role: Role) {
    this.consent[role] = true
    if (!this.consent.family || !this.consent.participant) return false
    this.#status = this.#begin()
    if (this.#status !== 'open') return false
    this.rotate()
    return true
  }
  rotate() {
    this.access.family = randomUUID()
    this.access.participant = randomUUID()
    this.last.family = this.last.participant = 0
    this.store.interrupt()
  }
  pause() {
    this.#release()
    this.consent.family = this.consent.participant = false
    if (this.#status !== 'offline') this.#status = this.limited() ? 'limit' : 'open'
    this.rotate()
    this.store.clearPrivate()
  }
}
