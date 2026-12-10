import { ComponentType, ReactElement } from 'react';
import { AlertDialogProps } from '../../common';
export interface ModalRootProps {
    /** What renders beneath a modal opened by a direct visit, while the page beneath it loads. */
    skeleton?: ComponentType<any>;
    /** What an instant modal renders while it loads, with a Modal or HeadlessModal at its root. Defaults to the loading config. */
    loading?: ComponentType<any>;
    /** The element with Inertia's App, such as <App {...props} /> in a custom setup. */
    children: ReactElement;
}
/**
 * What a ModalRoot renders when the app doesn't say otherwise.
 */
export interface ModalRootDefaults {
    /** The dialog of confirm() and alert(), or null for the browser's own dialog. */
    alertDialog: ComponentType<AlertDialogProps> | null;
    /** The loading panel of instant modals, or null to open them once their page arrives. */
    loading: ComponentType | null;
    /** The page beneath a modal opened by a direct visit, while the page beneath it loads. */
    skeleton: ComponentType;
    /** The backdrop of the modals, or null when their UI renders its own. */
    backdrop: ComponentType | null;
}
/**
 * Set up modals for Inertia's App with the given defaults: render the modal
 * stack inside it, and the skeleton for a modal page that renders as the
 * main page.
 */
export declare function renderModalRoot({ skeleton, loading, children }: ModalRootProps, defaults: ModalRootDefaults): ReactElement;
