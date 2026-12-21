import { SlotsType, VNodeChild } from 'vue';
import { HeadlessModalSlotProps } from './context';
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
    /** Keeps the content of a local modal mounted, and hidden, while it's closed. */
    keepMounted: {
        type: BooleanConstructor;
        default: boolean;
    };
}>, () => VNodeChild, {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, ("blur" | "close" | "focus" | "close-prevented" | "success" | "after-enter" | "after-leave")[], "blur" | "close" | "focus" | "close-prevented" | "success" | "after-enter" | "after-leave", import('vue').PublicProps, Readonly<import('vue').ExtractPropTypes<{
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
    /** Keeps the content of a local modal mounted, and hidden, while it's closed. */
    keepMounted: {
        type: BooleanConstructor;
        default: boolean;
    };
}>> & Readonly<{
    onSuccess?: ((...args: any[]) => any) | undefined;
    onClose?: ((...args: any[]) => any) | undefined;
    onBlur?: ((...args: any[]) => any) | undefined;
    onFocus?: ((...args: any[]) => any) | undefined;
    "onClose-prevented"?: ((...args: any[]) => any) | undefined;
    "onAfter-enter"?: ((...args: any[]) => any) | undefined;
    "onAfter-leave"?: ((...args: any[]) => any) | undefined;
}>, {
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
    default?: (props: HeadlessModalSlotProps) => VNodeChild;
}>, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>;
export default _default;
