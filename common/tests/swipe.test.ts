import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { trackBlockingModal } from '../dialog'
import { sheetQuery } from '../sheet'
import { Modal, stack } from '../stack'
import { trackPanel } from '../stackLayout'
import { createSwipe, swipeEdge, swipeExit, type SwipeEdge } from '../swipe'
import type { ClosePreventedEvent, ModalCloseEvent } from '../types'

const options = { closeExplicitly: false, closeOnEscape: true, closeOnClickOutside: true }

/**
 * An open modal on top of the stack, with a panel of 400 by 600 pixels inside its wrapper that swipes toward the edge.
 */
function swipeable(edge: SwipeEdge | null = 'right', dismissal = options) {
    const modal = stack.add(new Modal({}))
    modal.mounted = true
    modal.entered = true

    const wrapper = document.createElement('div')
    const panel = document.createElement('div')
    Object.defineProperties(wrapper, { offsetWidth: { value: 400 }, offsetHeight: { value: 600 } })
    wrapper.append(panel)
    document.body.append(wrapper)

    const stop = createSwipe({ modal, panel, wrapper, edge: () => edge, options: () => dismissal })

    return { modal, wrapper, panel, stop }
}

/**
 * Dispatch a pointer event at a time, in milliseconds.
 */
function pointer(target: Element, type: string, x: number, y: number, time: number, pointerType = 'touch'): PointerEvent {
    const event = new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType, isPrimary: true, clientX: x, clientY: y })
    Object.defineProperty(event, 'timeStamp', { value: time })
    target.dispatchEvent(event)

    return event
}

/**
 * Press at the start, move in even steps of 16 milliseconds to the end, and let go there.
 */
function drag(target: Element, [x, y]: [number, number], [toX, toY]: [number, number], { steps = 10, release = true, pointerType = 'touch' } = {}) {
    pointer(target, 'pointerdown', x, y, 0, pointerType)

    for (let step = 1; step <= steps; step++) {
        pointer(target, 'pointermove', x + ((toX - x) * step) / steps, y + ((toY - y) * step) / steps, step * 16, pointerType)
    }

    if (release) {
        pointer(target, 'pointerup', toX, toY, steps * 16 + 8, pointerType)
    }
}

