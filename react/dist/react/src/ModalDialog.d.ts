import { ReactNode } from 'react';
import { Modal } from '../../common';
import { ResolvedModalConfig } from './types';
/**
 * The open modals whose dialog blocks the page, which share one backdrop.
 */
export declare const blockingModals: Set<Modal>;
interface ModalDialogProps {
    modal: Modal;
    config: ResolvedModalConfig;
    children?: ReactNode;
}
/**
 * The dialog of the styled Modal: a native <dialog>, or a div where the
 * config disables it, with the panel of the shadcn/ui Dialog or Sheet.
 */
export default function ModalDialog({ modal, config, children }: ModalDialogProps): import('react').ReactPortal;
export {};
