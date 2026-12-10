import { App } from 'vue';
/**
 * The default page beneath a modal opened by a direct visit, while the page
 * beneath it loads: an empty screen, which the backdrop covers.
 */
export declare const ModalSkeleton: import('vue').Raw<import('vue').DefineComponent<{}, {}, {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, {}, string, import('vue').PublicProps, Readonly<{}> & Readonly<{}>, {}, {}, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>>;
/**
 * Wraps the Inertia App: connects the modal stack to the router, renders the
 * skeleton for a modal page that is the main page, and renders the modals,
 * with the styled alert dialog and loading panel. The loading slot renders
 * inside the styled modal.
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
