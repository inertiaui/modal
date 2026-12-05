import { prefersReducedMotion, supportsWebAnimations } from '@inertiaui/vanilla'

import { dismiss, isLastBlockingModal } from './dialog'
import { swipeMotion, towardEdge, type Motion, type SwipeRelease } from './motion'
import type { Modal } from './stack'
import { setSwipeProgress } from './stackLayout'

export type SwipeEdge = 'left' | 'right' | 'top' | 'bottom'

const edges: SwipeEdge[] = ['left', 'right', 'top', 'bottom']

/**
 * How far a press moves, in pixels, before it counts as a swipe or a scroll.
 * A touchmove the browser may still cancel decides sooner, before it scrolls.
 */
const SLOP = 8

/**
 * The share of its size a panel moves toward its edge before letting go closes it.
 */
const THRESHOLD = 0.3

/**
 * How fast a flick toward the edge closes the panel from any distance, in pixels per millisecond.
 */
const FLING = 0.5

/**
 * How far back the speed of the pointer is measured as it lets go, in milliseconds.
 */
const SPEED_WINDOW = 100

/**
 * Controls that take a drag of their own, which a swipe never starts on.
 * The data-inertiaui-no-swipe attribute adds your own.
 */
const ignoredTargets = 'input, textarea, select, video, audio, [role="slider"], [draggable="true"], [data-inertiaui-no-swipe]'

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

