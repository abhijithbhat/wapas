import { createServer } from 'node:http'
import express from 'express'
import { practice } from './practice.ts'

const app = express()
const http = createServer(app)
practice(http)

app.disable('x-powered-by')
app.get('/api/health', (_req, res) => { res.json({ mode: 'practice' }) })

if (process.argv.includes('--dev')) {
  const { createServer: createVite } = await import('vite')
  const vite = await createVite({
    root: 'src/client',
    server: { middlewareMode: true, hmr: { server: http }, fs: { allow: ['src', 'node_modules'] } },
  })
  app.use(vite.middlewares)
} else {
  app.use(express.static('dist/client'))
}

const port = Number(process.env.PORT ?? 3000)
http.listen(port, '127.0.0.1', () => {
  console.log('Wapas · Practice · http://127.0.0.1:' + port)
})
