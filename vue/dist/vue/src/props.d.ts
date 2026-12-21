import { PropType } from 'vue';
import { ModalBreakpoint, ModalPartClasses, ModalProps, ModalRole, ModalScroll, ReloadOnCloseOptions, StackStyle } from '../../common';
/**
 * The modal options that Modal, HeadlessModal, and ModalLink accept as props.
 * Each defaults to undefined, so an option that isn't passed falls back to
 * the next source instead of becoming false.
 */
export declare const modalOptionProps: {
    readonly slideover: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    readonly closeButton: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    readonly closeExplicitly: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    readonly closeOnClickOutside: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    readonly closeOnEscape: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    readonly initialFocus: {
        readonly type: PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    readonly finalFocus: {
        readonly type: PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    readonly blocking: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    readonly maxWidth: {
        readonly type: StringConstructor;
        readonly default: undefined;
    };
    readonly position: {
        readonly type: StringConstructor;
        readonly default: undefined;
    };
    readonly partClasses: {
        readonly type: PropType<ModalPartClasses | null>;
        readonly default: undefined;
    };
    readonly portal: {
        readonly type: PropType<string | HTMLElement | null>;
        readonly default: undefined;
    };
    readonly stack: {
        readonly type: PropType<StackStyle>;
        readonly default: undefined;
    };
    readonly role: {
        readonly type: PropType<ModalRole>;
        readonly default: undefined;
    };
    readonly scroll: {
        readonly type: PropType<ModalScroll>;
        readonly default: undefined;
    };
    readonly fullscreen: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    readonly fullscreenBelow: {
        readonly type: PropType<ModalBreakpoint | false>;
        readonly default: undefined;
    };
    readonly swipeToClose: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    readonly sheetBelow: {
        readonly type: PropType<ModalBreakpoint | false>;
        readonly default: undefined;
    };
    readonly reloadOnClose: {
        readonly type: PropType<boolean | "all" | ReloadOnCloseOptions>;
        readonly default: undefined;
    };
};
/**
 * The modal options among the given props that were passed.
 */
export declare function modalOptions(props: Record<string, unknown>): ModalProps;
