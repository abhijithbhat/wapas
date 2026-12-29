import express, { type Express } from 'express'
import { z } from 'zod'
import { type Role, type VoiceNote } from '../protocol.ts'
import { languages, speakable, stockVoice } from '../languages.ts'
import { maxQuestionBytes } from '../question-audio.ts'
import { at, maxQuestions, maxText, messageIdPattern } from '../room.ts'
import { voiceCopy } from '../voice.ts'
import { questionFile } from './saaras.ts'
import { sameOrigin, type Site } from './hosting.ts'
import type { Conversation } from './practice.ts'
import { Report, type Issue } from './diagnostics.ts'
import { speechWave } from './voice-store.ts'

const language = z.enum(languages.map(l => l.code))
const text = z.string().max(maxText).refine(s => !!s.trim())
const message = { messageId: z.string().regex(messageIdPattern) }
const target = z.union([
  z.strictObject({ questionId: z.uuid(), revision: z.int().positive() }),
  z.strictObject({ ...message, kind: z.literal('message') }),
  z.strictObject({ ...message, kind: z.literal('clarification'), originalId: z.uuid(), checkId: z.uuid().optional() }),
])
const stamp = { roomId: z.uuid(), generation: z.int().nonnegative(), attempt: z.int().positive() }
const clip = { ...stamp, language, auto: z.boolean(), target: target.optional(), draftVersion: z.int().nonnegative().optional() }
const upload = z.discriminatedUnion('op', [
  z.strictObject({ ...clip, op: z.literal('send'), process: z.boolean() }),
  z.strictObject({ ...clip, op: z.literal('draft') }),
])
const service = z.discriminatedUnion('op', [
  z.strictObject({ ...stamp, op: z.literal('process'), id: z.uuid(), consent: z.literal(true),
    source: language.or(z.literal('unknown')).optional(), target: language.optional(), speaker: z.string().max(48).optional() }),
  z.strictObject({ ...stamp, op: z.literal('speak'), text, language, speaker: z.string().max(48) }),
  z.strictObject({ ...stamp, op: z.literal('translate'), text, language, target: language, gender: z.enum(['Male', 'Female']).optional() }),
])
const read = z.strictObject({ ...stamp, op: z.literal('read'), id: z.uuid() })

