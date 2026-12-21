import { isStandardDomEvent } from '@inertiaui/vanilla'
import { computed, getCurrentInstance, inject, markRaw, onBeforeUnmount, shallowRef, type ComputedRef, type InjectionKey, type ShallowRef } from 'vue'

import { flushPrefetchedModals, getConfig, getConfigByType, prefetch, reloadAll, stack, visitModal, type Modal } from '../../common'
import type { CloseOptions, ModalTypeConfig } from '../../common'
import type {
    BeforeCloseCallback,
    CloseReason,
    ModalCloseEvent,
    ModalBreakpoint,
    ModalEventListener,
    ModalPartClasses,
    ModalProps,
    ModalRole,
    ModalScroll,
    PollOptions,
    ReloadOnCloseOptions,
    ReloadOptions,
    StackStyle,
} from '../../common'

/**
 * The options of a modal once the component, the link or visit, and the config are combined.
 */
export interface ResolvedModalConfig {
    slideover: boolean
    closeButton: boolean
    closeExplicitly: boolean
    closeOnClickOutside: boolean
    closeOnEscape: boolean
    initialFocus: string | HTMLElement | null
    finalFocus: string | HTMLElement | null
    blocking: boolean
    maxWidth: string
    position: string
    partClasses: ModalPartClasses
    portal: string | HTMLElement
    stack: StackStyle
    role: ModalRole
    scroll: ModalScroll
    fullscreen: boolean
    fullscreenBelow: ModalBreakpoint | false
    swipeToClose: boolean
    sheetBelow: ModalBreakpoint | false
    reloadOnClose: boolean | 'all' | ReloadOnCloseOptions
}

/**
 * A modal as its components see it, from useModal(), the slot props of
 * HeadlessModal, and its ref. The state is computed, so it stays live
 * when destructured.
 */
export interface ModalContext {
    readonly id: string
    /** The name of a local modal. */
    readonly name: string | null
    /** The id for the element that names the dialog, for its aria-labelledby. */
    readonly titleId: string
    /** The id for the element that describes the dialog, for its aria-describedby. */
    readonly descriptionId: string
    /** The modal in the stack, as visitModal() resolves it. */
    readonly instance: Modal
    readonly props: ComputedRef<Record<string, unknown>>
    readonly config: ComputedRef<ResolvedModalConfig>
    readonly index: ComputedRef<number>
    readonly isOpen: ComputedRef<boolean>
    readonly onTopOfStack: ComputedRef<boolean>
    readonly shouldRender: ComputedRef<boolean>
    /** True while an instant modal waits for its page. */
    readonly loading: ComputedRef<boolean>
    /** Resolves once the modal closes, with the reason and the result it closed with. */
    readonly closed: Promise<ModalCloseEvent>
    /**
     * An element inside the dialog to portal popovers into, so they render
     * above a native dialog instead of behind it. Null until the dialog renders.
     */
    readonly portalContainer: ComputedRef<HTMLElement | null>
    close: (reason?: CloseReason | Event, options?: CloseOptions) => Promise<boolean>
    /** Close the modal with a result for the opener. */
    resolve: (result?: unknown, options?: Omit<CloseOptions, 'result'>) => Promise<boolean>
    /** Options for a form or request that close the modal once it succeeds, such as form.post(url, closeOnSuccess()). */
    closeOnSuccess: Modal['closeOnSuccess']
    /**
     * Ask before unsaved changes get lost while the callback returns true.
     * Called during setup, the guard goes when the component unmounts.
     */
    guard: (isDirty: () => boolean, message?: string) => () => void
    setOpen: (open: boolean) => void
    /** Call once a custom enter transition finished, which emits after-enter. The styled Modal calls it itself. */
    afterEnter: () => void
    afterLeave: () => void
    reload: (options?: ReloadOptions) => Promise<void>
    poll: (interval: number, options?: ReloadOptions, pollOptions?: PollOptions) => { start: () => void; stop: () => void }
    emit: (event: string, ...args: unknown[]) => void
    on: (event: string, callback: ModalEventListener) => () => void
    off: (event: string, callback?: ModalEventListener) => void
    onBeforeClose: (callback: BeforeCloseCallback) => () => void
    getParentModal: () => Modal | null
    getChildModal: () => Modal | null
}

/**
 * What the default slot of HeadlessModal and Modal receives.
 */
