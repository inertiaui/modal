import { forwardRef } from 'react'

import HeadlessModal from './HeadlessModal'
import ModalDialog from './ModalDialog'
import type { HeadlessModalProps, ModalRef } from './types'

/**
 * The styled modal: the shadcn/ui Dialog, or the Sheet when it's a slideover.
 */
const Modal = forwardRef<ModalRef, HeadlessModalProps>(function Modal({ children, ...props }, ref) {
    return (
        <HeadlessModal ref={ref} {...props}>
            {(renderProps) => (
                <ModalDialog modal={renderProps.modalContext} config={renderProps.config}>
                    {typeof children === 'function' ? children(renderProps) : children}
                </ModalDialog>
            )}
        </HeadlessModal>
    )
})

Modal.displayName = 'Modal'

export default Modal
