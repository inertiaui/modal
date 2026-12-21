import { SlotsType, VNodeChild } from 'vue';
import { HeadlessModalSlotProps } from './context';
type ModalSlot = (props: HeadlessModalSlotProps) => VNodeChild;
/**
 * The styled modal: a dialog in the look of the shadcn/ui Dialog, or of the
 * Sheet when it's a slideover. Its slots receive the props of HeadlessModal.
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
    closeOnEscape: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    initialFocus: {
        readonly type: import('vue').PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    finalFocus: {
        readonly type: import('vue').PropType<string | HTMLElement | null>;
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
        readonly type: import('vue').PropType<import('./inertiauiModal').ModalPartClasses | null>;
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
    role: {
        readonly type: import('vue').PropType<import('./inertiauiModal').ModalRole>;
        readonly default: undefined;
    };
    scroll: {
        readonly type: import('vue').PropType<import('./inertiauiModal').ModalScroll>;
        readonly default: undefined;
    };
    fullscreen: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    fullscreenBelow: {
        readonly type: import('vue').PropType<import('./inertiauiModal').ModalBreakpoint | false>;
        readonly default: undefined;
    };
    swipeToClose: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    sheetBelow: {
        readonly type: import('vue').PropType<import('./inertiauiModal').ModalBreakpoint | false>;
        readonly default: undefined;
    };
    reloadOnClose: {
        readonly type: import('vue').PropType<boolean | "all" | import('./inertiauiModal').ReloadOnCloseOptions>;
        readonly default: undefined;
    };
    /** Declares a local modal, opened with visitModal('#name') or a ModalLink to #name. */
    name: StringConstructor;
    /** The title in the header, which names the dialog. */
    title: StringConstructor;
    /** The description beneath the title, which describes the dialog. */
    description: StringConstructor;
    /** Keeps the content of a local modal mounted, and hidden, while it's closed. */
    keepMounted: {
        type: BooleanConstructor;
        default: boolean;
    };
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
    closeOnEscape: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    initialFocus: {
        readonly type: import('vue').PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    finalFocus: {
        readonly type: import('vue').PropType<string | HTMLElement | null>;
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
        readonly type: import('vue').PropType<import('./inertiauiModal').ModalPartClasses | null>;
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
    role: {
        readonly type: import('vue').PropType<import('./inertiauiModal').ModalRole>;
        readonly default: undefined;
    };
    scroll: {
        readonly type: import('vue').PropType<import('./inertiauiModal').ModalScroll>;
        readonly default: undefined;
    };
    fullscreen: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    fullscreenBelow: {
        readonly type: import('vue').PropType<import('./inertiauiModal').ModalBreakpoint | false>;
        readonly default: undefined;
    };
    swipeToClose: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    sheetBelow: {
        readonly type: import('vue').PropType<import('./inertiauiModal').ModalBreakpoint | false>;
        readonly default: undefined;
    };
    reloadOnClose: {
        readonly type: import('vue').PropType<boolean | "all" | import('./inertiauiModal').ReloadOnCloseOptions>;
        readonly default: undefined;
    };
    /** Declares a local modal, opened with visitModal('#name') or a ModalLink to #name. */
    name: StringConstructor;
    /** The title in the header, which names the dialog. */
    title: StringConstructor;
    /** The description beneath the title, which describes the dialog. */
    description: StringConstructor;
    /** Keeps the content of a local modal mounted, and hidden, while it's closed. */
    keepMounted: {
        type: BooleanConstructor;
        default: boolean;
    };
}>> & Readonly<{}>, {
    scroll: import('./inertiauiModal').ModalScroll;
    closeButton: boolean;
    keepMounted: boolean;
    closeExplicitly: boolean;
    closeOnEscape: boolean;
    closeOnClickOutside: boolean;
    slideover: boolean;
    portal: string | HTMLElement | null;
    stack: import('./inertiauiModal').StackStyle;
    role: import('./inertiauiModal').ModalRole;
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
}, SlotsType<{
    default?: ModalSlot;
    header?: ModalSlot;
    footer?: ModalSlot;
}>, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>;
export default _default;
