import type { IncomingMessage } from 'node:http'
import { isIPv4 } from 'node:net'

// The deployment URL is configuration, never discovered from request headers.
export function serverSettings(env: NodeJS.ProcessEnv, dev: boolean) {
  const render = env.RENDER === 'true'
  const address = env.WAPAS_ORIGIN ?? (render ? env.RENDER_EXTERNAL_URL : undefined)
  const hosted = render || env.NODE_ENV === 'production' || address !== undefined
  const port = Number(env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT')
  if (!hosted) return { host: env.HOST ?? '127.0.0.1', port, origin: null }

  if (dev) throw new Error('Use npm run build and npm start for HTTPS Practice')
  if (!address || !URL.canParse(address)) throw new Error('Set a single HTTPS WAPAS_ORIGIN')
  const origin = new URL(address)
  if (origin.protocol !== 'https:' || origin.origin !== address || !/^[a-z0-9.-]+$/.test(origin.hostname)) {
    throw new Error('Expected an exact HTTPS origin without a path')
  }
  if (env.DEBUG || env.NODE_DEBUG) throw new Error('Turn off debug logging for hosted Practice')

  // An email-protected Quick Tunnel must be the only remote entry point.
  const host = origin.hostname.endsWith('.trycloudflare.com') ? '127.0.0.1'
    : render ? '0.0.0.0' : env.HOST ?? '0.0.0.0'
  return { host, port, origin }
}

export type Site = ReturnType<typeof serverSettings>

// Only behind a TLS terminator with an isolated backend and an overwritten
// X-Forwarded-Proto. Express's global trust proxy setting stays off.
export function trustedHost(req: IncomingMessage, site?: Site) {
  const host = req.headers.host
  const proto = req.headers['x-forwarded-proto']
  if (site?.origin) return host === site.origin.host && proto === 'https'
  if (!host || proto !== undefined) return false
  const port = site?.port ?? req.socket.localPort
  const suffix = port === 80 ? '' : ':' + port
  if (host === 'localhost' + suffix || host === '127.0.0.1' + suffix) return true
  // Preserve explicit LAN Practice. Do not accept arbitrary IPs or DNS names.
  const ip = req.socket.localAddress
  return !!site && !!ip && isIPv4(ip) && host === ip + suffix &&
    (site.host === '0.0.0.0' || site.host === ip)
}

export function sameOrigin(req: IncomingMessage, site?: Site) {
  const from = req.headers['sec-fetch-site']
  return trustedHost(req, site) && (!from || from === 'same-origin') &&
    req.headers.origin === (site?.origin?.origin ?? 'http://' + req.headers.host)
}
