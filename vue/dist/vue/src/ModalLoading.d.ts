import { Component, VNodeChild } from 'vue';
/**
 * The default content of the loading panel: a few lines that pulse while the page loads.
 */
export declare const LoadingSkeleton: import('vue').Raw<import('vue').DefineComponent<{}, {}, {}, {}, {}, import('vue').ComponentOptionsMixin, import('vue').ComponentOptionsMixin, {}, string, import('vue').PublicProps, Readonly<{}> & Readonly<{}>, {}, {}, {}, {}, string, import('vue').ComponentProvideOptions, true, {}, any>>;
/**
 * A loading component with the given content inside the styled modal.
 */
export declare function loadingWith(content: () => VNodeChild): Component;
/**
 * What an instant modal renders while it waits for its page: the styled
 * modal, with the config of the link or visit, around the skeleton.
 */
declare const _default: Component;
export default _default;
