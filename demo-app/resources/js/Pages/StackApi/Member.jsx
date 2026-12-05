import { Modal, ModalLink } from '@inertiaui/modal-react'

export default function Member() {
    return (
        <Modal>
            <h2 className="text-lg font-semibold">Add member</h2>
            <p className="mt-1 text-sm text-gray-500">Saving the role closes the role modal and this one, and the team receives the role.</p>

            <div className="mt-4 flex justify-end">
                <ModalLink href="/stack-api/role?levels=2" data-testid="member-role" className="rounded-md border px-3 py-1.5 text-sm">
                    Choose a role and finish
                </ModalLink>
            </div>
        </Modal>
    )
}