describe('swiping a panel', () => {
    beforeEach(() => stack.reset())

    afterEach(() => {
        document.body.innerHTML = ''
    })

    it('follows a touch toward the edge, and closes past the threshold with the swipe reason', async () => {
        const { modal, wrapper, panel } = swipeable('right')
        const reasons: string[] = []
        modal.onBeforeClose(({ reason, cancelable }) => void reasons.push(`${reason}:${cancelable}`))

        drag(panel, [100, 300], [250, 310], { release: false })

        expect(wrapper.style.transform).toBe('translateX(150px)')
        expect(panel.dataset.swiping).toBe('')

        pointer(panel, 'pointerup', 250, 310, 400)

        expect(reasons).toEqual(['swipe:true'])
        expect(modal.state).toBe('closing')
        expect(panel.dataset.swiping).toBeUndefined()
        expect(await modal.closed).toEqual({ reason: 'swipe', result: undefined } satisfies ModalCloseEvent)

        // The leave transition takes over from where the user let go, out past the edge
        expect(swipeExit(wrapper, panel)?.keyframes).toEqual([{ transform: 'translateX(150px)' }, { transform: 'translateX(100%)' }])
        expect(wrapper.style.transform).toBe('')
        expect(swipeExit(wrapper, panel)).toBeNull()
    })

    it('springs back when let go before the threshold, slowly', () => {
        const { modal, wrapper, panel } = swipeable('right')

        drag(panel, [100, 300], [200, 300], { release: false })
        // Resting a while before letting go leaves no speed
        pointer(panel, 'pointerup', 200, 300, 600)

        expect(modal.state).toBe('open')
        expect(wrapper.style.transform).toBe('')
        expect(swipeExit(wrapper, panel)).toBeNull()
    })

    it('closes on a flick toward the edge, below the threshold', () => {
        const { modal, panel } = swipeable('right')

        // 80 pixels, a fifth of the width, in 48 milliseconds
        drag(panel, [100, 300], [180, 300], { steps: 3 })

        expect(modal.state).toBe('closing')
    })

    it('springs back on a flick back toward where it opened, past the threshold', () => {
        const { modal, panel } = swipeable('right')

        pointer(panel, 'pointerdown', 100, 300, 0)
        pointer(panel, 'pointermove', 300, 300, 16)
        pointer(panel, 'pointermove', 300, 300, 200)
        pointer(panel, 'pointermove', 260, 300, 216)
        pointer(panel, 'pointermove', 220, 300, 232)
        pointer(panel, 'pointerup', 220, 300, 240)

        expect(modal.state).toBe('open')
    })

    it('moves toward the edge of each side, and never past where it opened', () => {
        const cases: Array<[SwipeEdge, [number, number], string]> = [
            ['left', [-150, 0], 'translateX(-150px)'],
            ['top', [0, -150], 'translateY(-150px)'],
            ['bottom', [0, 150], 'translateY(150px)'],
        ]

        cases.forEach(([edge, [dx, dy], transform]) => {
            const { wrapper, panel, stop } = swipeable(edge)

            drag(panel, [200, 300], [200 + dx, 300 + dy], { release: false })
            expect(wrapper.style.transform).toBe(transform)

            pointer(panel, 'pointermove', 200 - dx / 3, 300 - dy / 3, 200)
            expect(wrapper.style.transform).toBe(transform.replace('-150', '0').replace('150', '0'))

            stop()
        })
    })

    it('leaves a scroll or a move toward another side to the browser', () => {
        const { modal, wrapper, panel } = swipeable('bottom')

        // Up, which scrolls the panel
        drag(panel, [200, 300], [200, 100])
        // Sideways
        drag(panel, [200, 300], [400, 330])

        expect(wrapper.style.transform).toBe('')
        expect(modal.state).toBe('open')
    })

    it('ignores the mouse, so it keeps selecting text', () => {
        const { modal, wrapper, panel } = swipeable('right')

        drag(panel, [100, 300], [350, 300], { pointerType: 'mouse' })

        expect(wrapper.style.transform).toBe('')
        expect(modal.state).toBe('open')

        drag(panel, [100, 300], [350, 300], { pointerType: 'pen' })

        expect(modal.state).toBe('closing')
    })

    it('ignores presses on fields, editable content, and elements that opt out', () => {
        const { modal, panel } = swipeable('right')
        panel.innerHTML = `
            <input id="field">
            <textarea id="note"></textarea>
            <div id="editor" contenteditable="true"><span id="word">Text</span></div>
            <div data-inertiaui-no-swipe><span id="map">Map</span></div>
        `

        ;['field', 'note', 'word', 'map'].forEach((id) => drag(document.getElementById(id)!, [100, 300], [350, 300]))

        expect(modal.state).toBe('open')

        // An element that handles its own drag
        panel.addEventListener('pointerdown', (event) => event.preventDefault(), { capture: true, once: true })
        drag(panel, [100, 300], [350, 300])

        expect(modal.state).toBe('open')
    })

    it('ignores a press while text in the panel is selected', () => {
        const { modal, panel } = swipeable('right')
        panel.innerHTML = '<p id="text">Some text to select</p>'
        document.getSelection()!.selectAllChildren(document.getElementById('text')!)

        drag(panel, [100, 300], [350, 300])

        expect(modal.state).toBe('open')

        document.getSelection()!.removeAllRanges()
    })

    it('leaves content that can still scroll toward the edge alone, and swipes once it scrolled to its end', () => {
        const { modal, panel } = swipeable('bottom')
        panel.innerHTML = '<div id="body" style="overflow-y: auto"><p id="line">Line</p></div>'
        const body = document.getElementById('body')!
        Object.defineProperties(body, { scrollHeight: { value: 1000 }, clientHeight: { value: 400 } })

        body.scrollTop = 120
        drag(document.getElementById('line')!, [200, 300], [200, 600])

        expect(modal.state).toBe('open')

        body.scrollTop = 0
        drag(document.getElementById('line')!, [200, 300], [200, 600])

        expect(modal.state).toBe('closing')
    })

    it('reads horizontal scrolling from the start edge in right-to-left content', () => {
        const { modal, panel } = swipeable('right')
        panel.innerHTML = '<div id="strip" dir="rtl" style="overflow-x: auto; direction: rtl"><span id="tag">Tag</span></div>'
        const strip = document.getElementById('strip')!
        Object.defineProperties(strip, { scrollWidth: { value: 800 }, clientWidth: { value: 300 } })

        // Scrolled all the way to the left, the content can't move right any further
        strip.scrollLeft = -500
        drag(document.getElementById('tag')!, [100, 300], [350, 300])

        expect(modal.state).toBe('closing')
    })

    it('cancels the touch moves once it swipes, so the browser does not scroll', () => {
        const { panel } = swipeable('bottom')
        const touchMove = () => {
            const event = new TouchEvent('touchmove', { bubbles: true, cancelable: true })
            panel.dispatchEvent(event)

            return event.defaultPrevented
        }

        pointer(panel, 'pointerdown', 200, 300, 0)

        expect(touchMove()).toBe(false)

        pointer(panel, 'pointermove', 200, 340, 16)

        expect(touchMove()).toBe(true)
    })

    it('springs back and emits close-prevented when closeExplicitly or a callback keeps the modal open', async () => {
        const explicit = swipeable('right', { ...options, closeExplicitly: true })
        const events: ClosePreventedEvent[] = []
        explicit.modal.on('close-prevented', (event: ClosePreventedEvent) => events.push(event))

        drag(explicit.panel, [100, 300], [350, 300])

        expect(explicit.modal.state).toBe('open')
        expect(explicit.wrapper.style.transform).toBe('')
        expect(events).toEqual([{ reason: 'swipe', preventedBy: 'closeExplicitly' }])

        explicit.stop()
        stack.reset()

        const guarded = swipeable('right')
        guarded.modal.onBeforeClose(({ reason }) => reason !== 'swipe')
        guarded.modal.on('close-prevented', (event: ClosePreventedEvent) => events.push(event))

        drag(guarded.panel, [100, 300], [350, 300])
        await vi.waitFor(() => expect(events).toHaveLength(2))

        expect(guarded.modal.state).toBe('open')
        expect(guarded.wrapper.style.transform).toBe('')
        expect(events[1]).toEqual({ reason: 'swipe', preventedBy: 'beforeClose' })
    })

    it('waits for the modal to enter, and to be on top of the stack', () => {
        const { modal, wrapper, panel } = swipeable('right')
        modal.entered = false

        drag(panel, [100, 300], [350, 300], { release: false })

        expect(wrapper.style.transform).toBe('')

        pointer(panel, 'pointerup', 350, 300, 200)
        modal.entered = true
        const above = stack.add(new Modal({}))

        drag(panel, [100, 300], [350, 300])

        expect(modal.state).toBe('open')

        stack.remove(above)
        drag(panel, [100, 300], [350, 300])

        expect(modal.state).toBe('closing')
    })

    it('stops listening once stopped', () => {
        const { modal, wrapper, panel, stop } = swipeable('right')

        drag(panel, [100, 300], [250, 300], { release: false })
        stop()

        expect(wrapper.style.transform).toBe('')

        drag(panel, [100, 300], [350, 300])

        expect(modal.state).toBe('open')
    })
})

