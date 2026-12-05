import { BeforeCloseCallback, CloseReason, ModalEventListener, ModalProps, ModalState, PageResponse, PollOptions, ReloadOptions } from './types';
export interface CloseOptions {
    /** Close even when a beforeClose callback cancels. */
    force?: boolean;
    /** Skip the leave transition and remove the modal at once. */
    immediate?: boolean;
}
export interface ModalOptions {
    id?: string;
    /** The name of a local modal, declared with <Modal name="...">. */
    name?: string | null;
    page?: PageResponse | null;
    component?: unknown;
    props?: Record<string, unknown>;
    config?: ModalProps;
    navigate?: boolean;
    beforeClose?: BeforeCloseCallback;
    onClose?: () => void;
    onAfterLeave?: () => void;
}
/**
 * Hooks the engine registers to keep the URL and history in step with the stack.
 */
export declare const stackHooks: {
    closing: (_modal: Modal, _reason: CloseReason) => void;
    emptied: () => void;
    handOff: (_page: PageResponse) => void;
};
/**
 * One modal in the stack: a page fetched from the server, or a local modal
 * declared in a component. Its state goes from open to closing, while the
 * leave transition plays, to closed, when it leaves the stack.
 */
export declare class Modal {
    readonly id: string;
    readonly name: string | null;
    page: PageResponse | null;
    /** The resolved component of a page modal, as the framework adapter renders it. */
    component: unknown;
    props: Record<string, unknown>;
    config: ModalProps;
    navigate: boolean;
    state: ModalState;
    /** Set by the adapter while a component renders the modal and plays its transitions. */
    mounted: boolean;
    /** Set by the adapter: an element inside the dialog that popovers can render into, so they show above it. */
    portalContainer: HTMLElement | null;
    /** Set by the adapter while a ModalTitle renders: the id the aria-labelledby of the dialog points to. */
    labelledBy: string | null;
    /** Set by the adapter while a ModalDescription renders: the id the aria-describedby of the dialog points to. */
    describedBy: string | null;
    protected listeners: Map<string, Set<ModalEventListener>>;
    protected beforeCloseCallbacks: Set<BeforeCloseCallback>;
    protected closeCallbacks: Array<() => void>;
    protected afterLeaveCallbacks: Array<() => void>;
    protected polls: Set<number>;
    constructor(options: ModalOptions);
    get isOpen(): boolean;
    get shouldRender(): boolean;
    get index(): number;
    get onTopOfStack(): boolean;
    get url(): string | null;
    /** The id of the modal's title, which names the dialog. */
    get titleId(): string;
    /** The id of the modal's description, which describes the dialog. */
    get descriptionId(): string;
    getParentModal(): Modal | null;
    getChildModal(): Modal | null;
    /**
     * Register a callback that may keep the modal open. Returns a function that removes it.
     */
    onBeforeClose(callback: BeforeCloseCallback): () => void;
    /**
     * Close the modal and the modals stacked on it, top first. Resolves to
     * false when a beforeClose callback kept one of them open. Without async
     * callbacks, the state changes before this returns.
     */
    close(reason?: CloseReason, options?: CloseOptions): Promise<boolean>;
    protected closeNow(reason: CloseReason, options: CloseOptions): boolean | Promise<boolean>;
    setOpen(open: boolean): void;
    /**
     * Called by the adapter once the leave transition finished. Removes the modal from the stack.
     */
    afterLeave(): void;
    on(event: string, callback: ModalEventListener): () => void;
    off(event: string, callback?: ModalEventListener): void;
    emit(event: string, ...args: unknown[]): void;
    /**
     * Reload the props of a page modal from its URL. Like a partial reload of
     * the main page, only and except reload some props, and props the server
     * marks as merge props are merged into the current ones.
     */
    reload(options?: ReloadOptions): Promise<void>;
    /**
     * Reload the modal's props on an interval while it is open.
     */
    poll(interval: number, options?: ReloadOptions, { autoStart }?: PollOptions): {
        start: () => void;
        stop: () => void;
    };
    /**
     * Load the props the server deferred, one request per group.
     */
    loadDeferredProps(): void;
    updatePage(page: PageResponse): void;
    updateProps(props: Record<string, unknown>): void;
    protected allowsClose(reason: CloseReason, cancelable: boolean): boolean | Promise<boolean>;
    protected stopPolls(): void;
}
type Listener = () => void;
/**
 * The open modals, from bottom to top. Adapters subscribe to re-render when
 * the stack or one of its modals changes.
 */
declare class ModalStack {
    modals: Modal[];
    /** The URL of the page beneath the modals, without the modal URL that may show in the address bar. */
    baseUrl: string | null;
    protected version: number;
    protected listeners: Set<Listener>;
    protected localModals: Map<string, number>;
    subscribe: (listener: Listener) => (() => void);
    getVersion: () => number;
    notify(): void;
    /**
     * The open modal on top, which handles Escape, focus, and outside clicks.
     */
    top(): Modal | null;
    find(id: string): Modal | null;
    hasOpenModals(): boolean;
    add(modal: Modal, index?: number): Modal;
    remove(modal: Modal): void;
    /**
     * Close every modal, top first.
     */
    closeAll(reason?: CloseReason, options?: CloseOptions): Promise<boolean>;
    registerLocalModal(name: string): () => void;
    hasLocalModal(name: string): boolean;
    /**
     * Remove every modal at once, without transitions or callbacks. For tests and teardown.
     */
    reset(): void;
}
export declare const stack: ModalStack;
export {};
