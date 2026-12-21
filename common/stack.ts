import type { Page, VisitOptions } from '@inertiajs/core'

import { getConfig } from './config'
import { generateId, isBrowser, kebabCase, samePath } from './helpers'
import { mergePage } from './merge'
import { HEADER_BASE_URL, HEADER_MODAL, MODAL_PROP, requestPage } from './request'
import type {
    BeforeCloseCallback,
    BeforeCloseEvent,
    ClosePreventedEvent,
    CloseReason,
    ConfirmCallback,
    ModalCloseEvent,
    ModalEventListener,
    ModalProps,
    ModalState,
    PageResponse,
    PollOptions,
    ReloadOptions,
} from './types'

export interface CloseOptions {
    /** Close even when a beforeClose callback cancels. */
    force?: boolean
    /** Skip the leave transition and remove the modal at once. */
    immediate?: boolean
    /** The value the opener receives from the closed promise, the close event, and onClose. */
    result?: unknown
}

/**
 * What closeOnSuccess() takes: the options of the form submit or visit, and
 * the result the opener receives, or a function that receives what onSuccess
 * receives, such as the response of useHttp, and returns it.
 */
export type CloseOnSuccessOptions = Omit<VisitOptions, 'onSuccess'> & {
    onSuccess?: (page: Page) => unknown
    result?: unknown
}

export interface ModalOptions {
    id?: string
    /** The name of a local modal, declared with <Modal name="...">. */
    name?: string | null
    page?: PageResponse | null
    component?: unknown
    props?: Record<string, unknown>
    config?: ModalProps
    navigate?: boolean
    /** Whether the modal waits for its page, as an instant modal does until the server responds. */
    loading?: boolean
    /** Whether a local modal stays mounted between opens. */
    keepMounted?: boolean
    beforeClose?: BeforeCloseCallback
    onClose?: (event: ModalCloseEvent) => void
    onClosePrevented?: (event: ClosePreventedEvent) => void
    onAfterEnter?: () => void
    onAfterLeave?: () => void
    listeners?: Record<string, ModalEventListener>
}

const defaultGuardMessage = 'You have unsaved changes. Do you want to discard them?'

/**
 * Hooks the engine registers to keep the URL and history in step with the stack.
 */
export const stackHooks = {
    closing: (_modal: Modal, _reason: CloseReason): void => {},
    emptied: (): void => {},
    handOff: (_page: PageResponse): void => {},
}

/**
 * One modal in the stack: a page fetched from the server, or a local modal
 * declared in a component. Its state goes from open to closing, while the
 * leave transition plays, to closed, when it leaves the stack.
 */
export class Modal {
    readonly id: string
    readonly name: string | null
    page: PageResponse | null
    /** The resolved component of a page modal or a component modal, as the framework adapter renders it. */
    component: unknown
    props: Record<string, unknown>
    config: ModalProps
    navigate: boolean
    state: ModalState = 'open'
    /** True while an instant modal waits for its page, and the adapter renders the loading panel. */
    loading: boolean
    /** A local modal that stays mounted between opens, and opens as this same modal each time. */
    readonly keepMounted: boolean
    /** Resolves once the modal closes, after the before-close callbacks let it, with the reason and result. */
    closed!: Promise<ModalCloseEvent>
    /** How the modal closed, from the moment it starts closing. */
    closeEvent: ModalCloseEvent | null = null
    /** Set by the adapter while a component renders the modal and plays its transitions. */
    mounted = false
    /** Whether the modal finished its enter transition, which the adapter reports with afterEnter(). */
    entered = false
    /** Set by the adapter: an element inside the dialog that popovers can render into, so they show above it. */
    portalContainer: HTMLElement | null = null
    /** Set by the adapter while a ModalTitle renders: the id the aria-labelledby of the dialog points to. */
    labelledBy: string | null = null
    /** Set by the adapter while a ModalDescription renders: the id the aria-describedby of the dialog points to. */
    describedBy: string | null = null
    /**
     * A close that waits for an async beforeClose callback of this modal, or of a modal stacked on it, to decide.
     *
     * @internal
     */
    pendingClose: Promise<boolean> | null = null

