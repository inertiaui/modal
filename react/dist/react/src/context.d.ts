import { flushPrefetchedModals, prefetch, visitModal, Modal } from '../../common';
import { ResolvedModalConfig } from './types';
/**
 * The modal a component renders in, a page modal or a local modal, as the stack holds it.
 */
export declare const ModalContext: import('react').Context<Modal | null>;
/**
 * The resolved config of the modal a component renders in, so its parts know the type.
 */
export declare const ModalConfigContext: import('react').Context<ResolvedModalConfig | null>;
/**
 * The modal behind a new object whenever one of the fields components render
 * changes. It reads, writes, and calls through to the modal itself.
 */
export declare function viewOf(modal: Modal): Modal;
/**
 * The modal in the stack behind a view, to compare, store, or subscribe to.
 */
export declare function toModal(modal: Modal): Modal;
/**
 * The modals in the stack, in a new array whenever the stack or one of its modals changes.
 */
export declare function useStackModals(): readonly Modal[];
/**
 * The view of a modal, which re-renders the component when the modal changes.
 */
export declare function useModalView(modal: Modal | null): Modal | null;
/**
 * The modal the calling component renders in, or null outside a modal. It is
 * a new object whenever the modal changes, such as after a reload.
 */
export declare function useModal(): Modal | null;
export interface ModalStack {
    /** The modals from bottom to top, including those playing their leave transition. */
    stack: Modal[];
    visitModal: typeof visitModal;
    prefetch: typeof prefetch;
    flushPrefetchedModals: typeof flushPrefetchedModals;
    /** Close every modal, top first. Forced, it skips beforeClose callbacks and leave transitions. */
    closeAll: (force?: boolean) => Promise<boolean>;
}
/**
 * The modal stack, from any component. It needs no provider.
 */
export declare function useModalStack(): ModalStack;
