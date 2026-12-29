import { candidate, direct, type Translation } from '../translation.ts'
import { maxText } from '../room.ts'
import type { Report } from './diagnostics.ts'
import { readJsonResponse } from './response.ts'

export function translationBody({ input, source, target, gender }: Translation) {
  if (gender !== undefined && gender !== 'Male' && gender !== 'Female') return null
  if (!direct(source, target) || !input.trim() || input.length > maxText || /[\p{Surrogate}\p{Bidi_Control}]/u.test(input)) return null
  return JSON.stringify({
    input, model: 'sarvam-translate:v1', source_language_code: source, target_language_code: target,
    mode: 'formal', numerals_format: 'international',
    ...(gender && { speaker_gender: gender }),
  })
}

export async function translate(send: typeof fetch, key: string, translation: Translation, body: string,
  signal: AbortSignal, report: Report) {
  signal.throwIfAborted()
  const response = await send('https://api.sarvam.ai/translate', {
    method: 'POST', redirect: 'error', headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
    body, signal,
  })
  const data = await readJsonResponse(response, signal, 16_384)
  if (data.source_language_code !== translation.source || typeof data.translated_text !== 'string' ||
      ('target_language_code' in data && data.target_language_code !== translation.target)) return null
  // A well-formed provider response can still fail the meaning checks.
  // Keep it private, uncached and distinct from malformed JSON or an outage.
  return candidate(translation, data.translated_text) ?? report.fail('translate', 'unsafe', response.status)
}
