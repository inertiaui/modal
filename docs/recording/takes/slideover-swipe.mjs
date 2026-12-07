import { record } from '../recorder.mjs'
import { phone, playground, setStage } from '../stage.mjs'

// A slideover on a phone follows the finger toward its edge, and closes once the finger lets go past 30% of the way.
await record(
    'slideover-swipe',
    { url: playground('/articles/1'), before: setStage, ...phone, slow: Number(process.env.SLOW ?? 10) },
    async ({ wait, tap, drag, until, box }) => {
        await wait(0.9)
        await tap('a[href="/articles/1/comments"]')
        await until('[data-position="right"][data-inertiaui-modal-entered="true"]')
        await wait(1.4)

        // The finger lands on a comment and drags the panel halfway out, slowing down, and lets go.
        const panel = await box('[data-position="right"]')
        const at = { x: panel.x + panel.width * 0.3, y: panel.y + panel.height * 0.52 }
        const distance = panel.width * 0.5
        await drag((p) => ({ x: at.x + distance * (1 - (1 - p) ** 2.2), y: at.y + 10 * p }), 0.7, { hold: 0.12 })
        await wait(1.8)
    },
)
