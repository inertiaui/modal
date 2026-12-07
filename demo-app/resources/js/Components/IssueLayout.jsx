import { Link } from '@inertiajs/react'
import { Modal, ModalLink } from '@inertiaui/modal-react'

import Container from '../Pages/Container'

export default function IssueLayout({ children }) {
    return (
        <>
            <Container>
                <h2 className="text-lg font-medium text-gray-900">#297 A local modal in a persistent layout</h2>

                <ModalLink href="#layout-modal" data-testid="open-modal" className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                    Open modal
                </ModalLink>

                {children}
            </Container>

            <Modal name="layout-modal">
                <h2 className="text-lg font-medium text-gray-900">Layout modal</h2>

                <Link href="/issues/297/second" data-testid="to-second-page">
                    Go to the second page
                </Link>
            </Modal>
        </>
    )
}
