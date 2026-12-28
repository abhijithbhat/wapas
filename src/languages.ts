// Bulbul v4 Flash catalog. The first entry is the default for new stock selections.
export const languages = [
  { code: 'ml-IN', label: 'മലയാളം', english: 'Malayalam', script: /\p{Script=Malayalam}/u, voices: [
    { speaker: 'anagha_ml_companion', name: 'Anagha' },
    { speaker: 'midhun_ml_companion', name: 'Midhun' },
  ] },
  { code: 'kn-IN', label: 'ಕನ್ನಡ', english: 'Kannada', script: /\p{Script=Kannada}/u, voices: [
    { speaker: 'chaitra_kn_conversation', name: 'Chaitra' },
    { speaker: 'chetan_kn_conversation', name: 'Chetan' },
  ] },
  { code: 'en-IN', label: 'English', english: 'English', script: /\p{Script=Latin}/u, voices: [
    { speaker: 'sanchita_en_companion', name: 'Sanchita' },
    { speaker: 'dev_en_conversational', name: 'Dev' },
  ] },
  { code: 'hi-IN', label: 'हिन्दी', english: 'Hindi', script: /\p{Script=Devanagari}/u, voices: [
    { speaker: 'aditya_hi_conversational', name: 'Aditya' },
    { speaker: 'kavya_hi_conversational', name: 'Kavya' },
  ] },
  { code: 'ta-IN', label: 'தமிழ்', english: 'Tamil', script: /\p{Script=Tamil}/u, voices: [
    { speaker: 'vijay_ta_narration', name: 'Vijay' },
    { speaker: 'meenakshi_ta_narration', name: 'Meenakshi' },
  ] },
  { code: 'te-IN', label: 'తెలుగు', english: 'Telugu', script: /\p{Script=Telugu}/u, voices: [
    { speaker: 'charan_te_companion', name: 'Charan' },
    { speaker: 'kavitha_te_conversation', name: 'Kavitha' },
  ] },
  { code: 'mr-IN', label: 'मराठी', english: 'Marathi', script: /\p{Script=Devanagari}/u, voices: [
    { speaker: 'nilesh_mr_conversation', name: 'Nilesh' },
    { speaker: 'ishita_mr_conversational', name: 'Ishita' },
  ] },
  { code: 'bn-IN', label: 'বাংলা', english: 'Bengali', script: /\p{Script=Bengali}/u, voices: [
    { speaker: 'arnab_bn_conversation', name: 'Arnab' },
    { speaker: 'roopa_bn_conversational', name: 'Roopa' },
  ] },
  { code: 'gu-IN', label: 'ગુજરાતી', english: 'Gujarati', script: /\p{Script=Gujarati}/u, voices: [
    { speaker: 'bhavik_gu_conversation', name: 'Bhavik' },
    { speaker: 'pooja_gu_conversational', name: 'Pooja' },
  ] },
  { code: 'pa-IN', label: 'ਪੰਜਾਬੀ', english: 'Punjabi', script: /\p{Script=Gurmukhi}/u, voices: [
    { speaker: 'anand_pa_conversation', name: 'Anand' },
    { speaker: 'harpreet_pa_narration', name: 'Harpreet' },
  ] },
  { code: 'od-IN', label: 'ଓଡ଼ିଆ', english: 'Odia', script: /\p{Script=Oriya}/u, voices: [
    { speaker: 'niranjan_or_companion', name: 'Niranjan' },
    { speaker: 'rashmita_or_companion', name: 'Rashmita' },
  ] },
] as const

export type Language = (typeof languages)[number]['code']

// Sarvam uses od-IN. HTML and assistive technologies use BCP 47.
export function htmlLang(language: Language): string
export function htmlLang(language: Language | undefined): string | undefined
export function htmlLang(language: Language | undefined): string | undefined {
  return language === 'od-IN' ? 'or-IN' : language
}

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
