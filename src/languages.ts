export const languages = [
  { code: 'ml-IN', label: 'മലയാളം' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
  { code: 'en-IN', label: 'English' },
] as const

export type Language = (typeof languages)[number]['code']
