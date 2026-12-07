import { PropType } from 'vue';
import { DialogVariant } from '../../common';
/**
 * The dialog of confirm() and alert(), in the look of the shadcn/ui
 * AlertDialog: a title, a description, and a cancel and an action button.
 * The action resolves the modal with true. Cancel, Escape, and a click
 * outside close it without a result.
 */
declare const _default: import('vue').Raw<import('vue').DefineComponent<import('vue').ExtractPropTypes<{
    title: {
        type: StringConstructor;
        required: true;
    };
    description: {
        type: StringConstructor;
        default: undefined;
    };
    actionText: {
        type: StringConstructor;
        required: true;
    };
    /** Without it, the dialog is an alert, with the action button alone. */
    cancelText: {
        type: StringConstructor;
        default: undefined;
    };
    variant: {
        type: PropType<DialogVariant>;
        default: string;
    };
}>, () => import('vue').VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, {}, string, import('vue').PublicProps, Readonly<import('vue').ExtractPropTypes<{
    title: {
        type: StringConstructor;
        required: true;
    };
    description: {
        type: StringConstructor;
        default: undefined;
    };
    actionText: {
        type: StringConstructor;
        required: true;
    };
    /** Without it, the dialog is an alert, with the action button alone. */
    cancelText: {
        type: StringConstructor;
        default: undefined;
    };
    variant: {
        type: PropType<DialogVariant>;
        default: string;
    };
}>> & Readonly<{}>, {
    description: string;
    cancelText: string;
    variant: DialogVariant;
}, {}, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>>;
export default _default;
