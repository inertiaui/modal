import { stack, type Modal } from './stack'
import type { ClosePreventedEvent } from './types'

/**
 * The attribute on the panel while it shows that a close was prevented, which the theme pulses.
 */
const CLOSE_PREVENTED_ATTRIBUTE = 'data-close-prevented'

/**
 * The attribute on the document element while a blocking modal is open.
 */
const OPEN_ATTRIBUTE = 'data-inertiaui-modal-open'

interface DismissOptions {
    closeExplicitly: boolean
    closeOnEscape: boolean
    closeOnClickOutside: boolean
}

/**
 * Close the modal on Escape, a click outside it, or a swipe. When an option
 * or a beforeClose callback keeps it open, the modal emits close-prevented
 * and the panel gets data-close-prevented until its animation finishes.
 */
export function dismiss(modal: Modal, reason: ClosePreventedEvent['reason'], options: DismissOptions, panel: HTMLElement | null): void {
    const preventedBy = options.closeExplicitly
        ? 'closeExplicitly'
        : reason === 'escape'
          ? !options.closeOnEscape && 'closeOnEscape'
          : reason === 'outside' && !options.closeOnClickOutside && 'closeOnClickOutside'

    if (preventedBy) {
        preventClose(modal, { reason, preventedBy }, panel)

        return
    }

    modal.close(reason).then((closed) => {
        if (!closed && modal.isOpen) {
            preventClose(modal, { reason, preventedBy: 'beforeClose' }, panel)
        }
    })
}

const pulses = new WeakMap<HTMLElement, object>()

function preventClose(modal: Modal, event: ClosePreventedEvent, panel: HTMLElement | null): void {
    modal.emit('close-prevented', event)

    if (!panel) {
        return
    }

    const pulse = {}
    pulses.set(panel, pulse)

    // Reading the animations applies the removal, so the pulse of an earlier attempt starts over
    panel.removeAttribute(CLOSE_PREVENTED_ATTRIBUTE)
    const running = panel.getAnimations?.() ?? []
    panel.setAttribute(CLOSE_PREVENTED_ATTRIBUTE, event.reason)
    const started = (panel.getAnimations?.() ?? []).filter((animation) => !running.includes(animation))

    Promise.allSettled(started.map((animation) => animation.finished)).then(() => {
        if (pulses.get(panel) === pulse) {
            panel.removeAttribute(CLOSE_PREVENTED_ATTRIBUTE)
        }
    })
}

/**
 * The element of a focus option inside the root: the first match of a selector, or the element itself.
 */
export function focusTarget(target: string | HTMLElement | null | undefined, root: Element | Document): HTMLElement | null {
    if (!target) {
        return null
    }

    return typeof target === 'string' ? root.querySelector<HTMLElement>(target) : root.contains(target) ? target : null
}

const handedFocus = new WeakMap<Modal, HTMLElement[]>()

/**
 * Focus the final focus element of a modal that left, or hand it to the modal
 * beneath that closes along, such as on closeModal(all: true). That modal
 * still makes the page inert, so the element can't take focus before it left.
 * The elements handed from above go first, and the next one takes focus when
 * one can't, such as an element inside a modal that closed along. Call before
 * the modal leaves the stack.
 */
export function focusAfterLeave(modal: Modal, target: string | HTMLElement | null | undefined): () => void {
    const own = focusTarget(target, document)
    const elements = [...(handedFocus.get(modal) ?? []), ...(own ? [own] : [])]
    const beneath = stack.modals
        .slice(0, Math.max(modal.index, 0))
        .reverse()
        .find((other) => other.state === 'closing')

    handedFocus.delete(modal)

    if (elements.length > 0 && beneath) {
        handedFocus.set(beneath, elements)

        return () => {}
    }

    return () => {
        // The element a native dialog handed focus back to as it closed
        const restored = document.activeElement

        elements.some((element) => {
            element.focus({ preventScroll: true })

            return document.activeElement === element
        })

        // Chromium gives that text field focus but not its caret, so typing goes nowhere until it
        // focuses again, and focus() does nothing on the element that already has focus
        if (
            restored === document.activeElement &&
            (restored instanceof HTMLInputElement || restored instanceof HTMLTextAreaElement || (restored instanceof HTMLElement && restored.isContentEditable))
        ) {
            restored.blur()
            restored.focus({ preventScroll: true })
        }
    }
}

const blockingModals = new Set<Modal>()
let unsubscribe: (() => void) | null = null
let removal: ReturnType<typeof setTimeout> | undefined

/**
 * Count the modal as blocking the page, until the returned function is
 * called. The document element has data-inertiaui-modal-open while one of
 * the blocking modals is open.
 */
export function trackBlockingModal(modal: Modal): () => void {
    blockingModals.add(modal)
    unsubscribe ??= stack.subscribe(syncOpenState)
    syncOpenState()

    return () => {
        blockingModals.delete(modal)
        syncOpenState()

        if (blockingModals.size === 0) {
            unsubscribe?.()
            unsubscribe = null
        }
    }
}

/**
 * Whether no other open modal blocks the page, so the backdrop leaves along with this one.
 */
export function isLastBlockingModal(modal: Modal): boolean {
    return blockingModals.has(modal) && ![...blockingModals].some((other) => other !== modal && other.isOpen)
}

function syncOpenState(): void {
    clearTimeout(removal)

    if ([...blockingModals].some((modal) => modal.isOpen)) {
        document.documentElement.setAttribute(OPEN_ATTRIBUTE, '')

        return
    }

    // A moment later, so a modal that replaces the last one keeps the attribute
    removal = setTimeout(() => document.documentElement.removeAttribute(OPEN_ATTRIBUTE))
}
