import { Modal } from '@inertiaui/modal-react'
import { useState } from 'react'

import RolePopover from '../../Components/RolePopover'

export default function PopoverModal() {
    const [role, setRole] = useState(null)

    return (
        <Modal>
            <h2 className="text-lg font-medium text-gray-900">Popover</h2>

            <RolePopover onChange={setRole} />

            <p data-testid="selected-role">Selected: {role ?? 'none'}</p>
        </Modal>
    )
}
