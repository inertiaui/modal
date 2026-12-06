import { PropType } from 'vue';
import { ReloadOptions } from '../../common';
type ElementOption = string | (() => HTMLElement | null) | HTMLElement | null;
/**
 * Inertia's InfiniteScroll, loading the pages of a scroll prop of the modal it
 * renders in. Outside a modal, it is Inertia's own.
 */
declare const _default: import('vue').DefineComponent<import('vue').ExtractPropTypes<{
    /** The name of the scroll prop, such as one from Inertia::scroll(). */
    readonly data: {
        readonly type: StringConstructor;
        readonly required: true;
    };
    /** How many pixels before the start or end of the list the next page loads. */
    readonly buffer: {
        readonly type: NumberConstructor;
        readonly default: 0;
    };
    readonly as: {
        readonly type: StringConstructor;
        readonly default: "div";
    };
    /** Load pages with a button only. */
    readonly manual: {
        readonly type: BooleanConstructor;
        readonly default: false;
    };
    /** Switch to loading with a button after this many pages. */
    readonly manualAfter: {
        readonly type: NumberConstructor;
        readonly default: 0;
    };
    /** Keep the URL as it is. Inside a modal, the URL never changes. */
    readonly preserveUrl: {
        readonly type: BooleanConstructor;
        readonly default: false;
    };
    /** The list grows upward, such as a chat. */
    readonly reverse: {
        readonly type: BooleanConstructor;
        readonly default: false;
    };
    /** Scroll to the bottom when the list mounts. Defaults to reverse. */
    readonly autoScroll: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    readonly onlyNext: {
        readonly type: BooleanConstructor;
        readonly default: false;
    };
    readonly onlyPrevious: {
        readonly type: BooleanConstructor;
        readonly default: false;
    };
    readonly params: {
        readonly type: PropType<ReloadOptions>;
        readonly default: () => {};
    };
    readonly itemsElement: {
        readonly type: PropType<ElementOption>;
        readonly default: null;
    };
    readonly startElement: {
        readonly type: PropType<ElementOption>;
        readonly default: null;
    };
    readonly endElement: {
        readonly type: PropType<ElementOption>;
        readonly default: null;
    };
}>, () => import('vue').VNode<import('vue').RendererNode, import('vue').RendererElement, {
    [key: string]: any;
}>, {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, {}, string, import('vue').PublicProps, Readonly<import('vue').ExtractPropTypes<{
    /** The name of the scroll prop, such as one from Inertia::scroll(). */
    readonly data: {
        readonly type: StringConstructor;
        readonly required: true;
    };
    /** How many pixels before the start or end of the list the next page loads. */
    readonly buffer: {
        readonly type: NumberConstructor;
        readonly default: 0;
    };
    readonly as: {
        readonly type: StringConstructor;
        readonly default: "div";
    };
    /** Load pages with a button only. */
    readonly manual: {
        readonly type: BooleanConstructor;
        readonly default: false;
    };
    /** Switch to loading with a button after this many pages. */
    readonly manualAfter: {
        readonly type: NumberConstructor;
        readonly default: 0;
    };
    /** Keep the URL as it is. Inside a modal, the URL never changes. */
    readonly preserveUrl: {
        readonly type: BooleanConstructor;
        readonly default: false;
    };
    /** The list grows upward, such as a chat. */
    readonly reverse: {
        readonly type: BooleanConstructor;
        readonly default: false;
    };
    /** Scroll to the bottom when the list mounts. Defaults to reverse. */
    readonly autoScroll: {
        readonly type: BooleanConstructor;
        readonly default: undefined;
    };
    readonly onlyNext: {
        readonly type: BooleanConstructor;
        readonly default: false;
    };
    readonly onlyPrevious: {
        readonly type: BooleanConstructor;
        readonly default: false;
    };
    readonly params: {
        readonly type: PropType<ReloadOptions>;
        readonly default: () => {};
    };
    readonly itemsElement: {
        readonly type: PropType<ElementOption>;
        readonly default: null;
    };
    readonly startElement: {
        readonly type: PropType<ElementOption>;
        readonly default: null;
    };
    readonly endElement: {
        readonly type: PropType<ElementOption>;
        readonly default: null;
    };
}>> & Readonly<{}>, {
    readonly reverse: boolean;
    readonly preserveUrl: boolean;
    readonly buffer: number;
    readonly as: string;
    readonly manual: boolean;
    readonly manualAfter: number;
    readonly autoScroll: boolean;
    readonly onlyNext: boolean;
    readonly onlyPrevious: boolean;
    readonly params: ReloadOptions;
    readonly itemsElement: ElementOption;
    readonly startElement: ElementOption;
    readonly endElement: ElementOption;
}, {}, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>;
export default _default;
