import { localized } from './locales/index.ts'
import type { Language } from '../languages.ts'

const english = {
  meaning: 'Yes, after lunch.', label: 'Prerecorded Kannada · Sarvam',
  voice: 'Sarvam Bulbul · Prerecorded synthetic voice', text: 'Text only',
  approve: 'Send reply', result: 'She can plan for Sunday after lunch. Monday is still open.',
  pause: 'Pause', resume: 'Resume', replay: 'Replay', stop: 'Stop',
  failed: 'Audio unavailable. You can still read the reply and check its meaning.',
}

export const recordingCopy: Record<Language, typeof english> = {
  ...localized('recordingCopy'),
  'en-IN': english,
  'kn-IN': {
    meaning: 'ಹೌದು, ಊಟದ ನಂತರ.', label: 'ಕನ್ನಡ · ಮೊದಲೇ ಧ್ವನಿಮುದ್ರಿಸಿದ Sarvam ಧ್ವನಿ',
    voice: 'Sarvam Bulbul · ಮೊದಲೇ ಧ್ವನಿಮುದ್ರಿಸಿದ ಕೃತಕ ಧ್ವನಿ', text: 'ಪಠ್ಯ ಮಾತ್ರ',
    approve: 'ಉತ್ತರ ಕಳುಹಿಸಿ', result: 'ಭಾನುವಾರ ಊಟದ ನಂತರ ಬರಬಹುದೆಂದು ಅವಳಿಗೆ ತಿಳಿಯುತ್ತದೆ. ಸೋಮವಾರದ ಪ್ರಶ್ನೆ ಇನ್ನೂ ಬಾಕಿ ಇದೆ.',
    pause: 'ವಿರಾಮ', resume: 'ಮುಂದುವರಿಸಿ', replay: 'ಮತ್ತೆ ಕೇಳಿ', stop: 'ನಿಲ್ಲಿಸಿ',
    failed: 'ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಉತ್ತರ ಓದಿ ಅರ್ಥವನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಬಹುದು.',
  },
  'ml-IN': {
    meaning: 'അതെ, ഉച്ചഭക്ഷണത്തിന് ശേഷം.', label: 'കന്നഡ · നേരത്തേ റെക്കോർഡ് ചെയ്ത Sarvam ശബ്ദം',
    voice: 'Sarvam Bulbul · നേരത്തേ റെക്കോർഡ് ചെയ്ത കൃത്രിമ ശബ്ദം', text: 'എഴുത്ത് മാത്രം',
    approve: 'മറുപടി അയയ്ക്കുക', result: 'ഞായറാഴ്ച ഉച്ചഭക്ഷണത്തിന് ശേഷം വരാമെന്ന് അവൾക്കറിയാം. തിങ്കളാഴ്ചയുടെ ചോദ്യം ബാക്കിയാണ്.',
    pause: 'താൽക്കാലികമായി നിർത്തുക', resume: 'തുടരുക', replay: 'വീണ്ടും കേൾക്കുക', stop: 'നിർത്തുക',
    failed: 'ശബ്ദം ലഭ്യമല്ല. മറുപടി വായിച്ച് അർഥം ഉറപ്പാക്കാം.',
  },
}
