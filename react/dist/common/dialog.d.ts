import { Modal } from './stack';
import { ClosePreventedEvent } from './types';
interface DismissOptions {
    closeExplicitly: boolean;
    closeOnEscape: boolean;
    closeOnClickOutside: boolean;
}
/**
 * Close the modal on Escape, a click outside it, or a swipe. When an option
 * or a beforeClose callback keeps it open, the modal emits close-prevented
 * and the panel gets data-close-prevented until its animation finishes.
 */
export declare function dismiss(modal: Modal, reason: ClosePreventedEvent['reason'], options: DismissOptions, panel: HTMLElement | null): void;
/**
 * The element of a focus option inside the root: the first match of a selector, or the element itself.
 */
export declare function focusTarget(target: string | HTMLElement | null | undefined, root: Element | Document): HTMLElement | null;
/**
 * Count the modal as blocking the page, until the returned function is
 * called. The document element has data-inertiaui-modal-open while one of
 * the blocking modals is open.
 */
export declare function trackBlockingModal(modal: Modal): () => void;
/**
 * Whether no other open modal blocks the page, so the backdrop leaves along with this one.
 */
export declare function isLastBlockingModal(modal: Modal): boolean;
export {};
