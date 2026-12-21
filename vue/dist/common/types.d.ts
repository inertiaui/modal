import { Method, RequestPayload } from '@inertiajs/core';
import { Modal } from './stack';
export type HttpMethod = Method;
export type QueryStringArrayFormat = 'brackets' | 'indices';
/**
 * Why a modal is closing. Escape, outside, close-button, and swipe come from the
 * dialog, back from a history navigation, navigation from a visit to another
 * page, server from a closeModal() redirect, replace from a modal that replaces
 * it, programmatic from a close() call, and error from the failed request of an
 * instant modal or a reload with closeOnError.
 */
export type CloseReason = 'escape' | 'outside' | 'close-button' | 'swipe' | 'back' | 'navigation' | 'server' | 'replace' | 'programmatic' | 'error';
export interface BeforeCloseEvent {
    reason: CloseReason;
    /** False when the modal closes regardless, such as after a closeModal() redirect. */
    cancelable: boolean;
    cancel: () => void;
}
/**
 * Return false or call cancel() to keep the modal open. A promise delays the close until it settles.
 */
export type BeforeCloseCallback = (event: BeforeCloseEvent) => void | boolean | Promise<void | boolean>;
/**
 * What the close-prevented event of a modal receives when Escape, a click
 * outside, or a swipe didn't close it: how the user tried to close it, and the
 * option or the beforeClose callback that kept it open.
 */
export interface ClosePreventedEvent {
    reason: 'escape' | 'outside' | 'swipe';
    preventedBy: 'closeExplicitly' | 'closeOnEscape' | 'closeOnClickOutside' | 'beforeClose';
}
/**
 * How a modal closed, as its closed promise, the close event, and onClose receive it.
 */
export interface ModalCloseEvent<T = unknown> {
    reason: CloseReason;
    /** The value the modal closed with, from close(reason, { result }), resolve(), or closeModal(result: ...). */
    result: T | undefined;
}
/**
 * Ask the user whether to discard the unsaved changes of a guarded modal.
 * Resolve to true to let the modal close or the visit leave.
 */
export type ConfirmCallback = (message: string, context: {
    modal: Modal;
    reason: CloseReason;
}) => boolean | Promise<boolean>;
/**
 * The look of the action button of confirm() and alert(): the primary button, or a red one for an action that destroys something.
 */
export type DialogVariant = 'default' | 'destructive';
export interface ConfirmOptions {
    /** The question, which names the dialog. */
    title: string;
    /** More about what happens, beneath the title. */
    description?: string;
    /** The text of the button that confirms. Defaults to the confirmText config. */
    confirmText?: string;
    /** The text of the button that cancels. Defaults to the cancelText config. */
    cancelText?: string;
    variant?: DialogVariant;
}
export interface AlertOptions {
    /** The message, which names the dialog. */
    title: string;
    /** More about the message, beneath the title. */
    description?: string;
    /** The text of the button that dismisses the alert. Defaults to the okText config. */
    okText?: string;
    variant?: DialogVariant;
}
/**
 * The props of the alert dialog that confirm() and alert() open. Without
 * cancelText, the dialog has the action button alone, as an alert.
 */
export interface AlertDialogProps {
    title: string;
    description?: string;
    actionText: string;
    cancelText?: string;
    variant: DialogVariant;
}
export type ModalState = 'open' | 'closing' | 'closed';
/**
 * The metadata the server adds to a modal page under the _inertiaui_modal prop.
 */
export interface ModalPageMeta {
    baseUrl: string | null;
    replace: boolean;
}
/**
 * An Inertia page, as the server sends it.
 */
export interface PageResponse {
    component: string;
    props: Record<string, unknown>;
    url: string;
    version: string | null;
    flash?: Record<string, unknown>;
    deferredProps?: Record<string, string[]>;
    mergeProps?: string[];
    prependProps?: string[];
    deepMergeProps?: string[];
    matchPropsOn?: string[];
    onceProps?: Record<string, {
        prop: string;
        expiresAt?: number | null;
    }>;
    /** The keys of the props shared with every page, such as the user and flash messages. */
    sharedProps?: string[];
    scrollProps?: Record<string, {
        pageName: string;
        previousPage: number | string | null;
        nextPage: number | string | null;
        currentPage: number | string | null;
        reset: boolean;
    }>;
    rememberedState?: Record<string, unknown>;
    [key: string]: unknown;
}
/**
 * Options of a single modal: the type, the dialog behavior, and the look of the
 * styled Modal and Slideover components.
 */
