import { ComputedRef, InjectionKey, ShallowRef } from 'vue';
import { flushPrefetchedModals, prefetch, reloadAll, visitModal, Modal, CloseOptions, BeforeCloseCallback, CloseReason, ModalCloseEvent, ModalBreakpoint, ModalEventListener, ModalPartClasses, ModalProps, ModalRole, ModalScroll, PollOptions, ReloadOnCloseOptions, ReloadOptions, StackStyle } from '../../common';
/**
 * The options of a modal once the component, the link or visit, and the config are combined.
 */
export interface ResolvedModalConfig {
    slideover: boolean;
    closeButton: boolean;
    closeExplicitly: boolean;
    closeOnClickOutside: boolean;
    closeOnEscape: boolean;
    initialFocus: string | HTMLElement | null;
    finalFocus: string | HTMLElement | null;
    blocking: boolean;
    maxWidth: string;
    position: string;
    partClasses: ModalPartClasses;
    portal: string | HTMLElement;
    stack: StackStyle;
    role: ModalRole;
    scroll: ModalScroll;
    fullscreen: boolean;
    fullscreenBelow: ModalBreakpoint | false;
    swipeToClose: boolean;
    sheetBelow: ModalBreakpoint | false;
    reloadOnClose: boolean | 'all' | ReloadOnCloseOptions;
}
/**
 * A modal as its components see it, from useModal(), the slot props of
 * HeadlessModal, and its ref. The state is computed, so it stays live
 * when destructured.
 */
export interface ModalContext {
    readonly id: string;
    /** The name of a local modal. */
    readonly name: string | null;
    /** The id for the element that names the dialog, for its aria-labelledby. */
    readonly titleId: string;
    /** The id for the element that describes the dialog, for its aria-describedby. */
    readonly descriptionId: string;
    /** The modal in the stack, as visitModal() resolves it. */
    readonly instance: Modal;
    readonly props: ComputedRef<Record<string, unknown>>;
    readonly config: ComputedRef<ResolvedModalConfig>;
    readonly index: ComputedRef<number>;
    readonly isOpen: ComputedRef<boolean>;
    readonly onTopOfStack: ComputedRef<boolean>;
    readonly shouldRender: ComputedRef<boolean>;
    /** True while an instant modal waits for its page. */
    readonly loading: ComputedRef<boolean>;
    /** Resolves once the modal closes, with the reason and the result it closed with. */
    readonly closed: Promise<ModalCloseEvent>;
    /**
     * An element inside the dialog to portal popovers into, so they render
     * above a native dialog instead of behind it. Null until the dialog renders.
     */
    readonly portalContainer: ComputedRef<HTMLElement | null>;
    close: (reason?: CloseReason | Event, options?: CloseOptions) => Promise<boolean>;
    /** Close the modal with a result for the opener. */
    resolve: (result?: unknown, options?: Omit<CloseOptions, 'result'>) => Promise<boolean>;
    /** Options for a form or request that close the modal once it succeeds, such as form.post(url, closeOnSuccess()). */
    closeOnSuccess: Modal['closeOnSuccess'];
    /**
     * Ask before unsaved changes get lost while the callback returns true.
     * Called during setup, the guard goes when the component unmounts.
     */
    guard: (isDirty: () => boolean, message?: string) => () => void;
    setOpen: (open: boolean) => void;
    /** Call once a custom enter transition finished, which emits after-enter. The styled Modal calls it itself. */
    afterEnter: () => void;
    afterLeave: () => void;
    reload: (options?: ReloadOptions) => Promise<void>;
    poll: (interval: number, options?: ReloadOptions, pollOptions?: PollOptions) => {
        start: () => void;
        stop: () => void;
    };
    emit: (event: string, ...args: unknown[]) => void;
    on: (event: string, callback: ModalEventListener) => () => void;
    off: (event: string, callback?: ModalEventListener) => void;
    onBeforeClose: (callback: BeforeCloseCallback) => () => void;
    getParentModal: () => Modal | null;
    getChildModal: () => Modal | null;
}
/**
 * What the default slot of HeadlessModal and Modal receives.
 */
