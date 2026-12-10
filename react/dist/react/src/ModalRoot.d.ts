import { ReactElement } from 'react';
import { ModalRootProps } from './root';
export type { ModalRootProps } from './root';
/**
 * Set up modals for Inertia's App: render the modal stack inside it, and the
 * skeleton for a modal page that renders as the main page. Wrap the App
 * element of a custom setup in it, or pass withModal to createInertiaApp's
 * withApp option.
 */
export declare function ModalRoot(props: ModalRootProps): ReactElement;
/**
 * Set up modals for the App element of createInertiaApp(), as its withApp option.
 */
export declare function withModal(app: ReactElement): ReactElement;
