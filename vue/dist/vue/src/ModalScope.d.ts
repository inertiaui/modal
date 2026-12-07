import { PropType } from 'vue';
import { Modal } from '../../common';
/**
 * Provides a modal to the components it renders, so useModal(), Modal, and
 * HeadlessModal find it.
 */
declare const _default: import('vue').DefineComponent<import('vue').ExtractPropTypes<{
    modal: {
        type: PropType<Modal>;
        required: true;
    };
}>, () => import('vue').VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}>[] | undefined, {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, {}, string, import('vue').PublicProps, Readonly<import('vue').ExtractPropTypes<{
    modal: {
        type: PropType<Modal>;
        required: true;
    };
}>> & Readonly<{}>, {}, {}, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>;
export default _default;
