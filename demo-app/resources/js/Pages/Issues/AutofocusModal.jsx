import { Modal } from '@inertiaui/modal-react'

export default function AutofocusModal() {
    return (
        <Modal>
            <h2 className="text-lg font-medium text-gray-900">Autofocus</h2>

            <button type="button" className="mt-4">
                A button before the field
            </button>

            <input
                type="text"
                autoFocus
                data-testid="autofocus-input"
                placeholder="Focused when the modal opens"
                className="mt-4 block w-full rounded-md border"
            />
        </Modal>
    )
}
