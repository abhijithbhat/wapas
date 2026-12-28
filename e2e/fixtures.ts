import { languages, type Language } from '../src/languages.ts'

// Keep the original bespoke garden, suggestions and private listening cases.
export const originalLanguages = languages.filter(l => l.code === 'en-IN' || l.code === 'kn-IN' || l.code === 'ml-IN')

// Exercise each interface with the original family scripts and its own language.
// The translation suite separately pairs every participant with every listener.
export function familyLocales(code: Language) {
  return languages.filter(l => l.code === code || originalLanguages.some(o => o.code === l.code))
}