    protected listeners = new Map<string, Set<ModalEventListener>>()
    protected beforeCloseCallbacks = new Set<BeforeCloseCallback>()
    protected closeCallbacks: Array<(event: ModalCloseEvent) => void> = []
    protected afterEnterCallbacks: Array<() => void> = []
    protected afterLeaveCallbacks: Array<() => void> = []
    /** A function for each running poll that stops it. */
    protected polls = new Set<() => void>()
    protected guards = new Set<() => boolean>()
    protected guardRemovals = new Set<() => void>()
    /** Removes the callbacks and listeners of the visit that opened the modal. */
    protected visitCleanups: Array<() => void> = []
    /** Counts the pages that replaced the modal's outside its reloads, such as a form that redirected to the modal's URL. */
    protected pageRevision = 0
    /** Numbers reloads in the order they started, so a late response doesn't undo a newer one. */
    protected reloads = 0
    protected shownFullReload = 0
    protected shownReload = 0
    protected resolveClosed: (event: ModalCloseEvent) => void = () => {}

    constructor(options: ModalOptions) {
        this.id = options.id ?? generateId()
        this.name = options.name ?? null
        this.page = options.page ?? null
        this.component = options.component ?? null
        this.props = options.page ? pageProps(options.page) : (options.props ?? {})
        this.config = options.config ?? {}
        this.navigate = options.navigate ?? false
        this.loading = options.loading ?? false
        this.keepMounted = options.keepMounted ?? false
        this.startVisit(options)

        // Components pass these around on their own, such as onClick={modal.close}
        Object.assign(this, {
            close: this.close.bind(this),
            resolve: this.resolve.bind(this),
            closeOnSuccess: this.closeOnSuccess.bind(this),
            guard: this.guard.bind(this),
            setOpen: this.setOpen.bind(this),
            afterEnter: this.afterEnter.bind(this),
            afterLeave: this.afterLeave.bind(this),
            on: this.on.bind(this),
            off: this.off.bind(this),
            emit: this.emit.bind(this),
            reload: this.reload.bind(this),
            poll: this.poll.bind(this),
            onBeforeClose: this.onBeforeClose.bind(this),
            getParentModal: this.getParentModal.bind(this),
            getChildModal: this.getChildModal.bind(this),
        })
    }

    get isOpen(): boolean {
        return this.state === 'open'
    }

    get shouldRender(): boolean {
        return this.state !== 'closed'
    }

    get index(): number {
        return stack.modals.indexOf(this)
    }

    get onTopOfStack(): boolean {
        return stack.top() === this
    }

    get url(): string | null {
        return this.page?.url ?? null
    }

    /** The id of the modal's title, which names the dialog. */
    get titleId(): string {
        return `${this.id}-title`
    }

    /** The id of the modal's description, which describes the dialog. */
    get descriptionId(): string {
        return `${this.id}-description`
    }

    getParentModal(): Modal | null {
        return (
            stack.modals
                .slice(0, Math.max(this.index, 0))
                .reverse()
                .find((modal) => modal.isOpen) ?? null
        )
    }

    getChildModal(): Modal | null {
        return this.index < 0 ? null : (stack.modals.slice(this.index + 1).find((modal) => modal.isOpen) ?? null)
    }

    /**
     * Register a callback that may keep the modal open. Returns a function that removes it.
     */
    onBeforeClose(callback: BeforeCloseCallback): () => void {
        this.beforeCloseCallbacks.add(callback)

        return () => this.beforeCloseCallbacks.delete(callback)
    }

    /**
     * Protect unsaved changes. While the callback returns true, closing the
     * modal or leaving the page asks the user with the confirm config, and
     * reloading or closing the tab asks with the browser's own dialog.
     * Returns a function that removes the guard.
     */
    guard(isDirty: () => boolean, message: string = defaultGuardMessage): () => void {
        const check = () => isDirty()
        const removeCallback = this.onBeforeClose(({ reason, cancelable }) => {
            if (!cancelable || !check()) {
                return
            }

            return (getConfig('confirm') as ConfirmCallback)(message, { modal: this, reason })
        })
        const releaseUnload = guardUnload()

        const remove = () => {
            if (this.guardRemovals.delete(remove)) {
                removeCallback()
                this.guards.delete(check)
                releaseUnload()
            }
        }

        this.guards.add(check)
        this.guardRemovals.add(remove)

        return remove
    }

    /**
     * Whether a guard reports unsaved changes.
     */
    isDirty(): boolean {
        return [...this.guards].some((check) => check())
    }

