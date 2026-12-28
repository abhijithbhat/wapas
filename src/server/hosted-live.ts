import { timingSafeEqual } from 'node:crypto'
import type { Site } from './hosting.ts'
import { Gateway, liveLifetime } from './gateway.ts'

// A restart destroys every invitation, seat and grant. It never unlocks a
// provider on its own. A new owner check is required even on the same deploy.
export function hostedLive(site: Site, env: NodeJS.ProcessEnv, send: typeof fetch, now = Date.now) {
  const { origin } = site
  const owner = env.WAPAS_OWNER_TOKEN
  const key = env.SARVAM_API_KEY
  if (!origin || env.RENDER !== 'true' || env.NODE_ENV !== 'production' || env.IS_PULL_REQUEST === 'true' ||
      !origin.hostname.endsWith('.onrender.com') || origin.origin !== env.RENDER_EXTERNAL_URL ||
      env.WAPAS_HOSTED_LIVE !== origin.origin || !owner || !/^[a-f0-9]{64}$/.test(owner) ||
      !key || !/^[!-~]{1,512}$/.test(key) || key === owner) return

  const expected = Buffer.from('Bearer ' + owner)
  let failures: number[] = []
  let starts: number[] = []
  let sessions = 0
  let previous: Gateway | undefined
  function reserve() {
    const at = now()
    starts = starts.filter(t => at - t < 10_000)
    if (starts.length >= 6) return false
    starts.push(at)
    return true
  }
  return {
    authorize(header: string | undefined) {
      const at = now()
      failures = failures.filter(t => at - t < 60_000)
      if (failures.length >= 6 || sessions >= 3) return false
      if (header && /^Bearer [a-f0-9]{64}$/.test(header) && timingSafeEqual(Buffer.from(header), expected)) return true
      failures.push(at)
      return false
    },
    activate(roomId: string, roomExpiry: number) {
      if (previous?.busy || sessions >= 3 || roomExpiry <= now()) return
      const meter = new Gateway(() => key, send, now, undefined, { limit: 10, reserve })
      const expiresAt = Math.min(roomExpiry, now() + liveLifetime)
      if (!meter.enable(roomId, 'verified-10')) return
      sessions++
      previous = meter
      return { meter, expiresAt }
    },
  }
}
export type HostedLive = NonNullable<ReturnType<typeof hostedLive>>
