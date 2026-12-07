// What the takes share: the playground's address, set DEMO_URL when it runs elsewhere, and the look of the videos.

import { readFileSync } from 'node:fs'

export const base = process.env.DEMO_URL ?? 'http://127.0.0.1:4173/inertia-modal/docs/playground/'

/** The playground at one of its paths, such as /team. */
export const playground = (path) => `${base}?path=${encodeURIComponent(path)}`

/**
 * A phone with a touch screen, the size of Safari's page on an iPhone, recorded at its pixel density and rendered at
 * 720 pixels wide, so it shows at 360 pixels in the docs.
 */
export const phone = { touch: true, width: 390, height: 720, scale: 3, output: 720 }

/** A desktop browser as wide as the docs' content, rendered at twice its size, so it shows at full size in the docs. */
export const desktop = { width: 960, height: 600, scale: 2, output: 1920 }

const inter = readFileSync(new URL('../node_modules/vitepress/dist/client/theme-default/fonts/inter-roman-latin.woff2', import.meta.url)).toString('base64')

/**
 * Renders the playground in Inter, the font of the docs, which looks like the system font of a Mac, instead of the
 * system font of the machine that records, which on Linux is DejaVu Sans. The text caret stays on: Chromium blinks it
 * in real time while the page runs slower, so a blinking caret would flicker in the video.
 */
export async function setStage({ page }) {
    await page.addStyleTag({
        content: `
            @font-face { font-family: Inter; font-weight: 100 900; font-display: block; src: url(data:font/woff2;base64,${inter}) format('woff2'); }
            :root { --font-sans: Inter, ui-sans-serif, system-ui, sans-serif; }
            * { caret-animation: manual; }
        `,
    })
    await page.evaluate(() => document.fonts.load('500 14px Inter').then(() => document.fonts.ready))
}
