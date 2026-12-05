import { SlotsType, VNodeChild } from 'vue';
import { HeadlessModalSlotProps } from './context';
/**
 * The styled modal: a dialog in the look of the shadcn/ui Dialog, or of the
 * Sheet when it's a slideover. Its slot receives the props of HeadlessModal.
 */
declare const _default: import('vue').DefineComponent<import('vue').ExtractPropTypes<{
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
    paddingClasses: {
        readonly type: import('vue').PropType<string | false>;
        readonly default: undefined;
    };
    panelClasses: {
        readonly type: import('vue').PropType<string | false>;
        readonly default: undefined;
    };
    portal: {
        readonly type: import('vue').PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    stack: {
        readonly type: import('vue').PropType<import('./inertiauiModal').StackStyle>;
        readonly default: undefined;
    };
    /** Declares a local modal, opened with visitModal('#name') or a ModalLink to #name. */
    name: StringConstructor;
}>, () => import('vue').VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, {}, string, import('vue').PublicProps, Readonly<import('vue').ExtractPropTypes<{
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
    paddingClasses: {
        readonly type: import('vue').PropType<string | false>;
        readonly default: undefined;
    };
    panelClasses: {
        readonly type: import('vue').PropType<string | false>;
        readonly default: undefined;
    };
    portal: {
        readonly type: import('vue').PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    stack: {
        readonly type: import('vue').PropType<import('./inertiauiModal').StackStyle>;
        readonly default: undefined;
    };
    /** Declares a local modal, opened with visitModal('#name') or a ModalLink to #name. */
    name: StringConstructor;
}>> & Readonly<{}>, {
    slideover: boolean;
    portal: string | HTMLElement | null;
    stack: import('./inertiauiModal').StackStyle;
    closeButton: boolean;
    closeExplicitly: boolean;
    closeOnClickOutside: boolean;
    maxWidth: string;
    paddingClasses: string | false;
    panelClasses: string | false;
    position: string;
    blocking: boolean;
}, SlotsType<{
    default?: (props: HeadlessModalSlotProps) => VNodeChild;
}>, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>;
export default _default;
