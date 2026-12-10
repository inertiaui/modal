import { DialogVariant } from './types';
/**
 * Join the classes, where a later Tailwind utility replaces an earlier one it conflicts with.
 */
export declare function cn(...classes: Array<string | false | null | undefined>): string;
/**
 * The look of the panel of a modal and a slideover.
 */
export declare const panelClasses: {
    modal: string;
    slideover: string;
};
/**
 * The buttons of the alert dialog, in the look of the shadcn/ui Button: the
 * outline button cancels, and the default or destructive button confirms.
 */
export declare const alertDialogClasses: Record<'cancel' | DialogVariant, string>;
