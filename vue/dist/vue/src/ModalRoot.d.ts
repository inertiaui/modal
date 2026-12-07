import { App, Component, PropType, VNode } from 'vue';
/**
 * The default page beneath a modal opened by a direct visit, while the page
 * beneath it loads: an empty screen, which the backdrop covers.
 */
export declare const ModalSkeleton: import('vue').Raw<import('vue').DefineComponent<{}, {}, {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, {}, string, import('vue').PublicProps, Readonly<{}> & Readonly<{}>, {}, {}, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>>;
/**
 * Wraps the Inertia App: connects the modal stack to the router, renders the
 * skeleton for a modal page that is the main page, and renders the modals.
 */
export declare const ModalRoot: import('vue').DefineComponent<import('vue').ExtractPropTypes<{
    /** The component to render beneath a modal on a direct visit. Defaults to the skeleton config. */
    skeleton: {
        type: PropType<Component>;
        default: undefined;
    };
    /** The component an instant modal renders while it loads, with a Modal at its root. Defaults to the loading config. */
    loading: {
        type: PropType<Component>;
        default: undefined;
    };
}>, () => (VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}> | VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}>[])[], {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, {}, string, import('vue').PublicProps, Readonly<import('vue').ExtractPropTypes<{
    /** The component to render beneath a modal on a direct visit. Defaults to the skeleton config. */
    skeleton: {
        type: PropType<Component>;
        default: undefined;
    };
    /** The component an instant modal renders while it loads, with a Modal at its root. Defaults to the loading config. */
    loading: {
        type: PropType<Component>;
        default: undefined;
    };
}>> & Readonly<{}>, {
    skeleton: Component;
    loading: Component;
}, {}, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>;
/**
 * Set up Inertia Modal from the withApp option of createInertiaApp(), as
 * withApp: withModal, or by calling it from your own withApp callback.
 */
export declare function withModal(app: App, _options?: {
    ssr?: boolean;
    page?: unknown;
}): void;