// The role comes only from a short-lived capability issued to a connected seat.
// Authenticate before buffering any WAV, then check again after the upload.
export function voiceApi(app: Express, rooms: Set<Conversation>, site: Site | undefined,
  sweep: () => void, update: (c: Conversation) => void, interrupt: (c: Conversation) => void) {
  const binary = express.raw({ type: 'audio/wav', limit: maxQuestionBytes, inflate: false })
  const json = express.json({ limit: '5kb', inflate: false })
  app.post('/api/voice', (req, res) => {
    res.set('Cache-Control', 'no-store')
    sweep()
    const report = new Report()
    const fail = (code = 409, issue: Issue = code === 409 ? 'stale' : code === 400 ? 'validation' : 'unavailable') =>
      report.reject(res, code, issue)
    const auth = req.get('Authorization')
    const raw = req.is('audio/wav')
    if (!auth || !sameOrigin(req, site)) return fail(403, 'consent')
    if (!raw && !req.is('json')) return fail(403, 'validation')
    const c = [...rooms].find(item => item.guest &&
      Object.values(item.guest.access).some(key => auth === 'Bearer ' + key))
    if (!c?.guest) return fail(403, 'consent')
    const guest = c.guest
    const role: Role = auth === 'Bearer ' + guest.access.family ? 'family' : 'participant'
    const family = role === 'family'
    const { guard } = c
    const room = guard.room
    const abort = new AbortController()
    const valid = () => rooms.has(c) && c.guest === guest && auth === 'Bearer ' + guest.access[role] &&
      !!c.participant.socket?.connected && !!c.family?.socket?.connected && !guard.room.closed && !abort.signal.aborted
    if (!valid()) return fail(403, 'consent')
    if (!guest.transfer[role]()) return fail(429, 'rate')
    if (raw && guest.uploading[role]) return fail(429, 'busy')
    if (raw) guest.uploading[role] = true
    res.once('close', () => abort.abort())
    const parse = raw ? binary : json
    parse(req, res, async err => {
      const bytes: unknown = req.body
      req.body = undefined
      let keep = false
      function deliver(note: VoiceNote, words: string, lang: typeof room.questions[number]['language']) {
        guard.change({ type: 'confirmed', ...at(room), text: words, language: lang }, note)
        if (guard.room === room) return false
        interrupt(c!)
        return true
      }
      try {
        sweep()
        if (err) return fail(400)
        if (!valid()) return fail(403, 'consent')
        if (!raw) {
          const lookup = read.safeParse(bytes)
          if (lookup.success) {
            if (lookup.data.roomId !== room.roomId || lookup.data.generation !== guard.room.generation) return fail()
            const entry = guest.store.get(lookup.data.id)
            if (!entry) return fail(404)
            res.type('audio/wav').send(Buffer.from(entry.wav))
            return
          }
        }
        const parsed = raw ? upload.safeParse(JSON.parse(req.get('X-Voice') ?? 'null')) : service.safeParse(bytes)
        if (!parsed.success) {
          const paths = parsed.error.issues.map(i => i.path[0])
          return fail(400, paths.includes('consent') ? 'consent' :
            paths.includes('language') || paths.includes('source') || paths.includes('target') && !raw ? 'language' : 'validation')
        }
        const job = parsed.data
        if (guard.room !== room || job.roomId !== room.roomId || job.generation !== room.generation ||
            job.attempt <= guest.last[role]) return fail()
        guest.last[role] = job.attempt
        const meter = guest.meter
        const live = () => valid() && guard.room === room && meter.live(room.roomId)
        if (job.op !== 'send') {
          if (!live()) return fail(429, guest.limited() ? 'limit' : 'consent')
          if (!guest.allow[role]()) return fail(429, 'rate')
          if (guest.store.busy) return fail(409, 'busy')
        }
        if (job.op === 'send' || job.op === 'draft') {
          if (!Buffer.isBuffer(bytes) || !questionFile(Buffer.from(bytes), job.language)) return fail(400)
          const target = job.target
          if (family ? !room.input || target || room.questions.length >= maxQuestions :
            room.input || !target || !guard.canAnswer(target) ||
            ('questionId' in target && !room.questions.some(q => q.id === target.questionId && q.revision === target.revision))) return fail()
          const lang = job.auto ? 'unknown' : job.language
          if (job.op === 'draft') {
            if (family) return fail(403, 'consent')
            const result = await guest.store.run(abort, signal => meter.recognize(room.roomId, bytes, lang, signal, report))
            if (!result || !live()) return fail(503)
            res.json(typeof result === 'string' ? { transcript: result, language: job.language } : result)
            return
          }
          const note = guest.store.add(bytes, role, lang, job.process)
          if (!note) return fail(413, 'limit')
          const index = family ? room.questions.length + 1 : guard.replies.length + 1
          const label = voiceCopy[job.language].original + ' #' + index + ' · ' + note.seconds.toFixed(1) + ' s'
          if (family) keep = deliver(note, label, job.language)
          else if (target && job.draftVersion !== undefined) {
            const ticket = guard.sendText({ ...at(room), ...target, draftVersion: job.draftVersion,
              language: job.language, text: label, voice: 'text' })
            if (ticket) {
              interrupt(c)
              guard.delivered(ticket, false, note)
              keep = true
            }
          }
          if (!keep) {
            guest.store.drop(note.id)
            return fail()
          }
          res.sendStatus(204)
          return
        }
        if (job.op === 'process') {
          if (room.input) return fail()
          if (job.speaker && (!job.target || !stockVoice(job.target, job.speaker))) return fail(409, 'validation')
          const result = await guest.store.run(abort, signal =>
            guest.store.process(meter, room.roomId, role, job.id, job.target, job.speaker, signal, report, job.source))
          if (!result || !live()) return fail(503)
          if (Buffer.isBuffer(result)) res.type('audio/wav').send(Buffer.from(result))
          else res.json(result)
          return
        }
        if (!family || !room.input) return fail(403, 'consent')
        if (job.op === 'translate') {
          const result = await guest.store.run(abort, signal => meter.translate(room.roomId,
            { input: job.text, source: job.language, target: job.target, ...(job.gender && { gender: job.gender }) }, signal, report))
          if (!result || !live()) return fail(503)
          res.json({ text: result })
          return
        }
        if (!stockVoice(job.language, job.speaker) || !speakable(job.text) || room.questions.length >= maxQuestions) return fail()
        const pcm = await guest.store.run(abort, signal => meter.speak({
          roomId: room.roomId, text: job.text, language: job.language, voice: job.speaker,
        }, signal, undefined, false, report))
        if (!pcm || !live()) return fail(503)
        const note = guest.store.add(speechWave(pcm), role, job.language, false, job.speaker)
        if (!note) return fail(413, 'limit')
        if (!deliver(note, job.text, job.language)) {
          guest.store.drop(note.id)
          return fail()
        }
        res.sendStatus(204)
      } catch { fail(400) }
      finally {
        if (Buffer.isBuffer(bytes) && !keep) bytes.fill(0)
        if (raw) guest.uploading[role] = false
        if (rooms.has(c) && (keep || guard.room !== room || (c.speech && !c.speech.live))) update(c)
      }
    })
  })
}