interface Press {
    pointerId: number
    edge: SwipeEdge
    x: number
    y: number
    target: Element
    /** The size of the panel toward its edge, once the press turned into a swipe. Null before. */
    size: number | null
    offset: number
    samples: Array<{ time: number; offset: number }>
    /** The backdrop and its fade, which follows the swipe while this modal is the last one that blocks the page. */
    fade: { backdrop: HTMLElement; animation: Animation } | null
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
 * the panel springs back. A mouse never swipes, so it keeps selecting text.
 *
 * A press turns into a swipe once it moves toward the edge, and the content
 * under it can't scroll that way. From then on, the swipe cancels the touch
 * moves, so the browser doesn't scroll. Returns a function that stops it.
 */
export function createSwipe({ modal, panel, wrapper, edge, options }: SwipeOptions): () => void {
    const document = panel.ownerDocument
    let press: Press | null = null

    function start(event: PointerEvent): void {
        if (press) {
            // A second finger, such as to zoom
            cancel()

            return
        }

        const target = event.target instanceof Element ? event.target : null
        const ignored = target?.closest(ignoredTargets)
        const side =
            event.pointerType !== 'mouse' && event.isPrimary && !event.defaultPrevented && modal.isOpen && modal.onTopOfStack && modal.entered ? edge() : null

        if (!side || !target || (ignored && panel.contains(ignored)) || (target as HTMLElement).isContentEditable || hasSelection()) {
            return
        }

        press = { pointerId: event.pointerId, edge: side, x: event.clientX, y: event.clientY, target, size: null, offset: 0, samples: [], fade: null }
        document.addEventListener('pointermove', move, true)
        document.addEventListener('pointerup', end, true)
        document.addEventListener('pointercancel', end, true)
    }

    /**
     * Tell a swipe from a scroll, a tap, or a move toward another side once
     * the pointer moved far enough, or at the first touch move, which is the
     * last chance to keep the browser from scrolling.
     */
    function decide(current: Press, x: number, y: number, early: boolean): void {
        const along = toward(current.edge, x - current.x, y - current.y)
        const across = Math.abs(current.edge === 'left' || current.edge === 'right' ? y - current.y : x - current.x)

        if ((!early && Math.hypot(along, across) < SLOP) || (along === 0 && across === 0)) {
            return
        }

        if (along <= 0 || across > along || canScrollToward(current.target, current.edge) || hasSelection()) {
            stop()

            return
        }

        current.size = current.edge === 'left' || current.edge === 'right' ? wrapper.offsetWidth : wrapper.offsetHeight
        panel.dataset.swiping = ''

        const backdrop = isLastBlockingModal(modal) ? document.querySelector<HTMLElement>('.im-backdrop[data-state="open"]') : null

        if (backdrop && supportsWebAnimations()) {
            current.fade = { backdrop, animation: backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, fill: 'both' }) }
            current.fade.animation.pause()
        }
    }

    function move(event: PointerEvent): void {
        if (!press || event.pointerId !== press.pointerId) {
            return
        }

        if (!modal.isOpen) {
            // Closed meanwhile, such as by the server
            cancel()

            return
        }

        if (press.size === null) {
            decide(press, event.clientX, event.clientY, false)
        }

        if (press?.size) {
            follow(press, event)
        }
    }

    function follow(current: Press, event: PointerEvent): void {
        const offset = Math.max(0, toward(current.edge, event.clientX - current.x, event.clientY - current.y))
        const progress = Math.min(offset / current.size!, 1)

        current.offset = offset
        current.samples = [...current.samples.filter((sample) => event.timeStamp - sample.time <= SPEED_WINDOW), { time: event.timeStamp, offset }]
        wrapper.style.transform = towardEdge(current.edge, offset)
        setSwipeProgress(modal, progress)

        if (current.fade) {
            current.fade.animation.currentTime = progress * 1000
        }
    }

    function onTouchMove(event: TouchEvent): void {
        if (!press) {
            return
        }

        if (event.touches.length > 1) {
            cancel()

            return
        }

        if (press.size === null && event.touches.length === 1) {
            decide(press, event.touches[0].clientX, event.touches[0].clientY, true)
        }

        if (press?.size && event.cancelable) {
            event.preventDefault()
        }
    }

    function end(event: PointerEvent): void {
        if (!press || event.pointerId !== press.pointerId) {
            return
        }

        const ended = press

        // A release away from the last move moves the panel there first
        if (ended.size && event.type === 'pointerup' && Math.max(0, toward(ended.edge, event.clientX - ended.x, event.clientY - ended.y)) !== ended.offset) {
            follow(ended, event)
        }

        stop()

        if (!ended.size) {
            return
        }

        const [first] = ended.samples
        const last = ended.samples[ended.samples.length - 1]
        // How fast the moves went, unless the pointer rested before it let go
        const speed = last.time > first.time && event.timeStamp - last.time <= SPEED_WINDOW ? (last.offset - first.offset) / (last.time - first.time) : 0
        const release: SwipeRelease = { edge: ended.edge, offset: ended.offset, size: ended.size, speed }

        if (event.type === 'pointerup' && modal.isOpen && (speed >= FLING || (speed > -FLING && ended.offset >= THRESHOLD * ended.size))) {
            close(ended, release)
        } else {
            springBack(ended, release)
        }
    }

    /**
     * Close the modal from where the user let go, or spring back when it stays open.
     */
    function close(ended: Press, release: SwipeRelease): void {
        releases.set(wrapper, release)
        dismiss(modal, 'swipe', options(), panel)

        if (modal.state === 'open') {
            // Kept open, or a before-close callback still decides, such as with a confirm dialog
            releases.delete(wrapper)
            springBack(ended, release)

            return
        }

        setSwipeProgress(modal, 0)
    }

    function springBack(ended: Press, release: SwipeRelease): void {
        const fade = ended.fade
        const opacity = fade ? getComputedStyle(fade.backdrop).opacity : '1'

        wrapper.style.transform = ''
        fade?.animation.cancel()
        setSwipeProgress(modal, 0)

        if (prefersReducedMotion() || !supportsWebAnimations()) {
            return
        }

        const { keyframes, duration, easing } = swipeMotion(panel, release, true)

        wrapper.animate(keyframes, { duration, easing })
        fade?.backdrop.animate([{ opacity }, { opacity: 1 }], { duration, easing })
    }

    function stop(): void {
        if (press?.size) {
            delete panel.dataset.swiping
        }

        press = null
        document.removeEventListener('pointermove', move, true)
        document.removeEventListener('pointerup', end, true)
        document.removeEventListener('pointercancel', end, true)
    }

    function cancel(): void {
        const ended = press

        stop()

        if (ended?.size) {
            springBack(ended, { edge: ended.edge, offset: ended.offset, size: ended.size, speed: 0 })
        }
    }

    /**
     * Whether text in the panel is selected, which a drag would rather extend.
     */
    function hasSelection(): boolean {
        const selection = document.getSelection()

        return Boolean(selection && !selection.isCollapsed && selection.anchorNode && panel.contains(selection.anchorNode))
    }

    /**
     * Whether an element between the target and the panel scrolls when the pointer moves toward the edge.
     */
    function canScrollToward(target: Element, side: SwipeEdge): boolean {
        for (let element: Element | null = target; element && element !== panel.parentElement; element = element.parentElement) {
            if (scrollsToward(element, side)) {
                return true
            }
        }

        return false
    }

    panel.addEventListener('pointerdown', start)
    panel.addEventListener('touchmove', onTouchMove, { passive: false })

    return () => {
        panel.removeEventListener('pointerdown', start)
        panel.removeEventListener('touchmove', onTouchMove)
        cancel()
    }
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

/**
 * How far a move goes toward the edge, in pixels.
 */
function toward(edge: SwipeEdge, x: number, y: number): number {
    return { left: -x, right: x, top: -y, bottom: y }[edge]
}

/**
 * Whether the element scrolls when the pointer moves toward the edge, which
 * scrolls its content toward the opposite side, in either writing direction.
 */
function scrollsToward(element: Element, edge: SwipeEdge): boolean {
    const style = getComputedStyle(element)
    const scrollable = (overflow: string) => overflow === 'auto' || overflow === 'scroll' || overflow === 'overlay'

    if (edge === 'top' || edge === 'bottom') {
        const max = element.scrollHeight - element.clientHeight

        return max > 0 && scrollable(style.overflowY) && (edge === 'bottom' ? element.scrollTop > 0 : element.scrollTop < max - 1)
    }

    const max = element.scrollWidth - element.clientWidth
    // Scrolled from the right edge, scrollLeft runs from 0 down to -max
    const [min, end] = style.direction === 'rtl' ? [-max, 0] : [0, max]

    return max > 0 && scrollable(style.overflowX) && (edge === 'right' ? element.scrollLeft > min + 1 : element.scrollLeft < end - 1)
}
