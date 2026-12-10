import { Modal, ModalLink } from '@inertiaui/modal-react'
import { useState } from 'react'

import Container from '../Container'

export default function KeptModalOptions() {
    const [clicks, setClicks] = useState(0)

    return (
        <>
            <Container>
                <h2 className="text-lg font-medium text-gray-900">#320 A kept local modal opened again with other options</h2>

                <div className="mt-4 flex gap-2">
                    <ModalLink href="#filters" data-testid="open-modal" className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                        Open modal
                    </ModalLink>

                    <ModalLink
                        href="#filters"
                        maxWidth="sm"
                        closeButton={false}
                        data-testid="open-small-modal"
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                    >
                        Open small modal without close button
                    </ModalLink>

                    <ModalLink
                        href="#filters"
                        blocking={false}
                        data-testid="open-non-blocking"
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                    >
                        Open modal without blocking the page
                    </ModalLink>

                    <button type="button" data-testid="page-button" className="rounded-md bg-gray-200 px-2 py-1 text-xs" onClick={() => setClicks(clicks + 1)}>
                        Page button clicked {clicks} times
                    </button>
                </div>
            </Container>

            <Modal name="filters" keepMounted>
                {({ close }) => (
                    <>
                        <h2 className="text-lg font-medium text-gray-900">Filters</h2>

                        <button type="button" data-testid="close-modal" onClick={close}>
                            Done
                        </button>
                    </>
                )}
            </Modal>
        </>
    )
}
