import { ComponentType, ReactElement } from 'react';
export interface ModalRootProps {
    /** What renders beneath a modal opened by a direct visit, while the page beneath it loads. */
    skeleton?: ComponentType<any>;
    /** What an instant modal renders while it loads, with a Modal at its root. Defaults to the loading config. */
    loading?: ComponentType<any>;
    /** The element with Inertia's App, such as <App {...props} /> in a custom setup. */
    children: ReactElement;
}
/**
 * Set up modals for Inertia's App: render the modal stack inside it, and the
 * skeleton for a modal page that renders as the main page. Wrap the App
 * element of a custom setup in it, or pass withModal to createInertiaApp's
 * withApp option.
 */
export declare function ModalRoot({ skeleton, loading, children }: ModalRootProps): ReactElement;
/**
 * Set up modals for the App element of createInertiaApp(), as its withApp option.
 */
export declare function withModal(app: ReactElement): ReactElement;
