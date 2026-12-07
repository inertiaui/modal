import { HeadlessModalProps, ModalRef } from './types';
/**
 * Renders the modal a page modal component is in, or with a name, the local
 * modals opened with visitModal('#name'). Without UI of its own: the render
 * function gets the modal's state, config, and methods.
 */
declare const HeadlessModal: import('react').ForwardRefExoticComponent<HeadlessModalProps & import('react').RefAttributes<ModalRef>>;
export default HeadlessModal;
