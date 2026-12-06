import { Modal } from './stack';
/**
 * Track the panel of a modal until the returned function is called.
 */
export declare function trackPanel(modal: Modal, element: HTMLElement, slideover: boolean): () => void;
/**
 * Set how far the panel of a modal is swiped toward its edge, from 0 to 1, and
 * lay out the stack again. While it's above 0, the panels beneath follow it
 * without their transitions.
 */
export declare function setSwipeProgress(modal: Modal, progress: number): void;
