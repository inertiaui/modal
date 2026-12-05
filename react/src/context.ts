import { createContext, useContext, useSyncExternalStore } from 'react'

import { flushPrefetchedModals, prefetch, stack, visitModal, type CloseReason, type Modal } from '../../common'
import type { ResolvedModalConfig } from './types'

/**
 * The modal a component renders in, a page modal or a local modal, as the stack holds it.
 */
export const ModalContext = createContext<Modal | null>(null)
ModalContext.displayName = 'InertiaUIModalContext'

/**
 * The resolved config of the modal a component renders in, so its parts know the type.
 */
export const ModalConfigContext = createContext<ResolvedModalConfig | null>(null)
ModalConfigContext.displayName = 'InertiaUIModalConfigContext'

/*
 * The core changes the stack and its modals in place. Components memoize on
 * identity, by hand or with the React Compiler, so they render from snapshots
 * that are new objects whenever what they show changes.
 */

const RAW = Symbol('modal')

const views = new WeakMap<Modal, { key: unknown[]; view: Modal }>()

/**
 * The modal behind a new object whenever one of the fields components render
 * changes. It reads, writes, and calls through to the modal itself.
 */
export function viewOf(modal: Modal): Modal {
    const key = [
        modal.state,
        modal.loading,
        modal.entered,
        modal.page,
        modal.props,
        modal.config,
        modal.component,
        modal.portalContainer,
        modal.labelledBy,
        modal.describedBy,
        modal.index,
        modal.onTopOfStack,
    ]
    const cached = views.get(modal)

    if (cached && cached.key.every((value, index) => value === key[index])) {
        return cached.view
    }

    const view = new Proxy(modal, { get: (target, property) => (property === RAW ? target : Reflect.get(target, property)) })
    views.set(modal, { key, view })

    return view
}

/**
 * The modal in the stack behind a view, to compare, store, or subscribe to.
 */
export function toModal(modal: Modal): Modal {
    return (modal as Modal & { [RAW]?: Modal })[RAW] ?? modal
}

let modalsSnapshot = { version: -1, modals: [] as readonly Modal[] }

function stackModals(): readonly Modal[] {
    if (modalsSnapshot.version !== stack.getVersion()) {
        modalsSnapshot = { version: stack.getVersion(), modals: [...stack.modals] }
    }

    return modalsSnapshot.modals
}

/**
 * The modals in the stack, in a new array whenever the stack or one of its modals changes.
 */
export function useStackModals(): readonly Modal[] {
    return useSyncExternalStore(stack.subscribe, stackModals, stackModals)
}

/**
 * The view of a modal, which re-renders the component when the modal changes.
 */
export function useModalView(modal: Modal | null): Modal | null {
    const snapshot = () => (modal ? viewOf(modal) : null)

    return useSyncExternalStore(stack.subscribe, snapshot, snapshot)
}

/**
 * The modal the calling component renders in, or null outside a modal. It is
 * a new object whenever the modal changes, such as after a reload.
 */
export function useModal(): Modal | null {
    return useModalView(useContext(ModalContext))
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

let viewsSnapshot: Modal[] = []

function stackViews(): Modal[] {
    const next = stack.modals.map(viewOf)

    if (next.length !== viewsSnapshot.length || next.some((view, index) => view !== viewsSnapshot[index])) {
        viewsSnapshot = next
    }

    return viewsSnapshot
}

function closeAll(force = false, reason: CloseReason = 'programmatic'): Promise<boolean> {
    return stack.closeAll(reason, { force, immediate: force })
}

/**
 * The modal stack, from any component. It needs no provider.
 */
export function useModalStack(): ModalStack {
    const modals = useSyncExternalStore(stack.subscribe, stackViews, stackViews)

    return { stack: modals, visitModal, prefetch, flushPrefetchedModals, closeAll: (force) => closeAll(force) }
}