export interface HeadlessModalSlotProps {
    /** The props of the page modal, or of the local modal as passed to visitModal(). */
    props: Record<string, unknown>
    id: string
    index: number
    isOpen: boolean
    onTopOfStack: boolean
    shouldRender: boolean
    /** True while an instant modal waits for its page. */
    loading: boolean
    config: ResolvedModalConfig
    modalContext: ModalContext
    close: ModalContext['close']
    resolve: ModalContext['resolve']
    afterEnter: ModalContext['afterEnter']
    afterLeave: ModalContext['afterLeave']
    setOpen: ModalContext['setOpen']
    reload: ModalContext['reload']
    emit: ModalContext['emit']
    getParentModal: ModalContext['getParentModal']
    getChildModal: ModalContext['getChildModal']
    /** The id for the element that names the dialog, for its aria-labelledby. */
    titleId: string
    /** The id for the element that describes the dialog, for its aria-describedby. */
    descriptionId: string
    /** Each of the modal's props as well, unless the slot props above have one of the same name. */
    [prop: string]: unknown
}

/**
 * What the ref of HeadlessModal and Modal exposes: the modal it renders, or
 * for a local modal, the last one opened.
 */
export interface ModalRef {
    readonly id: string | undefined
    readonly index: number | undefined
    readonly isOpen: boolean
    readonly onTopOfStack: boolean
    readonly shouldRender: boolean
    readonly config: ResolvedModalConfig | undefined
    readonly props: Record<string, unknown> | undefined
    readonly modalContext: ModalContext | null
    close: (reason?: CloseReason | Event, options?: CloseOptions) => Promise<boolean>
    resolve: (result?: unknown, options?: Omit<CloseOptions, 'result'>) => Promise<boolean>
    afterLeave: () => void
    setOpen: (open: boolean) => void
    reload: (options?: ReloadOptions) => Promise<void>
    emit: (event: string, ...args: unknown[]) => void
    getParentModal: () => Modal | null
    getChildModal: () => Modal | null
}

export interface InternalModalContext extends ModalContext {
    /** The options declared on the Modal or HeadlessModal component that renders the modal. */
    readonly declared: ShallowRef<() => ModalProps>
}

export const modalKey: InjectionKey<InternalModalContext> = Symbol('inertiaui-modal')

const version = shallowRef(0)
let subscribed = false

/**
 * A ref that changes whenever the stack or one of its modals changes. Only
 * the browser subscribes, so server-side rendering leaves the stack alone.
 */
export function useStackVersion(): Readonly<ShallowRef<number>> {
    if (!subscribed && typeof window !== 'undefined') {
        subscribed = true
        stack.subscribe(() => {
            version.value = stack.getVersion()
        })
    }

    return version
}

/**
 * Keep the given values, leaving out the ones that are undefined or null.
 */
export function definedValues<T extends object>(values: T): Partial<T> {
    return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined && value !== null)) as Partial<T>
}

/**
 * Combine the options of a modal: the link or visit wins over the
 * component, and the component wins over the config of its type.
 */
export function resolveConfig(declared: ModalProps, visit: ModalProps & { type?: string | null }): ResolvedModalConfig {
    const options = definedValues(visit)
    const component = definedValues(declared)
    // A server-side ModalConfig sends its type, with slideover false when it has none
    const visitSlideover = 'type' in visit ? (visit.type ? visit.type === 'slideover' : undefined) : options.slideover
    const slideover = Boolean(visitSlideover ?? component.slideover ?? getConfig('type') === 'slideover')
    const pick = <K extends keyof ModalTypeConfig>(key: K): ModalTypeConfig[K] =>
        (options[key as keyof ModalProps] ?? component[key as keyof ModalProps] ?? getConfigByType(slideover, key)) as ModalTypeConfig[K]

    return {
        slideover,
        closeButton: pick('closeButton'),
        closeExplicitly: pick('closeExplicitly'),
        closeOnClickOutside: pick('closeOnClickOutside'),
        closeOnEscape: pick('closeOnEscape'),
        initialFocus: options.initialFocus ?? component.initialFocus ?? null,
        finalFocus: options.finalFocus ?? component.finalFocus ?? null,
        blocking: options.blocking ?? component.blocking ?? true,
        maxWidth: pick('maxWidth'),
        position: pick('position'),
        // Merged by part, so a null part brings back the default
        partClasses: { ...(getConfigByType(slideover, 'partClasses') as ModalPartClasses), ...component.partClasses, ...options.partClasses },
        portal: options.portal ?? component.portal ?? (getConfig('portal') as string | HTMLElement),
        stack: options.stack ?? component.stack ?? (getConfig('stack') as StackStyle),
        role: options.role ?? component.role ?? (getConfig('role') as ModalRole),
        scroll: pick('scroll'),
        fullscreen: pick('fullscreen'),
        fullscreenBelow: pick('fullscreenBelow'),
        swipeToClose: pick('swipeToClose'),
        sheetBelow: pick('sheetBelow'),
        reloadOnClose: options.reloadOnClose ?? component.reloadOnClose ?? (getConfig('reloadOnClose') as boolean | 'all' | ReloadOnCloseOptions),
    }
}

