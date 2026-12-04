import { flushPrefetchedModals, prefetch, visitModal, Modal } from '../../common';
/**
 * The modal a component renders in: a page modal, or a local modal.
 */
export declare const ModalContext: import('react').Context<Modal | null>;
/**
 * Re-render whenever the stack or one of its modals changes.
 */
export declare function useStackVersion(): number;
/**
 * The modal the calling component renders in, or null outside a modal.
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
