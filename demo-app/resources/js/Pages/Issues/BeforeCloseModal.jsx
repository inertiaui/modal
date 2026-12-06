import { Modal, useModal } from '@inertiaui/modal-react'
import { useEffect, useState } from 'react'

export default function BeforeCloseModal() {
    const modal = useModal()
    const [unsaved, setUnsaved] = useState(false)
    const [keptOpen, setKeptOpen] = useState(null)

    useEffect(
        () =>
            modal.onBeforeClose(({ reason, cancelable }) => {
                if (cancelable && unsaved) {
                    setKeptOpen(reason)

                    return false
                }
            }),
        [modal, unsaved],
    )

    return (
        <Modal>
            <h2 className="text-lg font-medium text-gray-900">Before close</h2>

            <label className="mt-4 flex items-center gap-2">
                <input type="checkbox" data-testid="unsaved" checked={unsaved} onChange={(event) => setUnsaved(event.target.checked)} />I have unsaved changes
            </label>

            {keptOpen && <p data-testid="kept-open">Kept open after: {keptOpen}</p>}
        </Modal>
    )
}
