import { stack, type Modal } from './stack'

type Edge = 'top' | 'bottom' | 'left' | 'right'

interface Panel {
    element: HTMLElement
    slideover: boolean
}

/**
 * The panels the dialogs of the modals render. Each open modal beneath
 * another gets data-stack-depth, the number of open modals above it, which
 * the stack styles of the theme read. A cascading panel moves away from the
 * edge its modal is anchored to, so its free edge shows past the panels in
 * front of it: the top edge of a modal, the bottom edge of a modal at the
 * top, and the inner edge of a slideover, which is the bottom edge of one at
 * the top and the top edge of one at the bottom.
 */
const panels = new Map<Modal, Panel>()

let frame: number | null = null
let unsubscribe: (() => void) | null = null
let resizeObserver: ResizeObserver | null = null

/**
 * Track the panel of a modal until the returned function is called.
 */
export function trackPanel(modal: Modal, element: HTMLElement, slideover: boolean): () => void {
    panels.set(modal, { element, slideover })

    if (!unsubscribe) {
        unsubscribe = stack.subscribe(schedule)
        window.addEventListener('resize', schedule)
        resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null
    }

    resizeObserver?.observe(element)
    schedule()

    return () => {
        if (panels.get(modal)?.element !== element) {
            return
        }

        panels.delete(modal)
        resizeObserver?.unobserve(element)

        if (panels.size === 0) {
            unsubscribe?.()
            unsubscribe = null
            window.removeEventListener('resize', schedule)
            resizeObserver?.disconnect()
            resizeObserver = null
        }
    }
}

/**
 * Lay out the stack on the next frame, once the adapters rendered its changes.
 */
function schedule(): void {
    frame ??= requestAnimationFrame(layout)
}

function layout(): void {
    frame = null

    const open = stack.modals.filter((modal) => modal.isOpen)
    const measured = open.map((modal) => {
        const panel = panels.get(modal)

        return panel ? { panel, edge: edgeOf(panel), rect: layoutRect(panel.element) } : null
    })

    measured.forEach((current, index) => {
        if (!current) {
            return
        }

        const { element } = current.panel
        const depth = open.length - 1 - index
        // The free edges of the panels in front that sit on the same side. A slideover clears only
        // other slideovers, as it spans the screen, so its edge already shows beside a modal.
        const front = measured
            .slice(index + 1)
            .flatMap((above) => (above && above.edge === current.edge && (above.panel.slideover || !current.panel.slideover) ? [above.rect[current.edge]] : []))
        const leading = current.edge === 'top' || current.edge === 'left'
        const own = current.rect[current.edge]
        // How much further than its peek the panel moves, so its edge clears the panels in front
        const offset = front.length === 0 ? 0 : leading ? Math.max(0, own - Math.min(...front)) : Math.max(0, Math.max(...front) - own)

        if (depth > 0) {
            element.dataset.stackDepth = String(depth)
        } else {
            delete element.dataset.stackDepth
        }

        element.style.setProperty('--iui-modal-stack-depth', String(depth))
        element.style.setProperty('--iui-modal-stack-offset', `${Math.round(offset)}px`)
    })
}

/**
 * The free edge of a panel, opposite the edge of the screen a slideover is anchored to.
 */
const slideoverEdges: Record<string, Edge> = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }

function edgeOf({ element, slideover }: Panel): Edge {
    const position = element.dataset.position ?? ''

    if (slideover) {
        return slideoverEdges[position] ?? 'left'
    }

    return position === 'top' ? 'bottom' : 'top'
}

/**
 * Where the element sits in the viewport, leaving out transforms, such as the
 * entrance animation of the modal and the cascade itself. The offsets of the
 * chain of offset parents add up to the position in the fixed container of
 * the dialog, as a transformed ancestor becomes an offset parent too.
 */
function layoutRect(element: HTMLElement): Record<Edge, number> {
    let top = 0
    let left = 0
    let root = element

    while (root.offsetParent instanceof HTMLElement) {
        top += root.offsetTop + root.offsetParent.clientTop
        left += root.offsetLeft + root.offsetParent.clientLeft
        root = root.offsetParent
    }

    for (let ancestor = element.parentElement; ancestor && ancestor !== root.parentElement; ancestor = ancestor.parentElement) {
        top -= ancestor.scrollTop
        left -= ancestor.scrollLeft
    }

    const origin = root === element ? { top: 0, left: 0 } : root.getBoundingClientRect()

    top += origin.top
    left += origin.left

    return { top, left, bottom: top + element.offsetHeight, right: left + element.offsetWidth }
}
