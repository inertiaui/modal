import { createContext, useContext, useSyncExternalStore } from 'react'

import {
    flushPrefetchedModals,
    getConfig,
    getConfigByType,
    prefetch,
    rejectNullValues,
    reloadAll,
    stack,
    visitModal,
    type CloseReason,
    type Modal,
    type ModalPartClasses,
    type ModalProps,
    type ModalRole,
    type ModalTypeConfig,
    type ReloadOnCloseOptions,
    type StackStyle,
} from '../../common'
import type { ModalContext as ModalContextValue, ResolvedModalConfig } from './types'

/**
 * The modal a component renders in, a page modal or a local modal, as the stack holds it.
 */
export const ModalContext = /* @__PURE__ */ createContext<Modal | null>(null)
ModalContext.displayName = 'InertiaUIModalContext'

/**
 * The resolved config of the modal a component renders in, so its parts know the type.
 */
export const ModalConfigContext = /* @__PURE__ */ createContext<ResolvedModalConfig | null>(null)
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
export function toModal(modal: Modal | ModalContextValue): Modal {
    return (modal as Modal & { [RAW]?: Modal })[RAW] ?? (modal as Modal)
}

/**
 * The visit's config wins over the component's props, which win over the config defaults of the type.
 */
export function resolveConfig(modal: Modal, props: ModalProps): ResolvedModalConfig {
    const visit = modal.config as ModalProps & { type?: string | null }
    const options = rejectNullValues({ ...visit }) as ModalProps
    // A server-side ModalConfig sends its type, with slideover false when it has none
    const visitSlideover = 'type' in visit ? (visit.type ? visit.type === 'slideover' : undefined) : options.slideover
    const slideover = Boolean(visitSlideover ?? props.slideover ?? getConfig('type') === 'slideover')
    const pick = <K extends keyof ModalTypeConfig>(key: K) =>
        (options[key as keyof ModalProps] ?? props[key as keyof ModalProps] ?? getConfigByType(slideover, key)) as ModalTypeConfig[K]

    return {
        slideover,
        closeButton: pick('closeButton'),
        closeExplicitly: pick('closeExplicitly'),
        closeOnClickOutside: pick('closeOnClickOutside'),
        closeOnEscape: pick('closeOnEscape'),
        initialFocus: options.initialFocus ?? props.initialFocus ?? null,
        finalFocus: options.finalFocus ?? props.finalFocus ?? null,
        maxWidth: pick('maxWidth'),
        // Merged by part, so a null part brings back the default
        partClasses: { ...(getConfigByType(slideover, 'partClasses') as ModalPartClasses), ...props.partClasses, ...options.partClasses },
        position: pick('position'),
        blocking: options.blocking ?? props.blocking ?? true,
        portal: options.portal ?? props.portal ?? (getConfig('portal') as string | HTMLElement),
        stack: options.stack ?? props.stack ?? (getConfig('stack') as StackStyle),
        role: options.role ?? props.role ?? (getConfig('role') as ModalRole),
        scroll: pick('scroll'),
        fullscreen: pick('fullscreen'),
        fullscreenBelow: pick('fullscreenBelow'),
        swipeToClose: pick('swipeToClose'),
        sheetBelow: pick('sheetBelow'),
        reloadOnClose: options.reloadOnClose ?? props.reloadOnClose ?? (getConfig('reloadOnClose') as boolean | 'all' | ReloadOnCloseOptions),
    }
}

function shallowEqual(a: object, b: object): boolean {
    const keys = Object.keys(a) as Array<keyof typeof a>

    return keys.length === Object.keys(b).length && keys.every((key) => Object.is(a[key], b[key]))
}

/**
 * Whether two resolved configs hold the same options, so a modal keeps its config while they don't change.
 */
export function sameConfig(a: ResolvedModalConfig, b: ResolvedModalConfig): boolean {
    return (
        shallowEqual({ ...a, partClasses: null, reloadOnClose: null }, { ...b, partClasses: null, reloadOnClose: null }) &&
        shallowEqual(a.partClasses, b.partClasses) &&
        JSON.stringify(a.reloadOnClose) === JSON.stringify(b.reloadOnClose)
    )
}

/*
 * The HeadlessModal that renders a modal resolves its config from the component's
 * props. It stores it here, so useModal() returns it in every component of the
 * modal, including the page component around its Modal.
 */

const configs = new WeakMap<Modal, ResolvedModalConfig>()

/**
 * Keep the config the HeadlessModal of a modal resolved, and let the components that use the modal know.
 */
export function storeConfig(modal: Modal, config: ResolvedModalConfig): void {
    if (configs.get(modal) !== config) {
        configs.set(modal, config)
        stack.notify()
    }
}

const contexts = new WeakMap<Modal, { view: Modal; config: ResolvedModalConfig | undefined; context: ModalContextValue }>()

/**
 * The view of a modal with its resolved config, as useModal() returns it. A new
 * object whenever the modal or its config changes.
 */
export function contextOf(modal: Modal, config = configs.get(modal)): ModalContextValue {
    const view = viewOf(modal)
    const cached = contexts.get(modal)

    if (cached && cached.view === view && cached.config === config) {
        return cached.context
    }

    // Before its HeadlessModal rendered, there are no props of the component to resolve it with yet
    const resolved = config ?? resolveConfig(view, {})
    const context = new Proxy(view, {
        get: (target, property) => (property === 'config' ? resolved : Reflect.get(target, property)),
    }) as unknown as ModalContextValue
    contexts.set(modal, { view, config, context })

    return context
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
export function useModal(): ModalContextValue | null {
    const modal = useContext(ModalContext)
    const snapshot = () => (modal ? contextOf(modal) : null)

    return useSyncExternalStore(stack.subscribe, snapshot, snapshot)
}

export interface ModalStack {
    /** The modals from bottom to top, including those playing their leave transition. */
    stack: Modal[]
    /** The URL of the page beneath the modals, without the modal URL that may show in the address bar. Null while the stack is empty. */
    baseUrl: string | null
    visitModal: typeof visitModal
    prefetch: typeof prefetch
    flushPrefetchedModals: typeof flushPrefetchedModals
    reloadAll: typeof reloadAll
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

function stackBaseUrl(): string | null {
    // The engine remembers the base URL before the first modal opens
    return stack.modals.length > 0 ? stack.baseUrl : null
}

function closeAll(force = false, reason: CloseReason = 'programmatic'): Promise<boolean> {
    return stack.closeAll(reason, { force, immediate: force })
}

/**
 * The modal stack, from any component. It needs no provider.
 */
export function useModalStack(): ModalStack {
    const modals = useSyncExternalStore(stack.subscribe, stackViews, stackViews)
    const baseUrl = useSyncExternalStore(stack.subscribe, stackBaseUrl, stackBaseUrl)

    return { stack: modals, baseUrl, visitModal, prefetch, flushPrefetchedModals, reloadAll, closeAll: (force) => closeAll(force) }
}
