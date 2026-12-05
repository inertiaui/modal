import { Modal, ModalLink } from '@inertiaui/modal-react'

import CloseFromChild from '../../Components/CloseFromChild'
import Container from '../Container'

export default function LocalUseModal() {
    return (
        <>
            <Container>
                <h2 className="text-lg font-medium text-gray-900">#203 The close button and useModal() of a local modal</h2>

                <ModalLink href="#local" data-testid="open-modal" className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                    Open modal
                </ModalLink>
            </Container>

            <Modal name="local">
                <h2 className="text-lg font-medium text-gray-900">Local modal</h2>

                <CloseFromChild />
            </Modal>
        </>
    )
}
