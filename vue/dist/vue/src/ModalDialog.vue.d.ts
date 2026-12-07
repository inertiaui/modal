import { InternalModalContext } from './context';
declare const _default: __VLS_WithSlots<import('vue').DefineComponent<{
    context: InternalModalContext;
    title?: string;
    description?: string;
}, {}, {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, {}, string, import('vue').PublicProps, Readonly<{
    context: InternalModalContext;
    title?: string;
    description?: string;
}> & Readonly<{}>, {}, {}, {}, {}, string, import('vue').ComponentProvideOptions, false, {}, any>, {
    header?: (props: {}) => any;
} & {
    default?: (props: {}) => any;
} & {
    footer?: (props: {}) => any;
} & {
    default?: (props: {}) => any;
}>;
export default _default;
type __VLS_WithSlots<T, S> = T & {
    new (): {
        $slots: S;
    };
};