const contexts = new WeakMap<Modal, InternalModalContext>()

/**
 * The context of a modal, created once per modal.
 */
export function contextFor(modal: Modal): InternalModalContext {
    const existing = contexts.get(modal)

    if (existing) {
        return existing
    }

    const version = useStackVersion()
    const live = <T>(read: () => T): ComputedRef<T> => computed(() => (version.value, read()))
    const declared = shallowRef<() => ModalProps>(() => ({}))
    // A kept local modal opens again with the config of its new visit
    const visit = live(() => modal.config)

    const context: InternalModalContext = {
        id: modal.id,
        name: modal.name,
        titleId: modal.titleId,
        descriptionId: modal.descriptionId,
        instance: markRaw(modal),
        props: live(() => modal.props),
        config: computed(() => resolveConfig(declared.value(), visit.value)),
        index: live(() => modal.index),
        isOpen: live(() => modal.isOpen),
        onTopOfStack: live(() => modal.onTopOfStack),
        shouldRender: live(() => modal.shouldRender),
        loading: live(() => modal.loading),
        // A kept local modal gets a new promise each time it opens
        get closed() {
            return modal.closed
        },
        portalContainer: live(() => modal.portalContainer),
        declared,
        // As an event handler, such as @click="close", the first argument is the event
        close: (reason, options) => modal.close(typeof reason === 'string' ? reason : undefined, isOptions(options) ? options : {}),
        resolve: (result, options) => modal.resolve(result, options),
        closeOnSuccess: (options) => modal.closeOnSuccess(options),
        guard: (isDirty, message) => {
            const remove = modal.guard(isDirty, message)

            if (getCurrentInstance()) {
                onBeforeUnmount(remove)
            }

            return remove
        },
        setOpen: (open) => modal.setOpen(open),
        afterEnter: () => modal.afterEnter(),
        afterLeave: () => modal.afterLeave(),
        reload: (options) => modal.reload(isOptions(options) ? options : {}),
        poll: (interval, options, pollOptions) => modal.poll(interval, options, pollOptions),
        emit: (event, ...args) => modal.emit(event, ...args),
        on: (event, callback) => modal.on(event, callback),
        off: (event, callback) => modal.off(event, callback),
        onBeforeClose: (callback) => modal.onBeforeClose(callback),
        getParentModal: () => modal.getParentModal(),
        getChildModal: () => modal.getChildModal(),
    }

    contexts.set(modal, context)

    return context
}

function isOptions<T extends object>(value: T | undefined): value is T {
    return value !== null && typeof value === 'object' && !(typeof Event !== 'undefined' && value instanceof Event)
}

/**
 * The modal the component renders in: a modal page, or a local modal. Null outside a modal.
 */
export function useModal(): ModalContext | null {
    return inject(modalKey, null)
}

export interface ModalStack {
    /** The modals from bottom to top, including those playing their leave transition. */
    stack: ComputedRef<readonly Modal[]>
    /** The URL of the page beneath the modals, without the modal URL that may show in the address bar. Null while the stack is empty. */
    baseUrl: ComputedRef<string | null>
    visitModal: typeof visitModal
    prefetch: typeof prefetch
    flushPrefetchedModals: typeof flushPrefetchedModals
    reloadAll: typeof reloadAll
    /** Close every modal, top first. Forced, it skips beforeClose callbacks and leave transitions. */
    closeAll: (force?: boolean) => Promise<boolean>
}

/**
 * The modal stack, from any component.
 */
export function useModalStack(): ModalStack {
    const version = useStackVersion()

    return {
        stack: computed<readonly Modal[]>(() => (version.value, [...stack.modals])),
        // The engine remembers the base URL before the first modal opens
        baseUrl: computed(() => (version.value, stack.modals.length > 0 ? stack.baseUrl : null)),
        visitModal,
        prefetch,
        flushPrefetchedModals,
        reloadAll,
        closeAll: (force = false) => stack.closeAll('programmatic', { force, immediate: force }),
    }
}

