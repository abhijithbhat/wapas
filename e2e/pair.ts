import { createServer } from 'node:http'
import { expect, type Page } from '@playwright/test'
import express from 'express'
import { Gateway } from '../src/server/gateway.ts'
import { recorderPolicy } from '../scripts/demo/capture.ts'
import { practice } from '../src/server/practice.ts'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
// The operator and HTTP substitute exist only in this test process. Use the compiled
// client with real sockets, separate browser contexts and silent PCM samples.
export async function pair(page: Page, family: Page, send: typeof fetch, blocked = false, read?: (() => Buffer) | 'listen' | 'ideas' | 'translate' | 'demo', now = Date.now) {
  const app = express()
  const http = createServer(app)
  const { io, operator } = practice(app, http, now, new Gateway(() => 'fixture', send, now), undefined, typeof read === 'function' ? read : undefined, read === 'demo')
  if (read === 'demo') app.use((_req, res, next) => {
    res.set('Content-Security-Policy', recorderPolicy)
    next()
  })
  app.use(express.static('dist/client'))
  await new Promise<void>(resolve => http.listen(0, '127.0.0.1', resolve))
  const address = http.address()
  if (!address || typeof address === 'string') throw new Error()
  if (blocked) await family.addInitScript(() => {
    const Base = AudioContext
    class Suspended extends Base {
      allowed = false
      tried = false
      override get state() { return this.allowed ? super.state : 'suspended' as const }
      override resume() {
        if (!this.tried) {
          this.tried = true
          return Promise.reject(new DOMException('Blocked', 'NotAllowedError'))
        }
        this.allowed = true
        return super.resume()
      }
    }
    window.AudioContext = Suspended
  })
  await page.goto('http://127.0.0.1:' + address.port)
  await button(page, 'Create room').click()
  const link = await page.getByRole('textbox', { name: 'Family link' }).inputValue()
  await family.goto(link)
  const consent = family.getByRole('checkbox')
  await expect(consent).not.toBeChecked()
  await consent.check()
  await button(family, 'Join as family').click()
  await expect(button(family, 'New question')).toBeEnabled()
  await expect(page.getByText('Practice · Text replies')).toBeVisible()
  if (read !== 'demo') await page.getByText('Local operator code').click()
  const code = await page.locator('.operator code').textContent()
  const command = typeof read === 'string' ? read + ' ' + code + ' verified-5'
    : read ? 'personal ' + code + ' verified-5 own-voice' : 'live ' + code + ' verified-5'
  expect(operator(command)).toContain('Live')
  for (const screen of [page, family]) await expect(screen.getByText('Live · Sarvam voice')).toBeVisible()
  return { operator, close: () => io.close() }
}

export async function ask(family: Page, text: string) {
  await button(family, 'New question').click()
  await family.locator('textarea').fill(text)
  await button(family, 'Send question').click()
}
