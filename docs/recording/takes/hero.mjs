import { record } from '../recorder.mjs'
import { desktop, playground, setStage } from '../stage.mjs'

// The top of the Introduction: a modal, a nested modal that stacks on it in the default cascade style and reloads its
// parent's props as it closes, and a slideover.
const start = { x: 700, y: 380 }
const slow = Number(process.env.SLOW ?? 10)

await record('hero', { url: playground('/people'), before: setStage, ...desktop, start, slow }, async ({ page, wait, click, move }) => {
    // Waits for a modal without the half-second steps of until(), as the playground answers in 300 ms.
    const shown = (selector) => page.locator(selector).first().waitFor()

    await wait(0.6)
    await click('a[href="/people/3/edit"]')
    await shown('text=Edit Member')
    await wait(0.7)

    await click('a[href="/people/3/role"]')
    await shown('text=Change Role')
    await wait(0.7)
    await click('label:has-text("Admin")')
    await wait(0.2)
    await click('button:has-text("Save Role")')
    // The Change Role modal closes, and the Edit Member modal beneath reloads the role.
    await wait(1.4)
    await click('button[form="edit-member"]')
    await wait(0.8)

    await click('a[href="/people/invite"]')
    await shown('[data-position="right"][data-inertiaui-modal-entered="true"]')
    await page.keyboard.type('sofia@example.com', { delay: 40 * slow })
    await wait(0.2)
    await click('button:has-text("Send Invite")')
    await wait(1)

    // Back to where the hand started, so the loop starts over without a jump.
    await move(start)
    await wait(0.7)
})
