// Renders what render.py draws over the video, at 8 times its size in CSS pixels, so it stays sharp when the camera
// zooms in: a macOS-style arrow with a white outline and a soft shadow for the mouse, and a translucent fingertip for
// touch, the way a phone's screen recording shows touches.

import { writeFileSync } from 'node:fs'

import { chromium } from 'playwright-core'

const here = new URL('.', import.meta.url).pathname
const zoom = 8
// The arrow in CSS pixels, drawn with its tip at (6, 4) so the outline and the shadow have room.
const tip = { x: 6, y: 4 }
const size = { width: 32, height: 40 }
const arrow = `
<svg xmlns="http://www.w3.org/2000/svg" width="${size.width * zoom}" height="${size.height * zoom}" viewBox="0 0 ${size.width} ${size.height}">
  <defs>
    <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow dx="0" dy="1.2" stdDeviation="1.3" flood-color="#000" flood-opacity="0.32" />
    </filter>
  </defs>
  <g transform="translate(${tip.x} ${tip.y})" filter="url(#shadow)">
    <path d="M0 0V23.5L5.6 18.1L9.6 27.2L13.6 25.5L9.7 16.6H17.2Z" fill="#000" stroke="#fff" stroke-width="2.2" stroke-linejoin="round" paint-order="stroke" />
  </g>
</svg>`
// The fingertip in CSS pixels: a 34 pixel circle, centered in a square with room for its shadow.
const touch = { diameter: 34, size: 44 }
const fingertip = `
<svg xmlns="http://www.w3.org/2000/svg" width="${touch.size * zoom}" height="${touch.size * zoom}" viewBox="0 0 ${touch.size} ${touch.size}">
  <defs>
    <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow dx="0" dy="0.8" stdDeviation="1.4" flood-color="#000" flood-opacity="0.28" />
    </filter>
  </defs>
  <circle cx="${touch.size / 2}" cy="${touch.size / 2}" r="${touch.diameter / 2 - 1}" fill="#737373" fill-opacity="0.42" stroke="#fff" stroke-opacity="0.9" stroke-width="1.6" filter="url(#shadow)" />
</svg>`

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })

for (const [file, svg, width, height] of [
    ['cursor.png', arrow, size.width, size.height],
    ['touch.png', fingertip, touch.size, touch.size],
]) {
    const page = await browser.newPage({ viewport: { width: width * zoom, height: height * zoom } })
    await page.setContent(`<style>html,body{margin:0;background:transparent}</style>${svg}`)
    await page.screenshot({ path: `${here}${file}`, omitBackground: true })
    await page.close()
}

await browser.close()
writeFileSync(`${here}cursor.json`, JSON.stringify({ zoom, tip, size, touch }))
console.log('cursor.png and touch.png written')
