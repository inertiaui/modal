import { Modal } from '@inertiaui/modal-react'

export default function ConfirmDelete({ name }) {
    return (
        <Modal maxWidth="sm">
            {({ close, resolve }) => (
                <>
                    <h2 className="text-lg font-semibold">Delete {name}?</h2>
                    <p className="mt-1 text-sm text-gray-500">This modal opened from code, without a route.</p>

                    <div className="mt-4 flex justify-end gap-2">
                        <button type="button" data-testid="cancel-delete" className="rounded-md border px-3 py-1.5 text-sm" onClick={() => close()}>
                            Cancel
                        </button>
                        <button
                            type="button"
                            data-testid="confirm-delete"
                            className="rounded-md bg-red-600 px-3 py-1.5 text-sm text-white"
                            onClick={() => resolve(true)}
                        >
                            Delete
                        </button>
                    </div>
                </>
            )}
        </Modal>
    )
}
