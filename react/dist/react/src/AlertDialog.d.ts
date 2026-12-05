import { AlertDialogProps } from '../../common';
/**
 * The dialog of confirm() and alert(), in the look of the shadcn/ui
 * AlertDialog: a title, a description, and a cancel and an action button.
 * The action resolves the modal with true. Cancel, Escape, and a click
 * outside close it without a result. Without cancelText, the dialog is an
 * alert, with the action button alone.
 */
export default function AlertDialog({ title, description, actionText, cancelText, variant }: AlertDialogProps): import("react/jsx-runtime").JSX.Element;
