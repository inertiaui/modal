import { ReactNode } from 'react';
import { Modal } from '../../common';
import { ModalContext, ResolvedModalConfig } from './types';
/**
 * The open modals whose dialog blocks the page, which share one backdrop.
 */
export declare const blockingModals: Set<Modal>;
export declare function portalTarget(portal: string | HTMLElement): HTMLElement;
interface ModalDialogProps {
    /** The view of the modal, from the render props of HeadlessModal. */
    modal: ModalContext;
    config: ResolvedModalConfig;
    title?: ReactNode;
    description?: ReactNode;
    header?: ReactNode;
    footer?: ReactNode;
    children?: ReactNode;
}
/**
 * The dialog of the styled Modal: a native <dialog>, or a div where the
 * config disables it, with the panel of the shadcn/ui Dialog or Sheet.
 */
export default function ModalDialog({ modal: view, config, title, description, header, footer, children }: ModalDialogProps): import('react').ReactPortal;
export {};
