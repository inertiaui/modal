import { Modal } from './stack';
/**
 * Track the panel of a modal until the returned function is called.
 */
export declare function trackPanel(modal: Modal, element: HTMLElement, slideover: boolean): () => void;
