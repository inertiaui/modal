import { createSwipeDismiss, prefersReducedMotion, supportsWebAnimations, type SwipeEdge } from '@inertiaui/vanilla'

import { dismiss, isLastBlockingModal } from './dialog'
import { swipeMotion, towardEdge, type Motion, type SwipeRelease } from './motion'
import type { Modal } from './stack'
import { setSwipeProgress } from './stackLayout'

export type { SwipeEdge }

const edges: SwipeEdge[] = ['left', 'right', 'top', 'bottom']

export interface SwipeOptions {
    modal: Modal
    /** The panel, which the swipe starts on. */
    panel: HTMLElement
    /** The element that follows the pointer, which the enter and leave transitions animate. */
    wrapper: HTMLElement
    /** The edge the panel closes toward, read as a press starts. Null when it can't be swiped. */
    edge: () => SwipeEdge | null
    /** The options that may keep the modal open, read as the user lets go. */
    options: () => { closeExplicitly: boolean; closeOnEscape: boolean; closeOnClickOutside: boolean }
}

/**
 * Where the panels that a swipe closed were let go, until their leave transition takes over.
 */
const releases = new WeakMap<HTMLElement, SwipeRelease>()

/**
 * Let the user swipe the panel toward its edge with touch or a pen to close
 * it. The panel follows the pointer, the backdrop fades and the panels
 * beneath move back along with it, and letting go past a threshold, or with
 * a flick, closes the modal with the swipe reason, through its beforeClose
 * callbacks. Otherwise, or when closeExplicitly or a callback keeps it open,
 * the panel springs back. A mouse never swipes, so it keeps selecting text,
 * and the data-inertiaui-no-swipe attribute marks elements a swipe never
 * starts on. Returns a function that stops it.
 */
export function createSwipe({ modal, panel, wrapper, edge, options }: SwipeOptions): () => void {
    /** The backdrop and its fade, which follows the swipe while this modal is the last one that blocks the page. */
    let fade: { backdrop: HTMLElement; animation: Animation } | null = null

    const swipe = createSwipeDismiss(panel, {
        edges: () => {
            const side = modal.isOpen && modal.onTopOfStack && modal.entered ? edge() : null

            return side ? [side] : null
        },
        pointerTypes: ['touch', 'pen'],
        ignore: '[data-inertiaui-no-swipe]',
        size: (side) => (side === 'left' || side === 'right' ? wrapper.offsetWidth : wrapper.offsetHeight),
        onStart() {
            if (!modal.isOpen) {
                return false
            }

            panel.dataset.swiping = ''

            const backdrop = isLastBlockingModal(modal) ? panel.ownerDocument.querySelector<HTMLElement>('.im-backdrop[data-state="open"]') : null

            if (backdrop && supportsWebAnimations()) {
                fade = { backdrop, animation: backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, fill: 'both' }) }
                fade.animation.pause()
            }
        },
        onMove({ edge, offset, size }) {
            if (!modal.isOpen) {
                // Closed meanwhile, such as by the server
                swipe.cancel()

                return
            }

            const progress = Math.min(offset / size, 1)

            wrapper.style.transform = towardEdge(edge, offset)
            setSwipeProgress(modal, progress)

            if (fade) {
                fade.animation.currentTime = progress * 1000
            }
        },
        onEnd({ edge, offset, size, velocity }, dismissed) {
            const release: SwipeRelease = { edge, offset, size, speed: velocity }

            delete panel.dataset.swiping

            if (dismissed && modal.isOpen) {
                close(release)
            } else {
                springBack(release)
            }
        },
    })

    /**
     * Close the modal from where the user let go, or spring back when it stays open.
     */
    function close(release: SwipeRelease): void {
        releases.set(wrapper, release)
        dismiss(modal, 'swipe', options(), panel)

        if (modal.state === 'open') {
            // Kept open, or a before-close callback still decides, such as with a confirm dialog
            releases.delete(wrapper)
            springBack(release)

            return
        }

        // The backdrop leaves from where the swipe faded it
        fade = null
        setSwipeProgress(modal, 0)
    }

    function springBack(release: SwipeRelease): void {
        const current = fade
        const opacity = current ? getComputedStyle(current.backdrop).opacity : '1'

        fade = null
        wrapper.style.transform = ''
        current?.animation.cancel()
        setSwipeProgress(modal, 0)

        if (prefersReducedMotion() || !supportsWebAnimations()) {
            return
        }

        const { keyframes, duration, easing } = swipeMotion(panel, release, true)

        wrapper.animate(keyframes, { duration, easing })
        current?.backdrop.animate([{ opacity }, { opacity: 1 }], { duration, easing })
    }

    return () => swipe.cleanup()
}

/**
 * The edge a swipe closes a modal toward: the bottom of a sheet, or the edge
 * of a slideover. Null for a centered modal, or when swipeToClose is off.
 */
export function swipeEdge(config: { swipeToClose: boolean; slideover: boolean; position: string }, sheet: boolean): SwipeEdge | null {
    if (!config.swipeToClose || (!sheet && !config.slideover)) {
        return null
    }

    return sheet ? 'bottom' : (edges.find((edge) => edge === config.position) ?? 'right')
}

/**
 * The motion of a panel that a swipe closed, from where the user let go out
 * past its edge, in place of its leave transition. It takes over the
 * transform the swipe left on the wrapper. Null when no swipe closed it.
 */
export function swipeExit(wrapper: HTMLElement, panel: Element): Motion | null {
    const release = releases.get(wrapper)

    if (!release) {
        return null
    }

    releases.delete(wrapper)
    wrapper.style.transform = ''

    return swipeMotion(panel, release, false)
}
