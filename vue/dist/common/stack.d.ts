import { Page, VisitOptions } from '@inertiajs/core';
import { BeforeCloseCallback, ClosePreventedEvent, CloseReason, ModalCloseEvent, ModalEventListener, ModalProps, ModalState, PageResponse, PollOptions, ReloadOptions } from './types';
export interface CloseOptions {
    /** Close even when a beforeClose callback cancels. */
    force?: boolean;
    /** Skip the leave transition and remove the modal at once. */
    immediate?: boolean;
    /** The value the opener receives from the closed promise, the close event, and onClose. */
    result?: unknown;
}
/**
 * What closeOnSuccess() takes: the options of the form submit or visit, and
 * the result the opener receives, or a function that receives what onSuccess
 * receives, such as the response of useHttp, and returns it.
 */
export type CloseOnSuccessOptions = Omit<VisitOptions, 'onSuccess'> & {
    onSuccess?: (page: Page) => unknown;
    result?: unknown;
};
export interface ModalOptions {
    id?: string;
    /** The name of a local modal, declared with <Modal name="...">. */
    name?: string | null;
    page?: PageResponse | null;
    component?: unknown;
    props?: Record<string, unknown>;
    config?: ModalProps;
    navigate?: boolean;
    /** Whether the modal waits for its page, as an instant modal does until the server responds. */
    loading?: boolean;
    /** Whether a local modal stays mounted between opens. */
    keepMounted?: boolean;
    beforeClose?: BeforeCloseCallback;
    onClose?: (event: ModalCloseEvent) => void;
    onClosePrevented?: (event: ClosePreventedEvent) => void;
    onAfterEnter?: () => void;
    onAfterLeave?: () => void;
    listeners?: Record<string, ModalEventListener>;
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
    /** The resolved component of a page modal or a component modal, as the framework adapter renders it. */
    component: unknown;
    props: Record<string, unknown>;
    config: ModalProps;
    navigate: boolean;
    state: ModalState;
    /** True while an instant modal waits for its page, and the adapter renders the loading panel. */
    loading: boolean;
    /** A local modal that stays mounted between opens, and opens as this same modal each time. */
    readonly keepMounted: boolean;
    /** Resolves once the modal closes, after the before-close callbacks let it, with the reason and result. */
    closed: Promise<ModalCloseEvent>;
    /** How the modal closed, from the moment it starts closing. */
    closeEvent: ModalCloseEvent | null;
    /** Set by the adapter while a component renders the modal and plays its transitions. */
    mounted: boolean;
    /** Whether the modal finished its enter transition, which the adapter reports with afterEnter(). */
    entered: boolean;
    /** Set by the adapter: an element inside the dialog that popovers can render into, so they show above it. */
    portalContainer: HTMLElement | null;
    /** Set by the adapter while a ModalTitle renders: the id the aria-labelledby of the dialog points to. */
    labelledBy: string | null;
    /** Set by the adapter while a ModalDescription renders: the id the aria-describedby of the dialog points to. */
    describedBy: string | null;
    /**
     * A close that waits for an async beforeClose callback of this modal, or of a modal stacked on it, to decide.
     *
     * @internal
     */
    pendingClose: Promise<boolean> | null;
    protected listeners: Map<string, Set<ModalEventListener>>;
    protected beforeCloseCallbacks: Set<BeforeCloseCallback>;
    protected closeCallbacks: Array<(event: ModalCloseEvent) => void>;
    protected afterEnterCallbacks: Array<() => void>;
    protected afterLeaveCallbacks: Array<() => void>;
    /** A function for each running poll that stops it. */
    protected polls: Set<() => void>;
    protected guards: Set<() => boolean>;
    protected guardRemovals: Set<() => void>;
    /** Removes the callbacks and listeners of the visit that opened the modal. */
    protected visitCleanups: Array<() => void>;
    /** Counts the pages that replaced the modal's outside its reloads, such as a form that redirected to the modal's URL. */
    protected pageRevision: number;
    /** Numbers reloads in the order they started, so a late response doesn't undo a newer one. */
    protected reloads: number;
    protected shownFullReload: number;
    protected shownReload: number;
    protected resolveClosed: (event: ModalCloseEvent) => void;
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
     * Protect unsaved changes. While the callback returns true, closing the
     * modal or leaving the page asks the user with the confirm config, and
     * reloading or closing the tab asks with the browser's own dialog.
     * Returns a function that removes the guard.
     */
    guard(isDirty: () => boolean, message?: string): () => void;
    /**
     * Whether a guard reports unsaved changes.
     */
    isDirty(): boolean;
    /**
     * Close the modal and the modals stacked on it, top first. Resolves to
     * false when a beforeClose callback kept one of them open. Without async
     * callbacks, the state changes before this returns. The result goes to
     * this modal alone: the modals stacked on it close without one.
     */
    close(reason?: CloseReason, options?: CloseOptions): Promise<boolean>;
    /**
     * Close the modal with a result for the opener, like close('programmatic', { result }).
     */
    resolve(result?: unknown, options?: Omit<CloseOptions, 'result'>): Promise<boolean>;
    /**
     * Options for a form or request that close this modal once it succeeds, such as
     * form.post(url, modal.closeOnSuccess({ onError })). The other options pass
     * through, and their onSuccess runs first. The result may be a function of what
     * onSuccess receives. Guards don't ask, as the request just saved the changes.
     */
    closeOnSuccess<TOptions extends CloseOnSuccessOptions = CloseOnSuccessOptions>(options?: TOptions): Omit<TOptions, 'result'> & {
        onSuccess: (...args: unknown[]) => Promise<unknown>;
    };
    protected closeNow(reason: CloseReason, options: CloseOptions): boolean | Promise<boolean>;
    /**
     * Close this modal on its own, leaving the modals stacked on it open, such
     * as the modal an instant modal replaces once its page arrives.
     *
     * @internal
     */
    closeSelf(reason: CloseReason, options?: CloseOptions, cancelled?: () => boolean): boolean | Promise<boolean>;
    /**
     * Open a kept local modal again, with the props, config, and callbacks of the new visit.
     *
     * @internal
     */
    reopen(options: ModalOptions): void;
    protected startVisit(options: ModalOptions): void;
    setOpen(open: boolean): void;
    /**
     * Called by the adapter once the enter transition finished. Only the first call counts.
     */
    afterEnter(): void;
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
     * Reload the modal's props on an interval while it is open. With the pause
     * option, it skips its reloads while the browser tab is in the background,
     * and once the tab shows again, makes the reload it skipped at once.
     */
    poll(interval: number, options?: ReloadOptions, { autoStart, background }?: PollOptions): {
        start: () => void;
        stop: () => void;
    };
    /**
     * Load the props the server deferred, one request per group.
     */
    loadDeferredProps(closeOnError?: number[]): Promise<void>;
    updatePage(page: PageResponse): void;
    /**
     * Show the page a reload of the modal returned. Unlike a new page from
     * updatePage(), it leaves the other reloads in flight current.
     */
    protected setPage(page: PageResponse): void;
    updateProps(props: Record<string, unknown>): void;
    /**
     * Run the before-close callbacks without closing. False when one kept the modal open.
     *
     * @internal
     */
    allowsClose(reason: CloseReason, cancelable: boolean): boolean | Promise<boolean>;
    protected stopPolls(): void;
}
type Listener = () => void;
/**
 * The open modals, from bottom to top. Adapters subscribe to re-render when
 * the stack or one of its modals changes.
 */
