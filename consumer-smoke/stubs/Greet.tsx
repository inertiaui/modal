import { useModal } from '@inertiaui/modal-react'

// Modal content, rendered by the modal stack inside Inertia's App.
export default function Greet({ message }: { message: string }) {
    const modal = useModal()

    return (
        <div data-testid="modal-greet" style={{ padding: 24 }}>
            <p data-testid="modal-message">{message}</p>
            <button type="button" data-testid="close-modal" onClick={() => modal?.close()}>
                Close
            </button>
        </div>
    )
}
