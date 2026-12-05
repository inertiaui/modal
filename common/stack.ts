import { generateId, kebabCase } from './helpers'
import { mergePage } from './merge'
import { HEADER_BASE_URL, HEADER_MODAL, MODAL_PROP, requestPage } from './request'
import type {
    BeforeCloseCallback,
    BeforeCloseEvent,
    CloseReason,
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
    beforeClose?: BeforeCloseCallback
    onClose?: () => void
    onAfterLeave?: () => void
}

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
    /** The resolved component of a page modal, as the framework adapter renders it. */
    component: unknown
    props: Record<string, unknown>
    config: ModalProps
    navigate: boolean
    state: ModalState = 'open'
    /** Set by the adapter while a component renders the modal and plays its transitions. */
    mounted = false
    /** Set by the adapter: an element inside the dialog that popovers can render into, so they show above it. */
    portalContainer: HTMLElement | null = null
    /** Set by the adapter while a ModalTitle renders: the id the aria-labelledby of the dialog points to. */
    labelledBy: string | null = null
    /** Set by the adapter while a ModalDescription renders: the id the aria-describedby of the dialog points to. */
    describedBy: string | null = null

    protected listeners = new Map<string, Set<ModalEventListener>>()
    protected beforeCloseCallbacks = new Set<BeforeCloseCallback>()
    protected closeCallbacks: Array<() => void> = []
    protected afterLeaveCallbacks: Array<() => void> = []
    protected polls = new Set<ReturnType<typeof setInterval>>()

    constructor(options: ModalOptions) {
        this.id = options.id ?? generateId()
        this.name = options.name ?? null
        this.page = options.page ?? null
        this.component = options.component ?? null
        this.props = options.page ? pageProps(options.page) : (options.props ?? {})
        this.config = options.config ?? {}
        this.navigate = options.navigate ?? false

        if (options.beforeClose) {
            this.beforeCloseCallbacks.add(options.beforeClose)
        }

        if (options.onClose) {
            this.closeCallbacks.push(options.onClose)
        }

        if (options.onAfterLeave) {
            this.afterLeaveCallbacks.push(options.onAfterLeave)
        }

        // Components pass these around on their own, such as onClick={modal.close}
        Object.assign(this, {
            close: this.close.bind(this),
            setOpen: this.setOpen.bind(this),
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
     * Close the modal and the modals stacked on it, top first. Resolves to
     * false when a beforeClose callback kept one of them open. Without async
     * callbacks, the state changes before this returns.
     */
    close(reason: CloseReason = 'programmatic', options: CloseOptions = {}): Promise<boolean> {
        // As an event handler, such as onClick={close}, the first argument is the event
        return Promise.resolve(this.closeNow(typeof reason === 'string' ? reason : 'programmatic', options))
    }

    protected closeNow(reason: CloseReason, options: CloseOptions): boolean | Promise<boolean> {
        if (this.state !== 'open') {
            return true
        }

        const child = this.getChildModal()

        if (child) {
            return then(child.closeNow(reason, options), (closed) => closed && this.closeNow(reason, options))
        }

        return then(this.allowsClose(reason, !options.force), (allowed) => {
            if (!allowed || this.state !== 'open') {
                return allowed
            }

            this.state = 'closing'
            this.stopPolls()
            this.closeCallbacks.splice(0).forEach((callback) => callback())
            stack.notify()
            stackHooks.closing(this, reason)

            if (options.immediate || !this.mounted) {
                this.afterLeave()
            }

            return true
        })
    }

    setOpen(open: boolean): void {
        if (!open) {
            this.close()
        }
    }

    /**
     * Called by the adapter once the leave transition finished. Removes the modal from the stack.
     */
    afterLeave(): void {
        if (this.state !== 'closing') {
            return
        }

        this.state = 'closed'
        this.listeners.clear()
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
            })

            if (result.type === 'handled') {
                options.onError?.(result.error)

                return
            }

            // A partial reload leaves out the modal marker, like every prop it wasn't asked for
            const reloaded = partial ? result.page.component === page.component : result.modal

            if (!reloaded) {
                stackHooks.handOff(result.page)

                return
            }

            // A partial reload merges into the current props, which another reload may have changed meanwhile
            if (this.state !== 'open' || !this.page || (!partial && this.page !== page)) {
                return
            }

            const merged = mergePage(this.page, result.page, { partial, only: options.only, except: options.except })
            this.updatePage(options.preserveUrl ? { ...merged, url: this.page.url } : merged)
            options.onSuccess?.(this.props)
        } catch (error) {
            options.onError?.(error)
        } finally {
            options.onFinish?.()
        }
    }

    /**
     * Reload the modal's props on an interval while it is open.
     */
    poll(interval: number, options: ReloadOptions = {}, { autoStart = true }: PollOptions = {}): { start: () => void; stop: () => void } {
        let timer: ReturnType<typeof setInterval> | null = null

        const stop = () => {
            if (timer !== null) {
                clearInterval(timer)
                this.polls.delete(timer)
                timer = null
            }
        }

        const start = () => {
            stop()

            if (this.state === 'open') {
                timer = setInterval(() => this.reload(options), interval)
                this.polls.add(timer)
            }
        }

        if (autoStart) {
            start()
        }

        return { start, stop }
    }

    /**
     * Load the props the server deferred, one request per group.
     */
    loadDeferredProps(): void {
        Object.values(this.page?.deferredProps ?? {}).forEach((group) => this.reload({ only: group }))
    }

    updatePage(page: PageResponse): void {
        this.page = page
        this.props = pageProps(page)
        stack.notify()
    }

    updateProps(props: Record<string, unknown>): void {
        this.props = { ...this.props, ...props }
        stack.notify()
    }

    protected allowsClose(reason: CloseReason, cancelable: boolean): boolean | Promise<boolean> {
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
        this.polls.forEach((timer) => clearInterval(timer))
        this.polls.clear()
    }
}

/**
 * Continue with the value, synchronously when it isn't a promise.
 */
function then<T, R>(value: T | Promise<T>, callback: (value: T) => R | Promise<R>): R | Promise<R> {
    return value instanceof Promise ? value.then(callback) : callback(value)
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
    /** The URL of the page beneath the modals, without the modal URL that may show in the address bar. */
    baseUrl: string | null = null

    protected version = 0
    protected listeners = new Set<Listener>()
    protected localModals = new Map<string, number>()

    subscribe = (listener: Listener): (() => void) => {
        this.listeners.add(listener)

        return () => this.listeners.delete(listener)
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
            this.baseUrl = null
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

    registerLocalModal(name: string): () => void {
        this.localModals.set(name, (this.localModals.get(name) ?? 0) + 1)

        return () => {
            const count = (this.localModals.get(name) ?? 1) - 1

            if (count > 0) {
                this.localModals.set(name, count)
            } else {
                this.localModals.delete(name)
            }
        }
    }

    hasLocalModal(name: string): boolean {
        return this.localModals.has(name)
    }

    /**
     * Remove every modal at once, without transitions or callbacks. For tests and teardown.
     */
    reset(): void {
        this.modals = []
        this.baseUrl = null
        this.notify()
    }
}

export const stack = new ModalStack()
