import { createContext, useContext, useSyncExternalStore } from 'react'

import { flushPrefetchedModals, prefetch, stack, visitModal, type CloseReason, type Modal } from '../../common'

/**
 * The modal a component renders in: a page modal, or a local modal.
 */
export const ModalContext = createContext<Modal | null>(null)
ModalContext.displayName = 'InertiaUIModalContext'

/**
 * Re-render whenever the stack or one of its modals changes.
 */
export function useStackVersion(): number {
    return useSyncExternalStore(stack.subscribe, stack.getVersion, stack.getVersion)
}

/**
 * The modal the calling component renders in, or null outside a modal.
 */
export function useModal(): Modal | null {
    useStackVersion()

    return useContext(ModalContext)
}

export interface ModalStack {
    /** The modals from bottom to top, including those playing their leave transition. */
    stack: Modal[]
    visitModal: typeof visitModal
    prefetch: typeof prefetch
    flushPrefetchedModals: typeof flushPrefetchedModals
    /** Close every modal, top first. Forced, it skips beforeClose callbacks and leave transitions. */
    closeAll: (force?: boolean) => Promise<boolean>
}

function closeAll(force = false, reason: CloseReason = 'programmatic'): Promise<boolean> {
    return stack.closeAll(reason, { force, immediate: force })
}

/**
 * The modal stack, from any component. It needs no provider.
 */
export function useModalStack(): ModalStack {
    useStackVersion()

    return { stack: [...stack.modals], visitModal, prefetch, flushPrefetchedModals, closeAll: (force) => closeAll(force) }
}
