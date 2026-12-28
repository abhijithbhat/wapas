import { hi } from './hi.ts'
import { ta } from './ta.ts'
import { te } from './te.ts'
import { mr } from './mr.ts'
import { bn } from './bn.ts'
import { gu } from './gu.ts'
import { pa } from './pa.ts'
import { od } from './od.ts'

const locales = {
  'hi-IN': hi,
  'ta-IN': ta,
  'te-IN': te,
  'mr-IN': mr,
  'bn-IN': bn,
  'gu-IN': gu,
  'pa-IN': pa,
  'od-IN': od,
} satisfies Record<string, typeof hi>

export function localized<K extends keyof typeof hi>(section: K) {
  return Object.fromEntries(Object.entries(locales).map(([code, locale]) => [code, locale[section]])) as
    Record<keyof typeof locales, (typeof hi)[K]>
}