export interface HeadlessModalSlotProps {
    /** The props of the page modal, or of the local modal as passed to visitModal(). */
    props: Record<string, unknown>;
    id: string;
    index: number;
    isOpen: boolean;
    onTopOfStack: boolean;
    shouldRender: boolean;
    /** True while an instant modal waits for its page. */
    loading: boolean;
    config: ResolvedModalConfig;
    modalContext: ModalContext;
    close: ModalContext['close'];
    resolve: ModalContext['resolve'];
    afterEnter: ModalContext['afterEnter'];
    afterLeave: ModalContext['afterLeave'];
    setOpen: ModalContext['setOpen'];
    reload: ModalContext['reload'];
    emit: ModalContext['emit'];
    getParentModal: ModalContext['getParentModal'];
    getChildModal: ModalContext['getChildModal'];
    /** The id for the element that names the dialog, for its aria-labelledby. */
    titleId: string;
    /** The id for the element that describes the dialog, for its aria-describedby. */
    descriptionId: string;
    /** Each of the modal's props as well, unless the slot props above have one of the same name. */
    [prop: string]: unknown;
}
/**
 * What the ref of HeadlessModal and Modal exposes: the modal it renders, or
 * for a local modal, the last one opened.
 */
export interface ModalRef {
    readonly id: string | undefined;
    readonly index: number | undefined;
    readonly isOpen: boolean;
    readonly onTopOfStack: boolean;
    readonly shouldRender: boolean;
    readonly config: ResolvedModalConfig | undefined;
    readonly props: Record<string, unknown> | undefined;
    readonly modalContext: ModalContext | null;
    close: (reason?: CloseReason | Event, options?: CloseOptions) => Promise<boolean>;
    resolve: (result?: unknown, options?: Omit<CloseOptions, 'result'>) => Promise<boolean>;
    afterLeave: () => void;
    setOpen: (open: boolean) => void;
    reload: (options?: ReloadOptions) => Promise<void>;
    emit: (event: string, ...args: unknown[]) => void;
    getParentModal: () => Modal | null;
    getChildModal: () => Modal | null;
}
export interface InternalModalContext extends ModalContext {
    /** The options declared on the Modal or HeadlessModal component that renders the modal. */
    readonly declared: ShallowRef<() => ModalProps>;
}
export declare const modalKey: InjectionKey<InternalModalContext>;
/**
 * A ref that changes whenever the stack or one of its modals changes. Only
 * the browser subscribes, so server-side rendering leaves the stack alone.
 */
export declare function useStackVersion(): Readonly<ShallowRef<number>>;
/**
 * Keep the given values, leaving out the ones that are undefined or null.
 */
export declare function definedValues<T extends object>(values: T): Partial<T>;
/**
 * Combine the options of a modal: the link or visit wins over the
 * component, and the component wins over the config of its type.
 */
export declare function resolveConfig(declared: ModalProps, visit: ModalProps & {
    type?: string | null;
}): ResolvedModalConfig;
/**
 * The context of a modal, created once per modal.
 */
export declare function contextFor(modal: Modal): InternalModalContext;
/**
 * The modal the component renders in: a modal page, or a local modal. Null outside a modal.
 */
export declare function useModal(): ModalContext | null;
export interface ModalStack {
    /** The modals from bottom to top, including those playing their leave transition. */
    stack: ComputedRef<readonly Modal[]>;
    /** The URL of the page beneath the modals, without the modal URL that may show in the address bar. Null while the stack is empty. */
    baseUrl: ComputedRef<string | null>;
    visitModal: typeof visitModal;
    prefetch: typeof prefetch;
    flushPrefetchedModals: typeof flushPrefetchedModals;
    reloadAll: typeof reloadAll;
    /** Close every modal, top first. Forced, it skips beforeClose callbacks and leave transitions. */
    closeAll: (force?: boolean) => Promise<boolean>;
}
/**
 * The modal stack, from any component.
 */
export declare function useModalStack(): ModalStack;
/**
 * The listeners among a component's attributes that listen to modal events,
 * such as @user-greets, keyed by event name. Listeners of DOM events stay on
 * the element. Each listener reads the attribute when it fires, so it follows
 * changes to the handler.
 */
export declare function modalListeners(attrs: Record<string, unknown>): Record<string, ModalEventListener>;
/**
 * The attributes that stay on the element: everything except the modal event listeners.
 */
export declare function elementAttrs(attrs: Record<string, unknown>): Record<string, unknown>;
/**
 * What the ref of a Modal or HeadlessModal exposes: the methods and current
 * state of the modal it renders, or of the last one opened for a local modal.
 */
export declare function exposeFor(current: () => InternalModalContext | null): ModalRef;
export interface ModalLifecycle {
    open?: () => void;
    focus?: () => void;
    blur?: () => void;
    close?: (event: ModalCloseEvent) => void;
    afterEnter?: () => void;
    afterLeave?: () => void;
}
/**
 * Call the callbacks as a modal moves through its states: afterEnter once it
 * finished its enter transition, blur when another modal opens on top of it,
 * focus when it is on top again, close when it starts closing, and afterLeave
 * once it has left the stack. A kept local modal goes through them each time
 * it opens, which calls open.
 */
export declare function watchModal(modal: Modal, callbacks: ModalLifecycle): () => void;
