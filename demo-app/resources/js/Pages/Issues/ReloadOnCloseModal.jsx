import { Modal, ModalLink } from '@inertiaui/modal-react'

export default function ReloadOnCloseModal({ name, count, line }) {
    return (
        <Modal>
            <h2 className="text-lg font-medium text-gray-900">{name}</h2>

            <p data-testid={`count-${name}`} className="mt-2 text-sm">
                {count}
            </p>

            {line && (
                <ModalLink href={line} reloadOnClose data-testid="open-line" className="mt-4 inline-block text-sm text-indigo-600">
                    Edit a line
                </ModalLink>
            )}
        </Modal>
    )
}