    /**
     * Close the modal and the modals stacked on it, top first. Resolves to
     * false when a beforeClose callback kept one of them open. Without async
     * callbacks, the state changes before this returns. The result goes to
     * this modal alone: the modals stacked on it close without one.
     */
    close(reason: CloseReason = 'programmatic', options: CloseOptions = {}): Promise<boolean> {
        // As an event handler, such as onClick={close}, the first argument is the event
        return Promise.resolve(this.closeNow(typeof reason === 'string' ? reason : 'programmatic', options))
    }

    /**
     * Close the modal with a result for the opener, like close('programmatic', { result }).
     */
    resolve(result?: unknown, options: Omit<CloseOptions, 'result'> = {}): Promise<boolean> {
        return this.close('programmatic', { ...options, result })
    }

    /**
     * Options for a form or request that close this modal once it succeeds, such as
     * form.post(url, modal.closeOnSuccess({ onError })). The other options pass
     * through, and their onSuccess runs first. The result may be a function of what
     * onSuccess receives. Guards don't ask, as the request just saved the changes.
     */
    closeOnSuccess<TOptions extends CloseOnSuccessOptions = CloseOnSuccessOptions>(
        options: TOptions = {} as TOptions,
    ): Omit<TOptions, 'result'> & { onSuccess: (...args: unknown[]) => Promise<unknown> } {
        const { result, ...rest } = options
        const onSuccess = options.onSuccess as ((...args: unknown[]) => unknown) | undefined

        return {
            ...rest,
            onSuccess: async (...args: unknown[]) => {
                const value = await onSuccess?.(...args)

                this.close('programmatic', { force: true, result: typeof result === 'function' ? result(...args) : result })

                return value
            },
        }
    }

    protected closeNow(reason: CloseReason, options: CloseOptions): boolean | Promise<boolean> {
        if (this.state !== 'open') {
            return true
        }

        const child = this.getChildModal()
        const closed = child
            ? then(child.closeNow(reason, { ...options, result: undefined }), (childClosed) => childClosed && this.closeNow(reason, options))
            : this.closeSelf(reason, options)

        if (closed instanceof Promise) {
            const settle = () => {
                if (this.pendingClose === closed) {
                    this.pendingClose = null
                }
            }

            this.pendingClose = closed
            closed.then(settle, settle)
        }

        return closed
    }

    /**
     * Close this modal on its own, leaving the modals stacked on it open, such
     * as the modal an instant modal replaces once its page arrives.
     *
     * @internal
     */
    closeSelf(reason: CloseReason, options: CloseOptions = {}, cancelled?: () => boolean): boolean | Promise<boolean> {
        return then(this.allowsClose(reason, !options.force), (allowed) => {
            if (cancelled?.()) {
                return false
            }

            if (!allowed || this.state !== 'open') {
                return allowed
            }

            const event: ModalCloseEvent = { reason, result: options.result }

            this.state = 'closing'
            this.closeEvent = event
            this.stopPolls()
            this.closeCallbacks.splice(0).forEach((callback) => callback(event))
            this.resolveClosed(event)
            stack.notify()
            stackHooks.closing(this, reason)

            if (options.immediate || !this.mounted) {
                this.afterLeave()
            }

            return true
        })
    }

    /**
     * Open a kept local modal again, with the props, config, and callbacks of the new visit.
     *
     * @internal
     */
    reopen(options: ModalOptions): void {
        if (this.state === 'closing') {
            this.afterLeave()
        }

        this.state = 'open'
        this.closeEvent = null
        this.props = options.props ?? {}
        this.config = options.config ?? {}
        this.startVisit(options)
    }

    protected startVisit(options: ModalOptions): void {
        this.closed = new Promise((resolve) => (this.resolveClosed = resolve))
        // A kept modal enters again each time it opens
        this.entered = false
        this.afterEnterCallbacks = options.onAfterEnter ? [options.onAfterEnter] : []

        if (options.beforeClose) {
            this.visitCleanups.push(this.onBeforeClose(options.beforeClose))
        }

        if (options.onClose) {
            this.closeCallbacks.push(options.onClose)
        }

        if (options.onAfterLeave) {
            this.afterLeaveCallbacks.push(options.onAfterLeave)
        }

        if (options.onClosePrevented) {
            this.visitCleanups.push(this.on('close-prevented', options.onClosePrevented))
        }

        Object.entries(options.listeners ?? {}).forEach(([event, listener]) => this.visitCleanups.push(this.on(event, listener)))
    }

