import { Modal, ModalLink, visitModal } from '@inertiaui/modal-react'

import Container from '../Container'

export default function ReopenWhileClosing() {
    function closeAndReopen(close) {
        close()
        visitModal('#reopen')
    }

    return (
        <>
            <Container>
                <h2 className="text-lg font-medium text-gray-900">#290 Reopening a local modal while it closes</h2>

                <ModalLink href="#reopen" data-testid="open-modal" className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                    Open modal
                </ModalLink>
            </Container>

            <Modal name="reopen">
                {({ close }) => (
                    <>
                        <h2 className="text-lg font-medium text-gray-900">Local modal</h2>

                        <button type="button" data-testid="close-and-reopen" onClick={() => closeAndReopen(close)}>
                            Close and reopen
                        </button>
                    </>
                )}
            </Modal>
        </>
    )
}
