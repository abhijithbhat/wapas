import type { Browser } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { constants, copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { stages, type Stage, type Take } from './capture.ts'
import { sampleRate } from '../../src/languages.ts'

// No credentials or debug settings in Chrome, FFmpeg or FFprobe.
export const childEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
  ['PATH', 'TMPDIR', 'HOME', 'LANG', 'USER', 'DISPLAY', 'XDG_RUNTIME_DIR', 'SystemRoot'].includes(name)))
const cli = (name: string, args: string[], cwd?: string) => execFileSync(name, args, {
  env: childEnv, encoding: 'utf8', cwd, stdio: ['ignore', 'pipe', 'pipe'], timeout: 120_000,
})

const stems = ['Demo', 'Social'] as const
const names = ['Thumbnail.png', ...stems.flatMap(s => [s + '.mp4', s + '.srt'])]
const basename = (real: boolean) => real ? 'Wapas-Live-' : 'Fixture-'
export function preflight(dir: string, real: boolean) {
  const encoders = cli('ffmpeg', ['-hide_banner', '-encoders'])
  cli('ffprobe', ['-version'])
  if (!encoders.includes(' libx264 ') || !encoders.includes(' aac ')) throw new Error('Encoders unavailable')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  if (names.some(n => existsSync(join(dir, basename(real) + n)))) throw new Error('Move previous exports before recording')
}

// Elapsed screen time is editorial. No provider wait is represented as a measurement.
const scenes: Record<Stage, [string, string, string, number, number]> = {
  record: ['Daughter', 'A question in Kannada.', 'She reviews her clip before sharing it with Saaras.', 3, 0],
  transcript: ['Daughter', 'She checks the words.', 'She reviews the Saaras transcript and uses the scripted question.', 4, 0],
  question: ['Appa', 'Sunday?', '“Dad, shall I come on Sunday?”', 3, 2.5],
  reading: ['Appa', 'He reads it in Malayalam.', 'The private translation sits beside the original question.', 5, 3],
  options: ['Appa', 'His words to choose.', 'Prism classifies the question. He can edit or skip the 105B suggestions.', 5, 0],
  draft: ['Appa', 'A private reply.', 'He starts a Kannada reply to Sunday. She can’t see it yet.', 4, 3],
  interrupt: ['Daughter', 'One more question.', '“Actually, should I come on Monday instead?”', 4, 3],
  paused: ['Appa', 'His draft stays with Sunday.', 'Wapas pauses sending. Appa chooses which question to answer.', 5, 3],
  review: ['Appa', 'He chooses Sunday.', 'He reviews the exact Kannada words and the stock voice before Speak.', 5, 0],
  play: ['Daughter', 'She presses Play.', '[Bulbul · synthetic Kannada voice] “Yes, after lunch.”', 7, 6],
  received: ['Daughter', 'One answer. Two days.', 'The answer stays with Sunday. Monday is still open.', 4, 1.5],
  check: ['Appa', 'Did she understand?', 'She asks, “You mean Monday after lunch?”', 5, 3.5],
  clarified: ['Daughter', 'Now he can clarify.', '“I meant Sunday after lunch. Monday is still undecided.”', 6, 4.5],
}

const clock = (seconds: number) => new Date(seconds * 1000).toISOString().slice(11, 23).replace('.', ',')
export function timeline(social: boolean, options: boolean, speechSeconds: number) {
  let time = 0
  return stages.flatMap(id => {
    const [role, title, words, full, short] = scenes[id]
    const length = social ? short : full
    const duration = id === 'play' ? Math.max(length, Math.ceil(speechSeconds + .5)) : length
    if (!duration) return []
    const start = time
    time += duration
    const caption = id === 'options' && !options ? 'No validated suggestions. Appa can still type his own words.' : words
    return [{ id, role, title, caption, start, end: time, duration }]
  })
}

