import { useModal } from '@inertiaui/modal-react'

export default function CloseFromChild() {
    const modal = useModal()

    return (
        <button type="button" data-testid="close-from-child" onClick={() => modal.close()}>
            Close from a child component
        </button>
    )
}