describe('the panels beneath a swipe', () => {
    beforeEach(() => stack.reset())

    afterEach(() => {
        document.body.innerHTML = ''
    })

    it('move back toward where they would be without the panel that is swiped away, without their transitions', async () => {
        const beneath = stack.add(new Modal({}))
        const beneathPanel = document.createElement('div')
        document.body.append(beneathPanel)
        const untrack = trackPanel(beneath, beneathPanel, true)

        const { modal, panel } = swipeable('right')
        const untrackTop = trackPanel(modal, panel, true)
        const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))

        await frame()

        expect(beneathPanel.style.getPropertyValue('--iui-modal-stack-depth')).toBe('1')

        drag(panel, [100, 300], [200, 300], { release: false })
        await frame()

        expect(Number(beneathPanel.style.getPropertyValue('--iui-modal-stack-depth'))).toBeCloseTo(0.75)
        expect(beneathPanel.dataset.stackDepth).toBe('1')
        expect(beneathPanel.style.transition).toBe('none')

        pointer(panel, 'pointerup', 200, 300, 600)
        await frame()

        expect(beneathPanel.style.getPropertyValue('--iui-modal-stack-depth')).toBe('1')
        expect(beneathPanel.style.transition).toBe('')

        untrack()
        untrackTop()
    })

    it('fades the backdrop only when the modal is the last one that blocks the page', () => {
        const animations: Array<{ element: Element; keyframes: Keyframe[] }> = []
        Element.prototype.animate = function (this: Element, keyframes: Keyframe[]) {
            animations.push({ element: this, keyframes })

            return { pause: () => {}, cancel: () => {}, currentTime: 0 } as unknown as Animation
        }

        const beneath = stack.add(new Modal({}))
        const untrackBeneath = trackBlockingModal(beneath)
        const { modal, panel } = swipeable('right')
        const untrack = trackBlockingModal(modal)
        const backdrop = document.createElement('div')
        backdrop.className = 'im-backdrop'
        backdrop.dataset.state = 'open'
        document.body.append(backdrop)
        const fades = () => animations.filter(({ element }) => element === backdrop).map(({ keyframes }) => keyframes)

        drag(panel, [100, 300], [150, 300], { release: false })
        pointer(panel, 'pointercancel', 150, 300, 200)

        expect(fades()).toEqual([])

        untrackBeneath()
        drag(panel, [100, 300], [150, 300], { release: false })

        expect(fades()).toEqual([[{ opacity: 1 }, { opacity: 0 }]])

        untrack()
        delete (Element.prototype as Partial<Element>).animate
    })
})

