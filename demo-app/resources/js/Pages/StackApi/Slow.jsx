import { Modal } from '@inertiaui/modal-react'

export default function Slow() {
    return (
        <Modal>
            <h2 className="text-lg font-semibold">Slow modal</h2>
            <p className="mt-1 text-sm text-gray-500" data-testid="slow-content">
                The page arrived after the loading panel.
            </p>
        </Modal>
    )
}
