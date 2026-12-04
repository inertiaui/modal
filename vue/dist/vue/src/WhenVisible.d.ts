import { PropType } from 'vue';
import { ReloadOptions } from '../../common';
/**
 * Loads the given props once the element scrolls into view. Inside a modal
 * it reloads the modal, and outside one it renders Inertia's WhenVisible component.
 */
declare const _default: import('vue').DefineComponent<import('vue').ExtractPropTypes<{
    data: {
        type: PropType<string | string[]>;
        default: undefined;
    };
    params: {
        type: PropType<ReloadOptions>;
        default: undefined;
    };
    buffer: {
        type: NumberConstructor;
        default: number;
    };
    as: {
        type: StringConstructor;
        default: string;
    };
    always: {
        type: BooleanConstructor;
        default: boolean;
    };
}>, (() => import('vue').VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}>) | (() => (import('vue').VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}> | import('vue').VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}>[] | null | undefined)[]), {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, {}, string, import('vue').PublicProps, Readonly<import('vue').ExtractPropTypes<{
    data: {
        type: PropType<string | string[]>;
        default: undefined;
    };
    params: {
        type: PropType<ReloadOptions>;
        default: undefined;
    };
    buffer: {
        type: NumberConstructor;
        default: number;
    };
    as: {
        type: StringConstructor;
        default: string;
    };
    always: {
        type: BooleanConstructor;
        default: boolean;
    };
}>> & Readonly<{}>, {
    data: string | string[];
    buffer: number;
    as: string;
    params: ReloadOptions;
    always: boolean;
}, {}, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>;
export default _default;
