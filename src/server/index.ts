import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { parseEnv } from 'node:util'
import express, { type ErrorRequestHandler } from 'express'
import { serverSettings, trustedHost } from './hosting.ts'
import { practice } from './practice.ts'
import { Gateway } from './gateway.ts'
import { thresholds } from './prism.ts'
import { readOwnerReference } from './personal.ts'

const dev = process.argv.includes('--dev')
const site = serverSettings(process.env, dev)
const { host, port, origin } = site
const app = express()
const http = createServer(app)
const headers = {
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'none'; object-src 'none'" +
    (origin ? "; default-src 'self'; media-src 'self' blob:; form-action 'none'; connect-src 'self' wss://" + origin.host : ''),
}
app.disable('x-powered-by')
app.get('/healthz', (_req, res) => {
  res.set('Cache-Control', 'no-store').json({ ok: true })
})
app.use((req, res, next) => {
  res.set(headers)
  if (!trustedHost(req, site)) return void res.sendStatus(403)
  if (origin) res.set('Cache-Control', 'no-store')
  next()
})
function readKey() {
  if (process.env.SARVAM_API_KEY !== undefined || !dev) return process.env.SARVAM_API_KEY
  return parseEnv(readFileSync('.env.local', 'utf8')).SARVAM_API_KEY
}
const local = !origin && host === '127.0.0.1' && process.stdin.isTTY
const gateway = local ? new Gateway(readKey, fetch, Date.now, thresholds(process.env)) : undefined
const reference = local && process.env.WAPAS_PERSONAL_VOICE === '1' ? readOwnerReference : undefined
const { operator } = practice(app, http, Date.now, gateway, site, reference)

if (dev) {
  // Keep the API private inside this process. Only Vite's origin is opened by the browser.
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
  const address = http.address()
  if (!address || typeof address === 'string') throw new Error('Missing local port')
  const target = 'http://127.0.0.1:' + address.port
  const { createServer: createVite } = await import('vite')
  const vite = await createVite({
    root: 'src/client', envDir: false,
    server: {
      host, port, strictPort: true, headers, cors: false,
      fs: {
        allow: ['src', 'node_modules'],
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/src/server/**'],
      },
      proxy: { '/api': { target }, '/socket.io': { target, ws: true }, '/healthz': { target } },
    },
  })
  await vite.listen()
} else {
  app.use(express.static('dist/client', { redirect: false }))
  // Never echo unknown URLs or send error messages to the default logger.
  app.use((_req, res) => { res.sendStatus(404) })
  const fail: ErrorRequestHandler = (_err, _req, res, next) => {
    if (res.headersSent) return next()
    res.sendStatus(500)
  }
  app.use(fail)
  http.listen(port, host)
}
console.log(origin ? 'Wapas · HTTPS Practice only' : 'Wapas · Practice · http://' + host + ':' + port)
if (local) {
  const terminal = createInterface({ input: process.stdin, terminal: false })
  terminal.on('line', line => {
    const message = operator(line)
    if (message) console.log(message)
  })
  terminal.on('close', () => operator('off'))
}
