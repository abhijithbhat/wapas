import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { parseEnv } from 'node:util'
import express from 'express'
import { practice } from './practice.ts'
import { Gateway } from './gateway.ts'
import { thresholds } from './prism.ts'
import { readOwnerReference } from './personal.ts'

const host = process.env.HOST ?? '127.0.0.1'
const port = Number(process.env.PORT ?? 3000)
const app = express()
const http = createServer(app)
const headers = {
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
}
app.disable('x-powered-by')
app.use((_req, res, next) => {
  res.set(headers)
  next()
})
const dev = process.argv.includes('--dev')
function readKey() {
  if (process.env.SARVAM_API_KEY !== undefined || !dev) return process.env.SARVAM_API_KEY
  return parseEnv(readFileSync('.env.local', 'utf8')).SARVAM_API_KEY
}
const local = host === '127.0.0.1' && process.stdin.isTTY
const gateway = local ? new Gateway(readKey, fetch, Date.now, thresholds(process.env)) : undefined
const reference = local && process.env.WAPAS_PERSONAL_VOICE === '1' ? readOwnerReference : undefined
const { operator } = practice(app, http, Date.now, gateway, port, reference)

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
      proxy: { '/api': { target }, '/socket.io': { target, ws: true } },
    },
  })
  await vite.listen()
} else {
  app.use(express.static('dist/client'))
  http.listen(port, host)
}
console.log('Wapas · Practice · http://' + host + ':' + port)
if (local) {
  const terminal = createInterface({ input: process.stdin, terminal: false })
  terminal.on('line', line => {
    const message = operator(line)
    if (message) console.log(message)
  })
  terminal.on('close', () => operator('off'))
}
