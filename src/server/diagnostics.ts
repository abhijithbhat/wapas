import type { Response } from 'express'

// Only closed categories and an upstream numeric status may cross this boundary.
// Never retain or log a request, provider body, identifier, URL or thrown message.
export type Stage = 'voice' | 'saaras' | 'translate' | 'bulbul' | 'suggestions' | 'prism' | 'drafts'
export type Issue = 'validation' | 'consent' | 'stale' | 'busy' | 'rate' | 'limit' | 'timeout' |
  'language' | 'empty' | 'http' | 'unavailable' | 'response' | 'unsafe' | 'uncertain' | 'cancelled'

export class ProviderError extends Error {
  readonly issue: Issue
  readonly status: number
  constructor(issue: Issue, status: number) {
    super(issue)
    this.issue = issue
    this.status = status
  }
}

export function diagnostic(stage: Stage, issue: Issue, status?: number) {
  if (process.env.NODE_ENV === 'production' && issue !== 'cancelled') {
    console.warn('Wapas service', { stage, issue, ...(status && { status }) })
  }
}

// One report per invocation, even when two requests race within a room.
export class Report {
  issue?: Issue
  stage?: Stage
  fail(stage: Stage, issue: Issue, status?: number) {
    this.issue = issue
    this.stage = stage
    diagnostic(stage, issue, status)
    return null
  }
  reject(res: Response, code: number, fallback: Issue = 'unavailable') {
    if (!this.issue) this.fail('voice', fallback)
    if (!res.destroyed && !res.headersSent) {
      res.set('X-Wapas-Stage', this.stage!).set('X-Wapas-Issue', this.issue!).sendStatus(code)
    }
  }
}
