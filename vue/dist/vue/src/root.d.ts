import { App, Component, PropType, VNode, VNodeChild } from 'vue';
/**
 * What a ModalRoot renders when the app doesn't say otherwise.
 */
export interface ModalRootDefaults {
    /** The dialog of confirm() and alert(), or null for the browser's own dialog. */
    alertDialog: Component | null;
    /** The loading panel of instant modals, or null to open them once their page arrives. */
    loading: Component | null;
    /** The loading component of the loading slot of ModalRoot. */
    loadingSlot: (content: () => VNodeChild) => Component;
    /** The page beneath a modal opened by a direct visit, while the page beneath it loads. */
    skeleton: Component;
    /** The backdrop of the modals, or null when their UI renders its own. */
    backdrop: (() => VNode) | null;
}
/**
 * Define the component that wraps the Inertia App: connects the modal stack
 * to the router, renders the skeleton for a modal page that is the main page,
 * and renders the modals, with the given defaults.
 */
export declare function defineModalRoot(defaults: ModalRootDefaults): import('vue').DefineComponent<import('vue').ExtractPropTypes<{
    /** The component to render beneath a modal on a direct visit. Defaults to the skeleton config. */
    skeleton: {
        type: PropType<Component>;
        default: undefined;
    };
    /** The component an instant modal renders while it loads, with a Modal or HeadlessModal at its root. Defaults to the loading config. */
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
    /** The component an instant modal renders while it loads, with a Modal or HeadlessModal at its root. Defaults to the loading config. */
    loading: {
        type: PropType<Component>;
        default: undefined;
    };
}>> & Readonly<{}>, {
    skeleton: Component;
    loading: Component;
}, {}, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>;
/**
 * Render the root component of the app inside the ModalRoot, once.
 */
export declare function wrapApp(app: App, ModalRoot: Component): void;
