import { PropType } from 'vue';
/**
 * Renders the fallback slot until the given props have loaded. Inside a modal
 * it waits for the modal's deferred props, and outside one it renders
 * Inertia's Deferred component.
 */
declare const _default: import('vue').DefineComponent<import('vue').ExtractPropTypes<{
    data: {
        type: PropType<string | string[]>;
        required: true;
    };
}>, () => import('vue').VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, {}, string, import('vue').PublicProps, Readonly<import('vue').ExtractPropTypes<{
    data: {
        type: PropType<string | string[]>;
        required: true;
    };
}>> & Readonly<{}>, {}, {}, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>;
export default _default;