/**
 * The listeners among a component's attributes that listen to modal events,
 * such as @user-greets, keyed by event name. Listeners of DOM events stay on
 * the element. Each listener reads the attribute when it fires, so it follows
 * changes to the handler.
 */
export function modalListeners(attrs: Record<string, unknown>): Record<string, ModalEventListener> {
    return Object.fromEntries(
        Object.keys(attrs)
            .filter((key) => /^on[A-Z]/.test(key) && !isStandardDomEvent(key))
            .map((key) => [
                key.slice(2),
                (...args: unknown[]) => {
                    const handler = attrs[key]
                    ;(Array.isArray(handler) ? handler : [handler]).forEach((callback) => typeof callback === 'function' && callback(...args))
                },
            ]),
    )
}

/**
 * The attributes that stay on the element: everything except the modal event listeners.
 */
export function elementAttrs(attrs: Record<string, unknown>): Record<string, unknown> {
    return Object.fromEntries(Object.entries(attrs).filter(([key]) => !/^on[A-Z]/.test(key) || isStandardDomEvent(key)))
}

/**
 * What the ref of a Modal or HeadlessModal exposes: the methods and current
 * state of the modal it renders, or of the last one opened for a local modal.
 */
export function exposeFor(current: () => InternalModalContext | null): ModalRef {
    return {
        afterLeave: () => current()?.afterLeave(),
        close: (reason?: CloseReason | Event, options?: CloseOptions) => current()?.close(reason, options) ?? Promise.resolve(true),
        resolve: (result?: unknown, options?: Omit<CloseOptions, 'result'>) => current()?.resolve(result, options) ?? Promise.resolve(true),
        emit: (event: string, ...args: unknown[]) => current()?.emit(event, ...args),
        getChildModal: () => current()?.getChildModal() ?? null,
        getParentModal: () => current()?.getParentModal() ?? null,
        reload: (options?: ReloadOptions) => current()?.reload(options) ?? Promise.resolve(),
        setOpen: (open: boolean) => current()?.setOpen(open),
        get config() {
            return current()?.config.value
        },
        get id() {
            return current()?.id
        },
        get index() {
            return current()?.index.value
        },
        get isOpen() {
            return current()?.isOpen.value ?? false
        },
        get modalContext() {
            return current()
        },
        get onTopOfStack() {
            return current()?.onTopOfStack.value ?? false
        },
        get props() {
            return current()?.props.value
        },
        get shouldRender() {
            return current()?.shouldRender.value ?? false
        },
    }
}

export interface ModalLifecycle {
    open?: () => void
    focus?: () => void
    blur?: () => void
    close?: (event: ModalCloseEvent) => void
    afterEnter?: () => void
    afterLeave?: () => void
}

/**
 * Call the callbacks as a modal moves through its states: afterEnter once it
 * finished its enter transition, blur when another modal opens on top of it,
 * focus when it is on top again, close when it starts closing, and afterLeave
 * once it has left the stack. A kept local modal goes through them each time
 * it opens, which calls open.
 */
export function watchModal(modal: Modal, callbacks: ModalLifecycle): () => void {
    let state = modal.state
    let top = modal.onTopOfStack
    let entered = false
    let watching = true

    const enter = () => {
        if (watching && !entered && modal.isOpen && modal.entered) {
            entered = true
            callbacks.afterEnter?.()
        }
    }

    const unsubscribe = stack.subscribe(() => {
        const previous = state
        state = modal.state

        if (state === 'open' && previous !== 'open') {
            top = modal.onTopOfStack
            entered = false
            callbacks.open?.()
        }

        enter()

        if (state === 'open' && top !== modal.onTopOfStack) {
            if (modal.onTopOfStack) {
                // Closing the modals at once closes the one on top first, then this one
                queueMicrotask(() => watching && modal.isOpen && modal.onTopOfStack && callbacks.focus?.())
            } else {
                callbacks.blur?.()
            }
        }

        top = modal.onTopOfStack

        if (previous === 'open' && state !== 'open') {
            callbacks.close?.(modal.closeEvent!)
        }

        if (state === 'closed' && previous !== 'closed') {
            if (!modal.keepMounted) {
                stop()
            }

            callbacks.afterLeave?.()
        }
    })

    const stop = () => {
        watching = false
        unsubscribe()
    }

    // A dialog without animations enters while it mounts, before the component around it starts
    // watching, so check once more after the code that started watching, such as the success event
    queueMicrotask(enter)

    return stop
}
