import { App } from 'vue';
/**
 * Wraps the Inertia App: connects the modal stack to the router, renders the
 * skeleton for a modal page that is the main page, and renders the modals.
 * Without the styled components, confirm() and alert() ask with the browser's
 * own dialog until the alertDialog config sets one, an instant modal opens
 * once its page arrives until the loading config sets a loading panel, and
 * the loading slot is the loading panel itself.
 */
export declare const ModalRoot: import('vue').DefineComponent<import('vue').ExtractPropTypes<{
    skeleton: {
        type: import('vue').PropType<import('vue').Component>;
        default: undefined;
    };
    loading: {
        type: import('vue').PropType<import('vue').Component>;
        default: undefined;
    };
}>, () => (import('vue').VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}> | import('vue').VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}>[])[], {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, {}, string, import('vue').PublicProps, Readonly<import('vue').ExtractPropTypes<{
    skeleton: {
        type: import('vue').PropType<import('vue').Component>;
        default: undefined;
    };
    loading: {
        type: import('vue').PropType<import('vue').Component>;
        default: undefined;
    };
}>> & Readonly<{}>, {
    skeleton: import('vue').Component;
    loading: import('vue').Component;
}, {}, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>;
/**
 * Set up Inertia Modal from the withApp option of createInertiaApp(), as
 * withApp: withModal, or by calling it from your own withApp callback.
 */
export declare function withModal(app: App, _options?: {
    ssr?: boolean;
    page?: unknown;
}): void;
export { alert, confirm, flushPrefetchedModals, getConfig, prefetch, putConfig, resetConfig, visitModal } from '../../common';
export { useModal, useModalStack } from './context';
export { default as Deferred } from './Deferred';
export { default as HeadlessModal } from './HeadlessModal';
export { default as InfiniteScroll } from './InfiniteScroll';
export { default as ModalLink } from './ModalLink';
export { default as WhenVisible } from './WhenVisible';
export type * from '../../common/types';
export type { CloseOptions, Modal as ModalInstance, ModalConfig, ModalTypeConfig } from '../../common';
export type { HeadlessModalSlotProps, ModalContext, ModalRef, ModalStack, ResolvedModalConfig } from './context';
