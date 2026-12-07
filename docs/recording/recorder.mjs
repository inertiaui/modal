// Records a scripted, human-paced run through a page as a timeline of full-resolution frames.
//
// The page runs SLOW times slower than real time (its timers, clock, CSS and JS animations), and the recorder
// captures screenshots as fast as it can, so each frame lands about 1/60 s apart in the page's own time. Every
// time in this file's API is in that page time, in seconds. render.py turns the timeline into the final video and
// draws the camera and the cursor, or the fingertip of a touch take.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleepReal } from 'node:timers/promises'

import { chromium } from 'playwright-core'

const here = new URL('.', import.meta.url).pathname

// Outside the docs, which VitePress would otherwise scan for pages.
export const work = process.env.MEDIA_WORK ?? join(here, '../node_modules/.cache/recording')

/**
 * Records a take in the light or dark theme, MEDIA_THEME by default, to captures/NAME-THEME. A touch take runs on a
 * phone: it taps and swipes with a finger instead of moving a mouse. `output` is the width of the rendered video.
 */
export async function record(
    name,
    {
        url,
        start,
        before,
        width = 1280,
        height = 800,
        scale = 4,
        output = 1920,
        slow = Number(process.env.SLOW ?? 40),
        quality = 92,
        latency = {},
        avoid = [],
        touch = false,
        theme = process.env.MEDIA_THEME ?? 'light',
    },
    script,
) {
    const dir = join(work, 'captures', `${name}-${theme}`)
    rmSync(dir, { recursive: true, force: true })
    mkdirSync(join(dir, 'frames'), { recursive: true })

    const browser = await chromium.launch({
        executablePath: process.env.CHROMIUM_PATH,
        args: [
            '--hide-scrollbars',
            // Linux font hinting rounds glyph advances to whole pixels, so text renders unhinted, like it does on macOS.
            '--font-render-hinting=none',
            // A desktop mouse, so hover styles apply, or a touch screen without hover.
            touch
                ? '--blink-settings=primaryHoverType=1,availableHoverTypes=1,primaryPointerType=2,availablePointerTypes=2'
                : '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4',
        ],
    })
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: theme, hasTouch: touch, isMobile: touch })
    await context.addInitScript(`window.__SLOW__ = ${slow};\n${readFileSync(join(here, 'clock.js'), 'utf8')}`)
    const page = await context.newPage()
    // Waits are in real time, which runs SLOW times faster than the page.
    page.setDefaultTimeout(30_000 * slow)

    // The server's own latency, slowed down with everything else: each request waits so its round trip takes the
    // given page time.
    for (const [pattern, seconds] of Object.entries(latency)) {
        await page.route(pattern, async (route) => {
            await sleepReal(seconds * 1000 * slow)
            await route.continue()
        })
    }

    const cdp = await context.newCDPSession(page)
    const slowAnimations = async () => {
        await cdp.send('Animation.enable')
        await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / slow })
    }

    let t0 = 0
    const now = () => (performance.now() - t0) / 1000 / slow
    const timeline = { width, height, scale, output, touch, frames: [], cursor: [], clicks: [], touches: [], camera: [], marks: {} }
    // Where the hand already is when the video starts: near the first thing it does, never across the app.
    let pointer = start ?? { x: width * 0.55, y: height * 0.62 }
    let recording = false
    let writes = []

    async function captureLoop() {
        let index = 0
        while (recording) {
            const before = now()
            const { data } = await cdp.send('Page.captureScreenshot', {
                format: 'jpeg',
                quality,
                optimizeForSpeed: true,
                clip: { x: 0, y: 0, width, height, scale },
            })
            const file = `${String(index++).padStart(5, '0')}.jpg`
            timeline.frames.push({ t: (before + now()) / 2, file })
            writes.push(writeFile(join(dir, 'frames', file), Buffer.from(data, 'base64')))
        }
    }

    // The same take always gets the same small variations, so a re-record only changes what the script changed.
    const random = seeded(name)
    const between = (low, high) => low + (high - low) * random()

    /** Follows a path (a function of 0..1 to a point) over the given page time: logs it for the rendered cursor,
     * which follows it exactly, and moves the real mouse along it closely enough for hover states. */
    async function follow(path, time, { step = 30 } = {}) {
        const start = now()
        for (let i = 0; i <= Math.ceil(time * 120); i++) {
            const p = Math.min(i / (time * 120), 1)
            timeline.cursor.push({ t: start + p * time, ...path(p) })
        }
        while (true) {
            const p = Math.min((now() - start) / time, 1)
            const point = path(p)
            await page.mouse.move(point.x, point.y)
            if (p >= 1) break
            await sleepReal(step)
        }
        pointer = path(1)
    }

    /** Waits, with the hand resting on the mouse: the pointer drifts a few pixels, slowly, the way it does. */
    async function wait(seconds, { still = false } = {}) {
        // A finger that doesn't touch the screen isn't anywhere.
        if (still || touch || seconds < 0.5) return sleepReal(seconds * 1000 * slow)
        const from = { ...pointer }
        const drift = { x: between(-3, 3), y: between(-2.5, 2.5) }
        const wobble = { x: between(0.8, 1.6), y: between(0.6, 1.4), px: between(0, 6), py: between(0, 6) }
        await follow(
            (p) => {
                const settle = p * p * (3 - 2 * p)
                return {
                    x: from.x + drift.x * settle + Math.sin(wobble.px + p * seconds * wobble.x) * 0.7 * Math.sin(Math.PI * p),
                    y: from.y + drift.y * settle + Math.sin(wobble.py + p * seconds * wobble.y) * 0.5 * Math.sin(Math.PI * p),
                }
            },
            seconds,
            { step: 120 },
        )
    }

    async function box(selector) {
        const locator = typeof selector === 'string' ? page.locator(selector).first() : selector
        await locator.waitFor({ state: 'visible' })
        return locator.boundingBox()
    }

    /** Where a person would point at a box: near its center, never exactly on it. */
    function pointIn(rect) {
        return {
            x: rect.x + rect.width * between(0.43, 0.57),
            y: rect.y + rect.height * between(0.44, 0.58),
        }
    }

    // A person's pointer: it speeds up fast and slows down long, follows a slight arc that differs every time, takes
    // longer for longer trips (Fitts' law), and on long trips settles the last few pixels after a barely visible
    // overshoot.
    async function move(target, { duration, offset = { x: 0, y: 0 } } = {}) {
        const aim = typeof target === 'object' && 'x' in target && !('width' in target) ? { ...target } : pointIn(await box(target))
        aim.x += offset.x
        aim.y += offset.y
        const from = { ...pointer }
        const distance = Math.hypot(aim.x - from.x, aim.y - from.y)
        if (distance < 1) return
        const time = duration ?? (0.2 + 0.14 * Math.log2(1 + distance / 24)) * between(0.92, 1.1)
        const direction = { x: (aim.x - from.x) / distance, y: (aim.y - from.y) / distance }
        const overshoot = distance > 360 ? Math.min(distance * between(0.006, 0.012), 7) : 0
        const end = { x: aim.x + direction.x * overshoot, y: aim.y + direction.y * overshoot }
        const bend = between(0.03, 0.08) * (random() < 0.7 ? 1 : -1)
        const control = {
            x: from.x + (end.x - from.x) * between(0.4, 0.55) - (end.y - from.y) * bend,
            y: from.y + (end.y - from.y) * between(0.4, 0.55) + (end.x - from.x) * bend,
        }
        // A minimum-jerk profile on a time scale bent towards the start: the peak speed comes early, the landing is slow.
        const minimumJerk = (u) => u * u * u * (10 - 15 * u + 6 * u * u)
        const ease = (p) => minimumJerk(p ** 0.82)
        await follow((p) => {
            const e = ease(p)
            return {
                x: (1 - e) ** 2 * from.x + 2 * (1 - e) * e * control.x + e ** 2 * end.x,
                y: (1 - e) ** 2 * from.y + 2 * (1 - e) * e * control.y + e ** 2 * end.y,
            }
        }, time)
        if (overshoot > 0) {
            const back = { ...pointer }
            await follow(
                (p) => {
                    const e = minimumJerk(p)
                    return { x: back.x + (aim.x - back.x) * e, y: back.y + (aim.y - back.y) * e }
                },
                between(0.24, 0.32),
            )
        }
    }

    /** Moves the pointer to empty space and leaves it there. Anything that happens next on its own, such as a
     * notification arriving, must not look like the pointer caused it, so resting on a control, an image, or one of
     * the take's `avoid` selectors fails the take. */
    async function rest(point) {
        await move(point)
        const under = await page.evaluate(({ x, y, selector }) => document.elementFromPoint(x, y)?.closest(selector)?.outerHTML.slice(0, 120) ?? null, {
            ...pointer,
            selector: ['button, a, input, select, textarea, label, [role="button"], [title], img, svg[role="img"]', ...avoid].join(', '),
        })
        if (under) throw new Error(`The pointer rests on ${under} at ${Math.round(pointer.x)}, ${Math.round(pointer.y)}`)
    }

    /** Waits with the hand resting on the mouse until the selector shows, and returns when it showed, in page time. */
    async function until(selector) {
        let shown = null
        const visible = page
            .locator(selector)
            .first()
            .waitFor({ state: 'visible' })
            .then(() => (shown = now()))
        while (shown === null) await wait(0.5)
        await visible
        return shown
    }

    async function click(target, options) {
        if (target) {
            await move(target, options)
            // A beat to read the button before pressing it.
            await sleepReal(between(0.12, 0.3) * 1000 * slow)
        }
        timeline.clicks.push({ t: now() })
        await page.mouse.down()
        await sleepReal(between(0.07, 0.11) * 1000 * slow)
        await page.mouse.up()
    }

    /** Moves the camera so the box (in CSS pixels) fills the frame, with padding, or back to the whole page. With a
     * zoom, the frame is that much smaller than the page; with align 'top', a box taller than that keeps its top in
     * view, such as a panel whose header and first rows matter. */
    function camera(target, { zoom, duration = 0.8, padding = 40, align, at } = {}) {
        timeline.camera.push({ t: at ?? now(), duration, target: target ?? null, zoom: zoom ?? null, padding, align: align ?? null })
    }

    function mark(name) {
        timeline.marks[name] = now()
    }

    /** Scrolls what is under the pointer by dy CSS pixels over the given page time, eased like a trackpad swipe. */
    async function scroll(dy, seconds = 0.9) {
        const start = now()
        let done = 0
        while (true) {
            const p = Math.min((now() - start) / seconds, 1)
            const target = dy * (1 - (1 - p) ** 3)
            const step = Math.round(target - done)
            if (step !== 0) {
                await page.mouse.wheel(0, step)
                done += step
            }
            if (p >= 1) break
            await sleepReal(16 * slow)
        }
    }

    function touchEvent(type, point) {
        return cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: type === 'touchEnd' ? [] : [{ x: point.x, y: point.y, radiusX: 8, radiusY: 8, force: 1, id: 0 }],
        })
    }

    /** Taps a selector, or a point, with a finger: it lands near the center, never exactly on it. */
    async function tap(target) {
        const at = typeof target === 'object' && 'x' in target && !('width' in target) ? { ...target } : pointIn(await box(target))
        const start = now()
        pointer = at
        timeline.cursor.push({ t: start, ...at })
        await touchEvent('touchStart', at)
        await sleepReal(between(0.07, 0.11) * 1000 * slow)
        await touchEvent('touchEnd', at)
        timeline.touches.push({ start, end: now(), ...at })
    }

    /**
     * Drags a finger along a path, a function of 0..1 to a point, over the given page time, and lifts it after
     * `hold` seconds at the end. It moves at 120 Hz, the touch rate of a phone, so the page measures the speed it
     * lets go with, which decides whether a swipe is a flick.
     */
    async function drag(path, time, { hold = 0 } = {}) {
        const start = now()
        pointer = path(0)
        for (let i = 0; i <= Math.ceil(time * 120); i++) {
            const p = Math.min(i / (time * 120), 1)
            timeline.cursor.push({ t: start + p * time, ...path(p) })
        }
        await touchEvent('touchStart', pointer)
        while (true) {
            const p = Math.min((now() - start) / time, 1)
            pointer = path(p)
            await touchEvent('touchMove', pointer)
            if (p >= 1) break
            await sleepReal((1000 / 120) * slow)
        }
        if (hold) {
            await sleepReal(hold * 1000 * slow)
        }
        const end = now()
        timeline.cursor.push({ t: end, ...pointer })
        await touchEvent('touchEnd', pointer)
        timeline.touches.push({ start, end, ...pointer })
    }

    await page.goto(url)
    await slowAnimations()
    if (!touch) await page.mouse.move(pointer.x, pointer.y)
    await page.waitForLoadState('networkidle')
    // Sets the stage before the first frame, such as notifications that arrived earlier.
    if (before) {
        await before({ page })
        await page.waitForLoadState('networkidle')
        if (!touch) await page.mouse.move(pointer.x, pointer.y)
    }
    await sleepReal(500)

    t0 = performance.now()
    recording = true
    const loop = captureLoop()
    timeline.cursor.push({ t: 0, ...pointer })

    try {
        await script({ page, wait, move, rest, until, click, tap, drag, box, camera, mark, now, scroll })
    } finally {
        timeline.duration = now()
        recording = false
        await loop
        await Promise.all(writes)
        writeFileSync(join(dir, 'timeline.json'), JSON.stringify(timeline))
        await browser.close()
    }

    const gaps = timeline.frames.slice(1).map((frame, index) => frame.t - timeline.frames[index].t)
    console.log(
        `${name}: ${timeline.frames.length} frames over ${timeline.duration.toFixed(1)} s, ` +
            `${(timeline.frames.length / timeline.duration).toFixed(0)} fps, longest gap ${(Math.max(...gaps) * 1000).toFixed(0)} ms`,
    )

    return dir
}

/** A small seeded random number generator (mulberry32), seeded from a string. */
function seeded(text) {
    let state = [...text].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 2654435761), 1779033703) >>> 0
    return () => {
        state = (state + 0x6d2b79f5) >>> 0
        let t = state
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

export function centerOf(rect) {
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
}

/** The smallest box around several boxes. */
export function around(...rects) {
    const x = Math.min(...rects.map((rect) => rect.x))
    const y = Math.min(...rects.map((rect) => rect.y))
    return {
        x,
        y,
        width: Math.max(...rects.map((rect) => rect.x + rect.width)) - x,
        height: Math.max(...rects.map((rect) => rect.y + rect.height)) - y,
    }
}
