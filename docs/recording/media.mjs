// Records the demo videos of the docs from the playground, in light and dark mode. Each take in takes/ drives the
// playground in Chromium, render.py renders it, and this script encodes it as a loop into public/media, with a smaller
// loop for small screens and a poster, and writes its size to .vitepress/theme/media.json for the DemoMedia component.
// Usage: pnpm run docs:media [name ...]
// Needs Python 3, ffmpeg with libx264, ImageMagick with WebP, and Playwright's Chromium (pnpm exec playwright-core
// install chromium). A take records for a few minutes and renders for a few more.
//
// To check a take first, preview the playground (vite preview --config playground/vite.config.mjs), record it fast
// with SLOW=4 node takes/NAME.mjs, and render stills at a few times from recording/ with
// ../node_modules/.cache/recording/venv/bin/python stills.py ../node_modules/.cache/recording/captures/NAME-light /tmp/stills 2 5

import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { build, preview } from 'vite'

import { work } from './recorder.mjs'

const here = new URL('.', import.meta.url).pathname
const docs = join(here, '..')
const output = join(docs, 'public/media')
const manifestPath = join(docs, '.vitepress/theme/media.json')
const playground = join(docs, 'playground/vite.config.mjs')
const python = join(work, 'venv/bin/python')
const fps = 60
// The most a loop may weigh, in bytes.
const budget = 1_500_000
// The last half second crossfades into the first frame, so the loop restarts without a jump.
const fade = 0.5

function run(command, args, env = {}) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, { cwd: here, stdio: 'inherit', env: { ...process.env, ...env } })
        child.on('error', reject)
        child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} exited with ${code}`))))
    })
}

function frames(video) {
    return Number(
        execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', video]),
    )
}

/**
 * Encodes the rendered take as a loop, at the given width, with the lowest CRF from 18 up that keeps it in the budget.
 * The first frame comes from the take itself, so the crossfade keeps its colors.
 */
function encode(master, path, width, crf = 18) {
    const offset = (frames(master) / fps - fade).toFixed(3)
    const graph = [
        `[0:v]settb=AVTB[a]`,
        `[1:v]trim=end_frame=1,loop=loop=${Math.round(fade * fps) - 1}:size=1,setpts=N/${fps}/TB,fps=${fps},settb=AVTB[b]`,
        `[a][b]xfade=transition=fade:duration=${fade}:offset=${offset},scale=${width}:-2:flags=lanczos[v]`,
    ].join(';')

    // prettier-ignore
    execFileSync('ffmpeg', [
        '-v', 'error', '-y', '-i', master, '-i', master, '-filter_complex', graph, '-map', '[v]', '-an',
        '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', String(crf), '-profile:v', 'high', '-pix_fmt', 'yuv420p',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-movflags', '+faststart', path,
    ])

    return statSync(path).size > budget ? encode(master, path, width, crf + 2) : crf
}

async function take(name, theme, url) {
    const capture = join(work, 'captures', `${name}-${theme}`)
    const master = join(work, 'videos', `${name}-${theme}.mp4`)
    const base = join(output, `${name}-${theme}`)

    await run('node', [`takes/${name}.mjs`], { DEMO_URL: url, MEDIA_THEME: theme })
    await run(python, ['-I', 'despike.py', capture])
    await run(python, ['render.py', capture, master])

    const { output: width, width: viewportWidth, height: viewportHeight } = JSON.parse(readFileSync(join(capture, 'timeline.json'), 'utf8'))
    const height = Math.round((width * viewportHeight) / viewportWidth / 2) * 2
    // Screens below 640 pixels show a loop at most 591 pixels wide: half the width of a desktop loop, and 480 pixels of
    // a phone's, the source DemoMedia picks for them, keep it sharp.
    const small = Math.min(width, Math.max(480, Math.round(width / 4) * 2))
    const crf = encode(master, `${base}.mp4`, width)
    const smallCrf = encode(master, `${base}-sm.mp4`, small, crf + 2)

    // The poster is the first frame, which the loop starts on.
    const stills = mkdtempSync(join(tmpdir(), 'docs-media-'))
    await run(python, ['stills.py', capture, stills, '0'])
    // prettier-ignore
    execFileSync('magick', [
        join(stills, '000.0.png'), '-resize', `${Math.min(1280, width)}x>`, '-quality', '82',
        '-define', 'webp:method=6', '-define', 'webp:use-sharp-yuv=true', `${base}.webp`,
    ])
    rmSync(stills, { recursive: true })

    const kb = (file) => `${Math.round(statSync(file).size / 1024)} KB`
    console.log(`${name} (${theme}): ${width}x${height}, ${kb(`${base}.mp4`)} at CRF ${crf}, ${small} wide ${kb(`${base}-sm.mp4`)} at CRF ${smallCrf}`)

    return { width, height }
}

const names = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(join(here, 'takes')).map((file) => file.replace(/\.mjs$/, ''))
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}

if (!existsSync(python)) {
    execFileSync('python3', ['-m', 'venv', join(work, 'venv')], { stdio: 'inherit' })
    execFileSync(python, ['-m', 'pip', 'install', '--quiet', '-r', join(here, 'requirements.txt')], { stdio: 'inherit' })
}

mkdirSync(output, { recursive: true })
mkdirSync(join(work, 'videos'), { recursive: true })

await build({ configFile: playground, logLevel: 'warn' })
const server = await preview({ configFile: playground, logLevel: 'warn', preview: { host: '127.0.0.1', port: 4173 } })

try {
    for (const name of names) {
        readdirSync(output)
            .filter((file) => file.startsWith(`${name}-light`) || file.startsWith(`${name}-dark`))
            .forEach((file) => rmSync(join(output, file)))

        for (const theme of ['light', 'dark']) {
            manifest[name] = { ...manifest[name], video: true, [theme]: await take(name, theme, server.resolvedUrls.local[0]) }
            writeFileSync(manifestPath, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 4) + '\n')
        }
    }
} finally {
    await server.close()
}
