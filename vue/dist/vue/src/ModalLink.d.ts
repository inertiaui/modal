import { RequestPayload } from '@inertiajs/core';
import { PropType } from 'vue';
import { BeforeCloseCallback, ConfirmOptions, HttpMethod, ModalRole, PrefetchOption, PrefetchOptions, ProgressOption, QueryStringArrayFormat } from '../../common';
/**
 * A link that opens its URL in a modal, or a local modal when it starts with #.
 */
declare const _default: import('vue').DefineComponent<import('vue').ExtractPropTypes<{
    role: {
        type: PropType<ModalRole | (string & {})>;
        default: undefined;
    };
    slideover: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    closeButton: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    closeExplicitly: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    closeOnClickOutside: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    closeOnEscape: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    initialFocus: {
        readonly type: PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    finalFocus: {
        readonly type: PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    blocking: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    maxWidth: {
        readonly type: StringConstructor;
        readonly default: undefined;
    };
    position: {
        readonly type: StringConstructor;
        readonly default: undefined;
    };
    partClasses: {
        readonly type: PropType<import('./inertiauiModal').ModalPartClasses | null>;
        readonly default: undefined;
    };
    portal: {
        readonly type: PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    stack: {
        readonly type: PropType<import('./inertiauiModal').StackStyle>;
        readonly default: undefined;
    };
    scroll: {
        readonly type: PropType<import('./inertiauiModal').ModalScroll>;
        readonly default: undefined;
    };
    fullscreen: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    fullscreenBelow: {
        readonly type: PropType<import('./inertiauiModal').ModalBreakpoint | false>;
        readonly default: undefined;
    };
    swipeToClose: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    sheetBelow: {
        readonly type: PropType<import('./inertiauiModal').ModalBreakpoint | false>;
        readonly default: undefined;
    };
    reloadOnClose: {
        readonly type: PropType<boolean | "all" | import('./inertiauiModal').ReloadOnCloseOptions>;
        readonly default: undefined;
    };
    href: {
        type: StringConstructor;
        required: true;
    };
    method: {
        type: PropType<HttpMethod>;
        default: string;
    };
    data: {
        type: PropType<RequestPayload>;
        default: () => {};
    };
    as: {
        type: PropType<string | object>;
        default: string;
    };
    headers: {
        type: PropType<Record<string, string>>;
        default: () => {};
    };
    queryStringArrayFormat: {
        type: PropType<QueryStringArrayFormat>;
        default: string;
    };
    /** Show the modal's URL in the address bar and give it a history entry. Defaults to the navigate config. */
    navigate: {
        type: BooleanConstructor;
        default: undefined;
    };
    /** Replace the modal on top of the stack instead of stacking on it. */
    replace: {
        type: BooleanConstructor;
        default: undefined;
    };
    /** Open the modal at once, with a loading panel, and show the page once the server responds. */
    instant: {
        type: BooleanConstructor;
        default: boolean;
    };
    progress: {
        type: PropType<ProgressOption>;
        default: undefined;
    };
    beforeClose: {
        type: PropType<BeforeCloseCallback>;
        default: undefined;
    };
    /** Ask with confirm() first, as a title or the options, and leave the modal closed when the user cancels. */
    confirm: {
        type: PropType<string | ConfirmOptions>;
        default: undefined;
    };
    prefetch: {
        type: PropType<PrefetchOption>;
        default: boolean;
    };
    cacheFor: {
        type: PropType<PrefetchOptions["cacheFor"]>;
        default: number;
    };
    cacheTags: {
        type: PropType<string | string[]>;
        default: undefined;
    };
}>, () => import('vue').VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, ("error" | "blur" | "close" | "focus" | "close-prevented" | "start" | "success" | "prefetched" | "prefetching" | "after-enter" | "after-leave")[], "error" | "blur" | "close" | "focus" | "close-prevented" | "start" | "success" | "prefetched" | "prefetching" | "after-enter" | "after-leave", import('vue').PublicProps, Readonly<import('vue').ExtractPropTypes<{
    role: {
        type: PropType<ModalRole | (string & {})>;
        default: undefined;
    };
    slideover: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    closeButton: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    closeExplicitly: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    closeOnClickOutside: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    closeOnEscape: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    initialFocus: {
        readonly type: PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    finalFocus: {
        readonly type: PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    blocking: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    maxWidth: {
        readonly type: StringConstructor;
        readonly default: undefined;
    };
    position: {
        readonly type: StringConstructor;
        readonly default: undefined;
    };
    partClasses: {
        readonly type: PropType<import('./inertiauiModal').ModalPartClasses | null>;
        readonly default: undefined;
    };
    portal: {
        readonly type: PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    stack: {
        readonly type: PropType<import('./inertiauiModal').StackStyle>;
        readonly default: undefined;
    };
    scroll: {
        readonly type: PropType<import('./inertiauiModal').ModalScroll>;
        readonly default: undefined;
    };
    fullscreen: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    fullscreenBelow: {
        readonly type: PropType<import('./inertiauiModal').ModalBreakpoint | false>;
        readonly default: undefined;
    };
    swipeToClose: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    sheetBelow: {
        readonly type: PropType<import('./inertiauiModal').ModalBreakpoint | false>;
        readonly default: undefined;
    };
    reloadOnClose: {
        readonly type: PropType<boolean | "all" | import('./inertiauiModal').ReloadOnCloseOptions>;
        readonly default: undefined;
    };
    href: {
        type: StringConstructor;
        required: true;
    };
    method: {
        type: PropType<HttpMethod>;
        default: string;
    };
    data: {
        type: PropType<RequestPayload>;
        default: () => {};
    };
    as: {
        type: PropType<string | object>;
        default: string;
    };
    headers: {
        type: PropType<Record<string, string>>;
        default: () => {};
    };
    queryStringArrayFormat: {
        type: PropType<QueryStringArrayFormat>;
        default: string;
    };
    /** Show the modal's URL in the address bar and give it a history entry. Defaults to the navigate config. */
    navigate: {
        type: BooleanConstructor;
        default: undefined;
    };
    /** Replace the modal on top of the stack instead of stacking on it. */
    replace: {
        type: BooleanConstructor;
        default: undefined;
    };
    /** Open the modal at once, with a loading panel, and show the page once the server responds. */
    instant: {
        type: BooleanConstructor;
        default: boolean;
    };
    progress: {
        type: PropType<ProgressOption>;
        default: undefined;
    };
    beforeClose: {
        type: PropType<BeforeCloseCallback>;
        default: undefined;
    };
    /** Ask with confirm() first, as a title or the options, and leave the modal closed when the user cancels. */
    confirm: {
        type: PropType<string | ConfirmOptions>;
        default: undefined;
    };
    prefetch: {
        type: PropType<PrefetchOption>;
        default: boolean;
    };
    cacheFor: {
        type: PropType<PrefetchOptions["cacheFor"]>;
        default: number;
    };
    cacheTags: {
        type: PropType<string | string[]>;
        default: undefined;
    };
}>> & Readonly<{
    onSuccess?: ((...args: any[]) => any) | undefined;
    onStart?: ((...args: any[]) => any) | undefined;
    onError?: ((...args: any[]) => any) | undefined;
    onPrefetched?: ((...args: any[]) => any) | undefined;
    onPrefetching?: ((...args: any[]) => any) | undefined;
    onClose?: ((...args: any[]) => any) | undefined;
    onBlur?: ((...args: any[]) => any) | undefined;
    onFocus?: ((...args: any[]) => any) | undefined;
    "onClose-prevented"?: ((...args: any[]) => any) | undefined;
    "onAfter-enter"?: ((...args: any[]) => any) | undefined;
    "onAfter-leave"?: ((...args: any[]) => any) | undefined;
}>, {
    progress: ProgressOption;
    data: RequestPayload;
    scroll: import('./inertiauiModal').ModalScroll;
    method: import('@inertiajs/core').Method;
    replace: boolean;
    headers: Record<string, string>;
    queryStringArrayFormat: QueryStringArrayFormat;
    prefetch: PrefetchOption;
    closeButton: boolean;
    confirm: string | ConfirmOptions;
    closeExplicitly: boolean;
    closeOnEscape: boolean;
    closeOnClickOutside: boolean;
    beforeClose: BeforeCloseCallback;
    slideover: boolean;
    navigate: boolean;
    portal: string | HTMLElement | null;
    stack: import('./inertiauiModal').StackStyle;
    role: (string & {}) | ModalRole;
    reloadOnClose: boolean | "all" | import('./inertiauiModal').ReloadOnCloseOptions;
    maxWidth: string;
    partClasses: Partial<Record<import('./inertiauiModal').ModalPart, string | null>> | null;
    position: string;
    fullscreen: boolean;
    fullscreenBelow: false | import('./inertiauiModal').ModalBreakpoint;
    swipeToClose: boolean;
    sheetBelow: false | import('./inertiauiModal').ModalBreakpoint;
    initialFocus: string | HTMLElement | null;
    finalFocus: string | HTMLElement | null;
    blocking: boolean;
    as: string | object;
    instant: boolean;
    cacheFor: string | number | [string | number, string | number] | undefined;
    cacheTags: string | string[];
}, {}, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>;
export default _default;