export interface ModalProps {
    slideover?: boolean;
    closeButton?: boolean;
    closeExplicitly?: boolean;
    closeOnClickOutside?: boolean;
    closeOnEscape?: boolean;
    /** The element to focus once the modal opens, or a selector of an element in its panel. */
    initialFocus?: string | HTMLElement | null;
    /** The element to focus once the modal closes, or a selector of an element on the page. */
    finalFocus?: string | HTMLElement | null;
    /** False lets the page beneath stay interactive, with a dialog opened by show() instead of showModal(). */
    blocking?: boolean;
    maxWidth?: string;
    position?: string;
    /** Where the dialog renders, as a selector or an element. Defaults to the portal config, 'body'. */
    portal?: string | HTMLElement | null;
    /** Classes for the parts of the styled modal. They win over the config, and null brings back the default of a part. */
    partClasses?: ModalPartClasses | null;
    /** How the modal looks while another modal is open above it. */
    stack?: StackStyle | null;
    /** The role of the dialog, 'alertdialog' for an urgent message that needs a response, such as a confirmation. */
    role?: ModalRole | null;
    /** What scrolls once the modal is taller than the screen: the screen around it, or only its body, between the header and footer. */
    scroll?: ModalScroll | null;
    /** Fill the screen, without the margin, radius, and border around the panel. */
    fullscreen?: boolean;
    /** Fill the screen below this breakpoint. False never does, also when the config sets a breakpoint. */
    fullscreenBelow?: ModalBreakpoint | false | null;
    /** Close a slideover or a bottom sheet when the user swipes it toward its edge, with touch or a pen. */
    swipeToClose?: boolean;
    /** Show the modal as a bottom sheet below this breakpoint, unless it fills the screen there. False never does. */
    sheetBelow?: ModalBreakpoint | false | null;
    /** Reload beneath the modal once it closes, or every open modal and the page with 'all'. */
    reloadOnClose?: boolean | 'all' | ReloadOnCloseOptions | null;
}
/**
 * The props that reloadOnClose reloads, and whether it reloads the whole stack.
 */
export interface ReloadOnCloseOptions extends ReloadAllOptions {
    all?: boolean;
}
/**
 * The parts of the styled Modal and Slideover components that take classes of their own.
 */
export type ModalPart = 'panel' | 'header' | 'title' | 'description' | 'body' | 'footer' | 'closeButton' | 'sheetHandle';
/**
 * Classes for the parts of a modal, which replace the default utilities they conflict with. Null keeps the default.
 */
export type ModalPartClasses = Partial<Record<ModalPart, string | null>>;
/**
 * The breakpoints of Tailwind's default theme.
 */
export type ModalBreakpoint = 'sm' | 'md' | 'lg' | 'xl' | '2xl';
/**
 * The stack styles of the theme. Any other name only sets data-stack on the panel, for your own CSS.
 */
export type StackStyle = 'cascade' | 'dim' | 'hide' | 'blur' | (string & {});
export type ModalRole = 'dialog' | 'alertdialog';
/**
 * Outside, the screen scrolls the whole modal. Inside, the modal stays within
 * the screen and only its body scrolls, so the header and footer stay in view.
 */
export type ModalScroll = 'outside' | 'inside';
export interface ReloadOptions {
    only?: string[];
    except?: string[];
    reset?: string[];
    method?: HttpMethod;
    data?: RequestPayload;
    headers?: Record<string, string>;
    /** Keep the modal's URL, instead of taking the URL of the response, such as one with the data in its query string. */
    preserveUrl?: boolean;
    /** Keep the current validation errors when a partial reload returns none, as deferred props, polls, WhenVisible, and InfiniteScroll do. */
    preserveErrors?: boolean;
    /** Close only this modal, regardless of its guards, on these HTTP error statuses. Other errors keep their usual handling. */
    closeOnError?: number[];
    onStart?: () => void;
    onSuccess?: (props: Record<string, unknown>) => void;
    onError?: (error: unknown) => void;
    onFinish?: () => void;
}
/**
 * Reload the page beneath and every open URL-backed modal. Error statuses close modals only, never the page.
 */
export type ReloadAllOptions = Pick<ReloadOptions, 'only' | 'except' | 'closeOnError'>;
export interface PollOptions {
    autoStart?: boolean;
    /** Whether the poll goes on while the browser tab is in the background, or waits until it shows again. Defaults to 'continue'. */
    background?: 'continue' | 'pause';
}
export type ProgressOption = false | {
    delay?: number;
};
export type ModalEventListener = (...args: any[]) => void;
export interface VisitOptions {
    method?: HttpMethod;
    data?: RequestPayload;
    headers?: Record<string, string>;
    queryStringArrayFormat?: QueryStringArrayFormat;
    config?: ModalProps;
    /** Show the modal's URL in the address bar and give it a history entry. */
    navigate?: boolean;
    /** Replace the modal on top of the stack instead of stacking on it. */
    replace?: boolean;
    /** Open the modal at once, with a loading panel, and show the page once the server responds. */
    instant?: boolean;
    progress?: ProgressOption;
    /** Props for a local modal or a component modal. */
    props?: Record<string, unknown>;
    listeners?: Record<string, ModalEventListener>;
    beforeClose?: BeforeCloseCallback;
    onStart?: () => void;
    onSuccess?: () => void;
    onError?: (error: unknown) => void;
    onClose?: (event: ModalCloseEvent) => void;
    /** Once the modal finished its enter transition. */
    onAfterEnter?: () => void;
    onAfterLeave?: () => void;
    onClosePrevented?: (event: ClosePreventedEvent) => void;
}
export type PrefetchOption = boolean | 'hover' | 'click' | 'mount' | Array<'hover' | 'click' | 'mount'>;
export interface PrefetchOptions {
    method?: HttpMethod;
    data?: RequestPayload;
    headers?: Record<string, string>;
    queryStringArrayFormat?: QueryStringArrayFormat;
    /** How long to keep the response: milliseconds, a duration such as '30s' or '1m', or a [stale, expire] pair. Defaults to 30 seconds. */
    cacheFor?: number | string | [number | string, number | string];
    /** Tags to flush the cached response with, through flushPrefetchedModals() or a visit's invalidateCacheTags. */
    cacheTags?: string | string[];
    onPrefetching?: () => void;
    onPrefetched?: () => void;
}
