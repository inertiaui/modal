import { ComponentProps } from 'react';
/**
 * The title of the modal, in the look of the DialogTitle, AlertDialogTitle, or SheetTitle, which names the dialog.
 */
export declare function ModalTitle({ className, ...props }: ComponentProps<'h2'>): import("react/jsx-runtime").JSX.Element;
/**
 * The description of the modal, in the look of the DialogDescription or SheetDescription, which describes the dialog.
 */
export declare function ModalDescription({ className, ...props }: ComponentProps<'p'>): import("react/jsx-runtime").JSX.Element;
/**
 * The header of the modal, in the look of the DialogHeader or SheetHeader.
 */
export declare function ModalHeader({ className, ...props }: ComponentProps<'div'>): import("react/jsx-runtime").JSX.Element;
/**
 * The footer of the modal, in the look of the DialogFooter or SheetFooter.
 */
export declare function ModalFooter({ className, ...props }: ComponentProps<'div'>): import("react/jsx-runtime").JSX.Element;
