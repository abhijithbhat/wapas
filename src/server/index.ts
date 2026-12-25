import { createServer } from 'node:http'
import express from 'express'
import { practice } from './practice.ts'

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
practice(app, http)

if (process.argv.includes('--dev')) {
  // Keep the API private inside this process. Only Vite's origin is opened by the browser.
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
  const address = http.address()
  if (!address || typeof address === 'string') throw new Error('Missing local port')
  const target = 'http://127.0.0.1:' + address.port
  const { createServer: createVite } = await import('vite')
  const vite = await createVite({
    root: 'src/client',
    server: {
      host, port, strictPort: true, headers, fs: { allow: ['src', 'node_modules'] },
      proxy: { '/api': { target }, '/socket.io': { target, ws: true } },
    },
  })
  await vite.listen()
} else {
  app.use(express.static('dist/client'))
  http.listen(port, host)
}
console.log('Wapas · Practice · http://' + host + ':' + port)