    setOpen(open: boolean): void {
        if (!open) {
            this.close()
        }
    }

    /**
     * Called by the adapter once the enter transition finished. Only the first call counts.
     */
    afterEnter(): void {
        if (this.entered || this.state !== 'open') {
            return
        }

        this.entered = true
        this.afterEnterCallbacks.splice(0).forEach((callback) => callback())
        stack.notify()
    }

    /**
     * Called by the adapter once the leave transition finished. Removes the modal from the stack.
     */
    afterLeave(): void {
        if (this.state !== 'closing') {
            return
        }

        this.state = 'closed'
        this.visitCleanups.splice(0).forEach((cleanup) => cleanup())

        if (!this.keepMounted) {
            // The components of a kept modal stay mounted, with the listeners and guards they registered
            this.listeners.clear()
            this.guardRemovals.forEach((remove) => remove())
        }

        stack.remove(this)
        this.afterLeaveCallbacks.splice(0).forEach((callback) => callback())
    }

    on(event: string, callback: ModalEventListener): () => void {
        const name = kebabCase(event)

        if (!this.listeners.has(name)) {
            this.listeners.set(name, new Set())
        }

        this.listeners.get(name)!.add(callback)

        return () => this.off(event, callback)
    }

    off(event: string, callback?: ModalEventListener): void {
        const name = kebabCase(event)

        if (callback) {
            this.listeners.get(name)?.delete(callback)
        } else {
            this.listeners.delete(name)
        }
    }

    emit(event: string, ...args: unknown[]): void {
        this.listeners.get(kebabCase(event))?.forEach((callback) => callback(...args))
    }

    /**
     * Reload the props of a page modal from its URL. Like a partial reload of
     * the main page, only and except reload some props, and props the server
     * marks as merge props are merged into the current ones.
     */
    async reload(options: ReloadOptions = {}): Promise<void> {
        const page = this.page

        if (!page) {
            return
        }

        const partial = Boolean(options.only?.length || options.except?.length || options.reset?.length)
        const revision = this.pageRevision
        const sequence = ++this.reloads
        const outdated = () => this.pageRevision !== revision || sequence < this.shownFullReload

        // Like Inertia drops the requests of a page you leave, the response is dropped, redirects and errors
        // included, once the modal closed or shows another page, such as after a reload that redirected
        const left = () => this.state !== 'open' || this.page?.component !== page.component || !samePath(this.page.url, page.url)

        options.onStart?.()

        try {
            const result = await requestPage({
                url: page.url,
                method: options.method ?? 'get',
                data: options.data,
                headers: {
                    ...options.headers,
                    [HEADER_MODAL]: this.id,
                    ...(stack.baseUrl ? { [HEADER_BASE_URL]: stack.baseUrl } : {}),
                },
                page,
                partial: partial ? { component: page.component, only: options.only, except: options.except, reset: options.reset } : undefined,
                progress: false,
                cancelled: left,
                onHttpException: async (status) => {
                    if (!options.closeOnError?.includes(status)) {
                        return false
                    }

                    const cancelled = () => left() || outdated() || sequence < this.shownReload

                    if (!cancelled()) {
                        await this.closeSelf('error', { force: true }, cancelled)
                    }

                    return true
                },
            })

            if (!this.page || left()) {
                return
            }

            if (result.type === 'handled') {
                // Unless the browser leaves the page for a full page visit
                if (result.error !== undefined) {
                    options.onError?.(result.error)
                }

                return
            }

            // A partial reload leaves out the modal marker, like every prop it wasn't asked for
            const reloaded = partial ? result.page.component === page.component : result.modal

            if (!reloaded) {
                stackHooks.handOff(result.page)

                return
            }

            // A partial reload merges into the current props, which another reload may have changed meanwhile. A full
            // reload is outdated once another page replaced the modal's, or a full reload that started later is shown
            if (!partial && outdated()) {
                return
            }

            const merged = mergePage(this.page, result.page, { partial, only: options.only, except: options.except, preserveErrors: options.preserveErrors })
            const reloadedPage = options.preserveUrl ? { ...merged, url: this.page.url } : merged

            if (!partial) {
                this.shownFullReload = sequence
            }

            this.shownReload = Math.max(this.shownReload, sequence)
            this.setPage(reloadedPage)
            // Like Inertia's own reload, the server leaves the deferred props out again
            const deferred = partial ? undefined : this.loadDeferredProps(options.closeOnError)

            options.onSuccess?.(this.props)

            if (options.closeOnError?.length) {
                await deferred
            }
        } catch (error) {
            options.onError?.(error)
        } finally {
            options.onFinish?.()
        }
    }

