import { router } from '@inertiajs/react'
import { Modal } from '@inertiaui/modal-react'

export default function ReloadPageModal() {
    return (
        <Modal onClose={() => router.reload()}>
            <h2 className="text-lg font-medium text-gray-900">Sync the invoice</h2>

            <p className="mt-2 text-sm">Closing this modal reloads the page beneath it.</p>
        </Modal>
    )
}
