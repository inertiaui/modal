import { DialogController, DialogControllerOptions as VanillaDialogControllerOptions } from '@inertiaui/vanilla';
export interface DialogControllerOptions extends Omit<VanillaDialogControllerOptions, 'onMount'> {
    /** False renders the div fallback even where <dialog> is supported. */
    native?: boolean;
    /** False leaves the page interactive: no scroll lock, inert, or focus trap, and a native dialog opens with show(). */
    modal?: boolean;
}
/**
 * createDialogController() of @inertiaui/vanilla, with the native and modal
 * options of its next release. The default, a native modal dialog, already
 * uses vanilla's controller. Until the release, the div fallback and
 * non-modal dialogs use the copy below, which leaves initial focus to the
 * component. Delete this file and import vanilla's controller once it ships.
 */
export declare function createDialogController(options: DialogControllerOptions): DialogController;
