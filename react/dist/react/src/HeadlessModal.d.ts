import { Modal, ModalProps } from '../../common';
import { HeadlessModalProps, ModalRef, ResolvedModalConfig } from './types';
/**
 * The visit's config wins over the component's props, which win over the config defaults of the type.
 */
export declare function resolveConfig(modal: Modal, props: ModalProps): ResolvedModalConfig;
/**
 * Renders the modal a page modal component is in, or with a name, the local
 * modals opened with visitModal('#name'). Without UI of its own: the render
 * function gets the modal's state, config, and methods.
 */
declare const HeadlessModal: import('react').ForwardRefExoticComponent<HeadlessModalProps & import('react').RefAttributes<ModalRef>>;
export default HeadlessModal;
