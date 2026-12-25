import { detectReplyLanguage } from './detect.ts'
import { speakable, type Language } from './languages.ts'

export const personalLine: Record<Language, string> = {
  'kn-IN': 'ಭಾನುವಾರ ಬನ್ನಿ.',
  'ml-IN': 'ഞായറാഴ്ച വരൂ.',
  'en-IN': 'Come on Sunday.',
}

// Be conservative for the beta. A script check cannot prove intelligibility.
const script: Record<Language, RegExp> = {
  'kn-IN': /\p{Script=Kannada}/u,
  'ml-IN': /\p{Script=Malayalam}/u,
  'en-IN': /\p{Script=Latin}/u,
}
export function personalText(language: Language, text: string) {
  if (!speakable(text)) return false
  const letters = text.match(/\p{L}/gu)
  if (!letters || !script[language] || !letters.every(letter => script[language].test(letter))) return false
  const detected = detectReplyLanguage(text)
  return !detected || detected === language
}