    /**
     * Reload the modal's props on an interval while it is open. With the pause
     * option, it skips its reloads while the browser tab is in the background,
     * and once the tab shows again, makes the reload it skipped at once.
     */
    poll(
        interval: number,
        options: ReloadOptions = {},
        { autoStart = true, background = 'continue' }: PollOptions = {},
    ): { start: () => void; stop: () => void } {
        const reload = () => this.reload({ preserveErrors: true, ...options })
        let cleanup: (() => void) | null = null

        const stop = () => {
            if (cleanup) {
                cleanup()
                this.polls.delete(cleanup)
                cleanup = null
            }
        }

        const start = () => {
            stop()

            if (this.state !== 'open' || !isBrowser) {
                return
            }

            let skipped = false

            const timer = setInterval(() => {
                if (background === 'pause' && document.hidden) {
                    skipped = true
                } else {
                    reload()
                }
            }, interval)

            // Like Inertia's polling, it goes on with its interval from the reload it makes
            const onVisibilityChange = () => {
                if (skipped && !document.hidden) {
                    start()
                    reload()
                }
            }

            if (background === 'pause') {
                document.addEventListener('visibilitychange', onVisibilityChange)
            }

            cleanup = () => {
                clearInterval(timer)
                document.removeEventListener('visibilitychange', onVisibilityChange)
            }

            this.polls.add(cleanup)
        }

        if (autoStart) {
            start()
        }

        return { start, stop }
    }

    /**
     * Load the props the server deferred, one request per group.
     */
    async loadDeferredProps(closeOnError?: number[]): Promise<void> {
        await Promise.all(Object.values(this.page?.deferredProps ?? {}).map((group) => this.reload({ only: group, preserveErrors: true, closeOnError })))
    }

    updatePage(page: PageResponse): void {
        this.pageRevision++
        this.setPage(page)
    }

    /**
     * Show the page a reload of the modal returned. Unlike a new page from
     * updatePage(), it leaves the other reloads in flight current.
     */
    protected setPage(page: PageResponse): void {
        this.page = page
        this.props = pageProps(page)
        stack.notify()
    }

    updateProps(props: Record<string, unknown>): void {
        this.props = { ...this.props, ...props }
        stack.notify()
    }

    /**
     * Run the before-close callbacks without closing. False when one kept the modal open.
     *
     * @internal
     */
    allowsClose(reason: CloseReason, cancelable: boolean): boolean | Promise<boolean> {
        let cancelled = false
        const callbacks = [...this.beforeCloseCallbacks]

        const event: BeforeCloseEvent = {
            reason,
            cancelable,
            cancel: () => {
                cancelled = cancelable
            },
        }

        const run = (from: number): boolean | Promise<boolean> => {
            for (let index = from; index < callbacks.length; index++) {
                const result = callbacks[index](event)

                if (result instanceof Promise) {
                    return result.then((value) => {
                        cancelled ||= value === false && cancelable

                        return cancelled ? false : run(index + 1)
                    })
                }

                cancelled ||= result === false && cancelable

                if (cancelled) {
                    return false
                }
            }

            return true
        }

        return run(0)
    }

    protected stopPolls(): void {
        this.polls.forEach((stop) => stop())
        this.polls.clear()
    }
}

/**
 * Continue with the value, synchronously when it isn't a promise.
 */
function then<T, R>(value: T | Promise<T>, callback: (value: T) => R | Promise<R>): R | Promise<R> {
    return value instanceof Promise ? value.then(callback) : callback(value)
}

let unloadGuards = 0

function onBeforeUnload(event: BeforeUnloadEvent): void {
    if (stack.modals.some((modal) => modal.isOpen && modal.isDirty())) {
        event.preventDefault()
        // Browsers before Chrome 119 show the dialog once returnValue is set
        event.returnValue = true
    }
}

/**
 * Listen to beforeunload while a guard exists, so pages without one stay eligible for the back/forward cache.
 */
function guardUnload(): () => void {
    if (unloadGuards++ === 0 && isBrowser) {
        window.addEventListener('beforeunload', onBeforeUnload)
    }

    return () => {
        if (--unloadGuards === 0 && isBrowser) {
            window.removeEventListener('beforeunload', onBeforeUnload)
        }
    }
}

