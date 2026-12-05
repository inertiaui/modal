import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export default function DraftToast({ onUndo }) {
    const anchor = useRef(null)
    const [dialog, setDialog] = useState(null)

    // Rendered into the dialog, outside the panel, like a toast library that mounts its own region there
    useEffect(() => setDialog(anchor.current.closest('.im-dialog')), [])

    return (
        <>
            <span ref={anchor} hidden />

            {dialog &&
                createPortal(
                    <div
                        data-inertiaui-portal=""
                        data-testid="toast"
                        className="fixed bottom-4 left-4 z-10 flex items-center gap-3 rounded-md bg-gray-900 px-4 py-2 text-sm text-white shadow-lg"
                    >
                        Draft saved
                        <button type="button" data-testid="undo-toast" className="font-medium underline" onClick={onUndo}>
                            Undo
                        </button>
                    </div>,
                    dialog,
                )}
        </>
    )
}
