// Bulbul v4 Flash catalog. The first entry is the default for new stock selections.
export const languages = [
  { code: 'ml-IN', label: 'മലയാളം', voices: [
    { speaker: 'anagha_ml_companion', name: 'Anagha' },
    { speaker: 'midhun_ml_companion', name: 'Midhun' },
  ] },
  { code: 'kn-IN', label: 'ಕನ್ನಡ', voices: [
    { speaker: 'chaitra_kn_conversation', name: 'Chaitra' },
    { speaker: 'chetan_kn_conversation', name: 'Chetan' },
  ] },
  { code: 'en-IN', label: 'English', voices: [
    { speaker: 'sanchita_en_companion', name: 'Sanchita' },
    { speaker: 'dev_en_conversational', name: 'Dev' },
  ] },
] as const

export type Language = (typeof languages)[number]['code']
export type SpeakerPreferences = Readonly<Partial<Record<Language, string>>>

export function languageInfo(language: Language) {
  return languages.find(item => item.code === language)!
}

export function stockVoice(language: Language, id: string) {
  return languageInfo(language)?.voices.find(v => v.speaker === id)
}

export const speechLimit = 80
export const speechBytes = 240
export const sampleRate = 22050

export function speakable(text: string) {
  return !!text.trim() && !/\p{Surrogate}/u.test(text) && [...text].length <= speechLimit &&
    new TextEncoder().encode(text).length <= speechBytes
}
