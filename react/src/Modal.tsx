import { forwardRef } from 'react'

import HeadlessModal from './HeadlessModal'
import ModalDialog from './ModalDialog'
import type { ModalRef, StyledModalProps } from './types'

/**
 * The styled modal: the shadcn/ui Dialog, or the Sheet when it's a slideover.
 */
const Modal = /* @__PURE__ */ forwardRef<ModalRef, StyledModalProps>(function Modal({ children, title, description, header, footer, ...props }, ref) {
    return (
        <HeadlessModal ref={ref} {...props}>
            {(renderProps) => (
                <ModalDialog
                    modal={renderProps.modalContext}
                    config={renderProps.config}
                    title={title}
                    description={description}
                    header={typeof header === 'function' ? header(renderProps) : header}
                    footer={typeof footer === 'function' ? footer(renderProps) : footer}
                >
                    {typeof children === 'function' ? children(renderProps) : children}
                </ModalDialog>
            )}
        </HeadlessModal>
    )
})

Modal.displayName = 'Modal'

export default Modal