describe('the edge of a swipe and the sheet query', () => {
    it('swipes a slideover toward its edge, and a sheet down', () => {
        const config = { swipeToClose: true, slideover: true, position: 'left' }

        expect(swipeEdge(config, false)).toBe('left')
        expect(swipeEdge({ ...config, position: 'middle' }, false)).toBe('right')
        expect(swipeEdge(config, true)).toBe('bottom')
        expect(swipeEdge({ ...config, slideover: false }, false)).toBeNull()
        expect(swipeEdge({ ...config, slideover: false }, true)).toBe('bottom')
        expect(swipeEdge({ ...config, swipeToClose: false }, true)).toBeNull()
    })

    it('shows a sheet below its breakpoint, except where the modal fills the screen', () => {
        const options = { sheetBelow: 'md' as const, fullscreen: false, fullscreenBelow: false as const }

        expect(sheetQuery(options)).toBe('(width < 48rem)')
        expect(sheetQuery({ ...options, fullscreenBelow: 'sm' })).toBe('(40rem <= width < 48rem)')
        expect(sheetQuery({ ...options, fullscreenBelow: 'md' })).toBeNull()
        expect(sheetQuery({ ...options, fullscreenBelow: 'lg' })).toBeNull()
        expect(sheetQuery({ ...options, fullscreen: true })).toBeNull()
        expect(sheetQuery({ ...options, sheetBelow: false })).toBeNull()
    })
})
