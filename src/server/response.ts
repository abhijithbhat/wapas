import { ProviderError } from './diagnostics.ts'

export async function readJsonResponse(response: Response, signal: AbortSignal, limit: number) {
  if (response.status !== 200 || !response.body ||
      Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel()
    throw new ProviderError(response.status === 429 ? 'rate' : response.status === 200 ? 'response' : 'http', response.status)
  }
  const chunks = []
  let size = 0
  const reader = response.body.getReader()
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      signal.throwIfAborted()
      size += value.length
      if (size > limit) throw new ProviderError('response', 200)
      chunks.push(value)
    }
  } finally { await reader.cancel() }
  let data: unknown
  try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  catch { throw new ProviderError('response', 200) }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new ProviderError('response', 200)
  return data as Record<string, unknown>
}
