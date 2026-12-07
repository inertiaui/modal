import { record } from '../recorder.mjs'
import { phone, playground, setStage } from '../stage.mjs'

// A modal with sheet-below="sm" opens as a bottom sheet on a phone. A short drag springs back, and a swipe closes it.
await record(
    'sheet-swipe',
    { url: playground('/articles/1'), before: setStage, ...phone, slow: Number(process.env.SLOW ?? 10) },
    async ({ wait, tap, drag, until, box }) => {
        await wait(0.9)
        await tap('a[href="/articles/1/share"]')
        await until('[data-sheet][data-inertiaui-modal-entered="true"]')
        await wait(1.2)

        // The finger lands on the sheet's title, drags it down a little, and lets go: the sheet springs back.
        const sheet = await box('[data-sheet]')
        const at = { x: sheet.x + sheet.width * 0.38, y: sheet.y + 64 }
        const short = sheet.height * 0.2
        await drag((p) => ({ x: at.x + 2 * p, y: at.y + short * p * p * (3 - 2 * p) }), 0.5, { hold: 0.25 })
        await wait(1)

        // A swipe that speeds up and lets go moving, which closes the sheet, before the finger reaches the screen's edge.
        const far = Math.min(sheet.height * 0.85, phone.height - 24 - at.y)
        await drag((p) => ({ x: at.x + 6 * p, y: at.y + far * p ** 1.8 }), 0.42)
        await wait(1.8)
    },
)
