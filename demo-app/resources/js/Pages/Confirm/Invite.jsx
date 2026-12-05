import { Modal } from '@inertiaui/modal-react'

export default function Invite() {
    return (
        <Modal title="Invitation sent">
            <p className="text-sm" data-testid="invite-sent">
                Wade Warren gets an email with a link to join the team.
            </p>
        </Modal>
    )
}
