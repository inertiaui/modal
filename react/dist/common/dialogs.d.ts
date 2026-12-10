import { AlertOptions, ConfirmOptions } from './types';
/**
 * Set the component that confirm() and alert() open unless the alertDialog
 * config says otherwise, or null to ask with the browser's own dialog, and
 * let guards ask with confirm() unless the confirm config says otherwise.
 * The adapter's ModalRoot calls it.
 *
 * @internal
 */
export declare function registerAlertDialog(component: object | null): void;
/**
 * Ask the user in an alert dialog. Resolves to true once they confirm, and to
 * false once they cancel, press Escape, or click outside the dialog.
 */
export declare function confirm(options: string | ConfirmOptions): Promise<boolean>;
/**
 * Tell the user something in an alert dialog. Resolves once they dismiss it.
 */
export declare function alert(options: string | AlertOptions): Promise<void>;
