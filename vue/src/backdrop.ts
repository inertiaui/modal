import { animate, cancelAnimations, prefersReducedMotion, supportsWebAnimations } from '@inertiaui/vanilla'
import { computed, h, reactive, Teleport, Transition, type VNode } from 'vue'

import { getConfig } from '../../common'
import { backdropMotion } from '../../common/motion'

/**
 * The open blocking modals that show the backdrop. The whole stack shares
 * one backdrop, beneath the modals.
 */
const owners = reactive(new Set<string>())
const removals = new Map<string, ReturnType<typeof setTimeout>>()

const visible = computed(() => owners.size > 0)

export function toggleBackdrop(id: string, show: boolean): void {
    clearTimeout(removals.get(id))
    removals.delete(id)

    if (show) {
        owners.add(id)

        return
    }

    // Wait a moment, so a modal that replaces this one keeps the backdrop instead of fading it out and in again
    removals.set(
        id,
        setTimeout(() => {
            removals.delete(id)
            owners.delete(id)
        }),
    )
}

/**
 * Fade the backdrop in or out with the Web Animations API, over the duration
 * of its token. Unlike a CSS transition, a fade-out that starts as the fade-in
 * ends doesn't take the fade-in's end for its own.
 */
function fade(element: Element, show: boolean, done: () => void): void {
    const backdrop = element as HTMLElement

    if (!show) {
        backdrop.dataset.state = 'closed'
    }

    if (!supportsWebAnimations()) {
        done()

        return
    }

    // Read before the running animations go, so it fades out from where they left it, such as from a swipe
    const { keyframes, duration, easing } = backdropMotion(backdrop, show)

    cancelAnimations(backdrop)

    if (prefersReducedMotion()) {
        done()

        return
    }

    animate(backdrop, keyframes, { duration, easing, fill: show ? 'none' : 'forwards' }).then(done)
}

export function renderBackdrop(): VNode {
    return h(Teleport, { to: (getConfig('portal') as string | HTMLElement | null) ?? 'body' }, [
        h(
            Transition,
            {
                css: false,
                onEnter: (element: Element, done: () => void) => fade(element, true, done),
                // The backdrop leaves the render once it starts fading out
                onLeave: (element: Element, done: () => void) => fade(element, false, done),
            },
            () =>
                visible.value ? h('div', { class: 'im-backdrop bg-iui-modal-backdrop fixed inset-0 z-50', 'aria-hidden': 'true', 'data-state': 'open' }) : null,
        ),
    ])
}
