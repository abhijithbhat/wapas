import { createServer } from 'node:http'
import express from 'express'
import { io } from 'socket.io-client'
import { expect, test } from 'vitest'
import type { Snapshot } from '../src/protocol.ts'
import { serverSettings } from '../src/server/hosting.ts'
import { practice } from '../src/server/practice.ts'

test('deployment settings keep hosted Practice separate from the local operator', () => {
  expect(serverSettings({}, false)).toEqual({ host: '127.0.0.1', port: 3000, origin: null })
  const render = serverSettings({
    RENDER: 'true', RENDER_EXTERNAL_URL: 'https://demo.onrender.com', PORT: '10000',
  }, false)
  expect(render.host).toBe('0.0.0.0')
  expect(render.port).toBe(10000)
  expect(render.origin?.origin).toBe('https://demo.onrender.com')
  const tunnel = { WAPAS_ORIGIN: 'https://sample.trycloudflare.com', HOST: '0.0.0.0' }
  expect(serverSettings(tunnel, false).host).toBe('127.0.0.1')
  expect(() => serverSettings(tunnel, true)).toThrow()
  expect(() => serverSettings({ ...tunnel, DEBUG: '*' }, false)).toThrow()
  expect(() => serverSettings({ RENDER: 'true' }, false)).toThrow()
  expect(() => serverSettings({ NODE_ENV: 'production' }, false)).toThrow()
  for (const url of ['', 'http://demo.test', 'https://*.test', 'https://demo.test/a', 'https://demo.test/?x=1',
    'https://credentials@demo.test', 'https://demo.test#fragment', 'https://one.test,https://two.test']) {
    expect(() => serverSettings({ WAPAS_ORIGIN: url }, false)).toThrow()
  }
})

test('hosted session and WebSocket handshakes require the same exact HTTPS origin', async ctx => {
  const app = express()
  const http = createServer(app)
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
  const address = http.address()
  if (!address || typeof address === 'string') throw new Error('No loopback port')
  const base = 'http://127.0.0.1:' + address.port
  const origin = 'https://127.0.0.1:' + address.port
  const site = serverSettings({ WAPAS_ORIGIN: origin }, false)
  const { io: server, operator } = practice(app, http, Date.now, undefined, site)
  ctx.onTestFinished(async () => { await server.close() })
  const headers = { origin, 'x-forwarded-proto': 'https' }
  function post(path: string, data: object, from: Record<string, string>) {
    return fetch(base + path, { method: 'POST', headers: { ...from, 'content-type': 'application/json' },
      body: JSON.stringify(data) })
  }
  function connect(session: string, extraHeaders: Record<string, string>) {
    return io(base, { auth: { session }, extraHeaders, transports: ['websocket'], forceNew: true, reconnection: false })
  }
  const created = await post('/api/rooms', {}, headers)
  expect(created.status).toBe(201)
  const { session } = await created.json()
  for (const bad of [
    { origin }, { 'x-forwarded-proto': 'https' }, { ...headers, origin: base },
    { ...headers, origin: 'https://elsewhere.test', 'x-forwarded-host': 'elsewhere.test' },
    { ...headers, 'x-forwarded-proto': 'http' }, { ...headers, 'sec-fetch-site': 'cross-site' },
  ]) {
    expect((await post('/api/rooms', {}, bad)).status).toBe(403)
    const denied = connect(session, bad)
    const rejected = await new Promise<boolean>(resolve => {
      denied.once('connect_error', () => resolve(true)).once('connect', () => resolve(false))
    })
    denied.disconnect()
    expect(rejected).toBe(true)
  }
  expect((await fetch(base + '/socket.io/?EIO=4&transport=polling', { headers })).status).toBe(400)
  expect((await post('/api/transcribe', {}, headers)).status).toBe(403)
  expect((await post('/api/join', { invite: session }, headers)).status).toBe(410)
  const participant = connect(session, headers)
  const view = await new Promise<Snapshot>(resolve => participant.once('snapshot', resolve))
  const join = await post('/api/join', { invite: view.invite!.token, playback: true }, headers)
  const paired = new Promise<Snapshot>(resolve => participant.on('snapshot', state => {
    if (state.paired) resolve(state)
  }))
  const family = connect((await join.json()).session, headers)
  const state = await paired
  expect(state.live).toBe(false)
  expect(state.operatorCode).toBeNull()
  expect(state.personal).toBeUndefined()
  expect(operator('status')).toBe('Practice only')
  expect(await participant.emitWithAck('speak', {})).toBe(false)
  family.disconnect()
  participant.disconnect()
})
