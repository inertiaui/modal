import { useModal } from '@inertiaui/modal-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'

export default function RolePopover({ onChange }) {
    const modal = useModal()
    const [open, setOpen] = useState(false)

    function choose(value) {
        onChange(value)
        setOpen(false)
    }

    return (
        <>
            <button type="button" data-testid="popover-trigger" className="mt-4" onClick={() => setOpen(!open)}>
                Choose a role
            </button>

            {/* Rendered into the dialog, like a shadcn popover, so it shows above a native dialog */}
            {open &&
                createPortal(
                    <div data-testid="popover" className="fixed top-4 left-4 z-50 rounded-md border bg-white p-2 shadow">
                        {['Admin', 'Editor'].map((value) => (
                            <button key={value} type="button" className="block" onClick={() => choose(value)}>
                                {value}
                            </button>
                        ))}
                    </div>,
                    modal?.portalContainer ?? document.body,
                )}
        </>
    )
}