const layout = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{background:#fbf5e9;color:#0b4236;font:500 34px -apple-system,system-ui,sans-serif;width:1920px;height:1080px;overflow:hidden}
header,footer{display:flex;align-items:center;justify-content:space-between}
header{margin:0 86px;height:142px;border-bottom:2px solid #bbc9b8}
header b{font-size:56px;letter-spacing:-3px}header span{font-weight:640}header i{font-style:normal;color:#a03d24}
main{display:grid;grid-template-columns:700px minmax(0,1fr);gap:54px;align-items:center;margin:0 86px;height:750px}
h1{font:normal 100px/1.1 Georgia,serif;letter-spacing:-5px;overflow-wrap:break-word}
h2{color:#ab4228;font:650 31px system-ui;letter-spacing:4px;text-transform:uppercase;margin-bottom:38px}
aside{font-size:32px;font-weight:620;margin-top:60px}
img{width:100%;height:680px;object-fit:contain;filter:drop-shadow(0 12px 17px #4e2b1415)}
footer{position:absolute;bottom:0;width:100%;height:188px;background:#073f35;color:#fff9ef;justify-content:center;
text-align:center;white-space:pre-line;padding:8px 80px;font-size:48px;line-height:1.28;font-weight:550}
</style><header><b>Wapas</b><i></i><span></span></header>
<main><div><h2></h2><h1></h1><aside>Built with Sarvam AI</aside></div><img alt=""></main><footer></footer>`

// Use isolated, consented application crops only. Recording starts after pairing.
// The owner microphone and desktop are never video or audio inputs to FFmpeg.
export async function render(browser: Browser, take: Take, dir: string, real: boolean) {
  preflight(dir, real)
  const prefix = basename(real)
  const work = mkdtempSync(join(tmpdir(), 'wapas-edit-'))
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  try {
    const speechSeconds = take.pcm.length / (sampleRate * 2)
    writeFileSync(join(work, 'reply.pcm'), take.pcm, { mode: 0o600 })
    await page.setContent(layout)
    const all = timeline(false, take.options, speechSeconds)
    for (const [index, scene] of [...all, all.find(s => s.id === 'paused')!].entries()) {
      const thumb = index === all.length
      const image = take.frames.get(scene.id)
      if (!image) throw new Error('Missing screen')
      const mode = !real ? 'SIMULATED TEST · FIXTURES' : thumb ? 'Live demo · Fictional conversation'
        : scene.id === 'received' ? 'Delivered · Bulbul stock voice'
        : (scene.id === 'check' || scene.id === 'clarified') ? 'Practice · Text only' : 'Live · Sarvam AI'
      const words = scene.caption
      await page.evaluate(async data => {
        const put = (selector: string, value: string) => { document.querySelector(selector)!.textContent = value }
        put('header i', data.mode)
        put('header span', data.thumb ? 'Kannada · Malayalam · English' : 'Fictional conversation · Edited')
        put('h2', data.thumb ? 'Sunday or Monday?' : data.role + '’s screen')
        put('h1', data.thumb ? 'Appa was still answering.' : data.title)
        put('footer', data.words)
        const screen = document.querySelector('img')!
        screen.src = 'data:image/png;base64,' + data.png
        await screen.decode()
        await document.fonts.ready
        for (const el of document.querySelectorAll('header, main, footer')) {
          if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) throw new Error('Overflow ' + data.id + ' ' + el.tagName + ' ' + el.scrollWidth + '/' + el.clientWidth + ' ' + el.scrollHeight + '/' + el.clientHeight)
        }
      }, { ...scene, words: thumb ? 'A new question can wait. His words stay with Sunday.' : words,
        mode, thumb, png: image.toString('base64') })
      await page.screenshot({ path: join(work, thumb ? 'Thumbnail.png' : scene.id + '.png') })
    }
    for (const stem of stems) {
      const plan = timeline(stem === 'Social', take.options, speechSeconds)
      const at = plan.find(s => s.id === 'play')!.start
      const duration = plan.at(-1)!.end
      writeFileSync(join(work, 'edit.txt'), plan.map(s => 'file ' + s.id + '.png\noption framerate 30\nduration ' + s.duration)
        .join('\n') + '\nfile clarified.png\noption framerate 30\n')
      writeFileSync(join(work, stem + '.srt'), plan.map((s, i) =>
        [i + 1, clock(s.start) + ' --> ' + clock(s.end), s.caption, ''].join('\n')).join('\n'))
      const file = stem + '.mp4'
      cli('ffmpeg', ['-v', 'error', '-nostdin', '-f', 'concat', '-safe', '0', '-i', 'edit.txt',
        '-f', 's16le', '-ar', String(sampleRate), '-ac', '1', '-i', 'reply.pcm',
        '-filter:a', 'adelay=' + (at * 1000 + 350) + ':all=1,apad', '-t', String(duration),
        '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-threads', '4', '-preset', 'veryfast', '-crf', '16',
        '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-movflags', '+faststart', file], work)
      const data = JSON.parse(cli('ffprobe', ['-v', 'error', '-of', 'json', '-show_streams', file], work))
      const [v, a] = data.streams
      if (v.codec_name !== 'h264' || a.codec_name !== 'aac' || v.width !== 1920 || v.height !== 1080 ||
          Number(v.nb_frames) !== duration * 30 || Math.abs(Number(a.duration) - duration) > .1) throw new Error('Export verification')
      cli('ffmpeg', ['-v', 'error', '-xerror', '-i', file, '-f', 'null', '-'], work)
    }
    for (const name of names) copyFileSync(join(work, name), join(dir, prefix + name), constants.COPYFILE_EXCL)
  } finally {
    await page.close().catch(() => {})
    rmSync(work, { recursive: true, force: true })
  }
}