declare class ModalStack {
    modals: Modal[];
    protected base: string | null;
    protected version: number;
    protected listeners: Set<Listener>;
    protected localModals: Map<string, {
        count: number;
        keepMounted: boolean;
    }>;
    /** The modal of each kept local modal, which opens again instead of a new one. */
    protected keptModals: Map<string, Modal>;
    subscribe: (listener: Listener) => (() => void);
    /** The URL of the page beneath the modals, without the modal URL that may show in the address bar. */
    get baseUrl(): string | null;
    set baseUrl(url: string | null);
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
    /**
     * Ask the before-close callbacks of the modals, top first, whether they may
     * close, without closing them. False once one of them keeps its modal open.
     */
    allowClose(modals: Modal[], reason: CloseReason): boolean | Promise<boolean>;
    registerLocalModal(name: string, { keepMounted }?: {
        keepMounted?: boolean;
    }): () => void;
    hasLocalModal(name: string): boolean;
    /**
     * Whether the declaration of a local modal keeps it mounted between opens.
     */
    keepsMounted(name: string): boolean;
    /**
     * The modal of a kept local modal, open or closed, once it opened.
     */
    keptModal(name: string): Modal | null;
    /**
     * Remove every modal at once, without transitions or callbacks. For tests and teardown.
     */
    reset(): void;
}
export declare const stack: ModalStack;
export {};
