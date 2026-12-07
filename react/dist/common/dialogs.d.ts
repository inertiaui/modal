import { AlertOptions, ConfirmOptions, DialogVariant } from './types';
/**
 * The buttons of the alert dialog, in the look of the shadcn/ui Button: the
 * outline button cancels, and the default or destructive button confirms.
 */
export declare const alertDialogClasses: Record<'cancel' | DialogVariant, string>;
/**
 * Set the component that confirm() and alert() open, and let guards ask with
 * it unless the confirm config says otherwise. The adapter's ModalRoot calls it.
 *
 * @internal
 */
export declare function registerAlertDialog(component: object): void;
/**
 * Ask the user in an alert dialog. Resolves to true once they confirm, and to
 * false once they cancel, press Escape, or click outside the dialog.
 */
export declare function confirm(options: string | ConfirmOptions): Promise<boolean>;
/**
 * Tell the user something in an alert dialog. Resolves once they dismiss it.
 */
export declare function alert(options: string | AlertOptions): Promise<void>;