/**
 * The props a page modal's component receives: the page props without the modal metadata.
 */
function pageProps(page: PageResponse): Record<string, unknown> {
    const { [MODAL_PROP]: _meta, ...props } = page.props

    return props
}

type Listener = () => void

/**
 * The open modals, from bottom to top. Adapters subscribe to re-render when
 * the stack or one of its modals changes.
 */
class ModalStack {
    modals: Modal[] = []

    protected base: string | null = null
    protected version = 0
    protected listeners = new Set<Listener>()
    protected localModals = new Map<string, { count: number; keepMounted: boolean }>()
    /** The modal of each kept local modal, which opens again instead of a new one. */
    protected keptModals = new Map<string, Modal>()

    subscribe = (listener: Listener): (() => void) => {
        this.listeners.add(listener)

        return () => this.listeners.delete(listener)
    }

    /** The URL of the page beneath the modals, without the modal URL that may show in the address bar. */
    get baseUrl(): string | null {
        return this.base
    }

    set baseUrl(url: string | null) {
        if (url !== this.base) {
            this.base = url
            // The adapters give it out with the stack, and it may change while the modals stay
            this.notify()
        }
    }

    getVersion = (): number => this.version

    notify(): void {
        this.version++
        this.listeners.forEach((listener) => listener())
    }

    /**
     * The open modal on top, which handles Escape, focus, and outside clicks.
     */
    top(): Modal | null {
        return [...this.modals].reverse().find((modal) => modal.isOpen) ?? null
    }

    find(id: string): Modal | null {
        return this.modals.find((modal) => modal.id === id) ?? null
    }

    hasOpenModals(): boolean {
        return this.modals.some((modal) => modal.isOpen)
    }

    add(modal: Modal, index = this.modals.length): Modal {
        this.modals.splice(index, 0, modal)

        if (modal.keepMounted && modal.name) {
            this.keptModals.set(modal.name, modal)
        }

        this.notify()

        return modal
    }

    remove(modal: Modal): void {
        const index = this.modals.indexOf(modal)

        if (index === -1) {
            return
        }

        this.modals.splice(index, 1)

        if (this.modals.length === 0) {
            this.base = null
            stackHooks.emptied()
        }

        this.notify()
    }

    /**
     * Close every modal, top first.
     */
    closeAll(reason: CloseReason = 'programmatic', options: CloseOptions = {}): Promise<boolean> {
        const bottom = this.modals.find((modal) => modal.isOpen)

        return bottom ? bottom.close(reason, options) : Promise.resolve(true)
    }

    /**
     * Ask the before-close callbacks of the modals, top first, whether they may
     * close, without closing them. False once one of them keeps its modal open.
     */
    allowClose(modals: Modal[], reason: CloseReason): boolean | Promise<boolean> {
        const ask = (index: number): boolean | Promise<boolean> =>
            index < 0 ? true : then(modals[index].allowsClose(reason, true), (allowed) => allowed && ask(index - 1))

        return ask(modals.length - 1)
    }

    registerLocalModal(name: string, { keepMounted = false }: { keepMounted?: boolean } = {}): () => void {
        this.localModals.set(name, { count: (this.localModals.get(name)?.count ?? 0) + 1, keepMounted })

        return () => {
            const count = (this.localModals.get(name)?.count ?? 1) - 1

            if (count > 0) {
                this.localModals.set(name, { count, keepMounted: this.localModals.get(name)!.keepMounted })
            } else {
                this.localModals.delete(name)
                this.keptModals.delete(name)
            }
        }
    }

    hasLocalModal(name: string): boolean {
        return this.localModals.has(name)
    }

    /**
     * Whether the declaration of a local modal keeps it mounted between opens.
     */
    keepsMounted(name: string): boolean {
        return this.localModals.get(name)?.keepMounted ?? false
    }

    /**
     * The modal of a kept local modal, open or closed, once it opened.
     */
    keptModal(name: string): Modal | null {
        return this.keptModals.get(name) ?? null
    }

    /**
     * Remove every modal at once, without transitions or callbacks. For tests and teardown.
     */
    reset(): void {
        this.modals = []
        this.base = null
        this.keptModals.clear()
        this.notify()
    }
}

export const stack = new ModalStack()
