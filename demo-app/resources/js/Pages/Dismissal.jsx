import { Modal, ModalLink, useModalStack } from '@inertiaui/modal-react'
import { useState } from 'react'

import DraftToast from '../Components/DraftToast'
import Container from './Container'

const linkClass = 'rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600'

export default function Dismissal({ editVisit }) {
    const { visitModal, closeAll } = useModalStack()
    const [prevented, setPrevented] = useState([])
    const [members, setMembers] = useState(['Ann', 'Ben'])
    const [toast, setToast] = useState(false)

    function logPrevented({ reason, preventedBy }) {
        setPrevented((entries) => [...entries, `${reason}:${preventedBy}`])
    }

    function openFromServer() {
        visitModal('#profile', { ...editVisit, onClosePrevented: logPrevented })
    }

    function confirmRemoval(name) {
        visitModal('#remove', { props: { name }, config: { finalFocus: '#dismissal-heading' } })
    }

    function remove(name, close) {
        setMembers((current) => current.filter((member) => member !== name))
        close()
    }

    return (
        <>
            <Container>
                <h2 id="dismissal-heading" tabIndex={-1} className="text-lg font-medium text-gray-900">
                    Dismissal and Focus
                </h2>

                <div className="mt-4 flex flex-wrap gap-2">
                    <ModalLink href="#profile" data-testid="open-profile" className={linkClass} onClosePrevented={logPrevented}>
                        Default
                    </ModalLink>
                    <ModalLink href="#profile" closeOnEscape={false} data-testid="open-no-escape" className={linkClass} onClosePrevented={logPrevented}>
                        Escape turned off
                    </ModalLink>
                    <ModalLink href="#profile" closeOnClickOutside={false} data-testid="open-no-outside" className={linkClass} onClosePrevented={logPrevented}>
                        Outside clicks turned off
                    </ModalLink>
                    <ModalLink href="#profile" closeExplicitly data-testid="open-explicit" className={linkClass} onClosePrevented={logPrevented}>
                        Close explicitly
                    </ModalLink>
                    <ModalLink href="#profile" beforeClose={() => false} data-testid="open-guarded" className={linkClass} onClosePrevented={logPrevented}>
                        Before close cancels
                    </ModalLink>
                    <ModalLink href="#profile" initialFocus="#email" data-testid="open-initial-focus" className={linkClass}>
                        Focus the email field
                    </ModalLink>
                    <ModalLink href="#profile" blocking={false} data-testid="open-non-blocking" className={linkClass}>
                        Non-blocking
                    </ModalLink>
                    <button type="button" data-testid="open-server-visit" className={linkClass} onClick={openFromServer}>
                        Configured on the server
                    </button>
                </div>

                <ul className="mt-6 divide-y text-sm">
                    {members.map((member) => (
                        <li key={member} data-testid={`member-${member}`} className="flex justify-between py-2">
                            {member}
                            <button type="button" data-testid={`remove-${member}`} className="text-red-600" onClick={() => confirmRemoval(member)}>
                                Remove
                            </button>
                        </li>
                    ))}
                </ul>

                <p className="mt-6 text-sm text-gray-500">
                    Prevented: <span data-testid="prevented-log">{prevented.join(', ')}</span>
                </p>
            </Container>

            <Modal name="profile" onClose={() => setToast(false)}>
                {({ close }) => (
                    <>
                        <h2 className="text-lg font-semibold">Edit profile</h2>

                        <label className="mt-4 block text-sm font-medium">
                            Name <input id="name" defaultValue="Ann" autoFocus className="mt-1 block w-full rounded-md border px-3 py-1.5" />
                        </label>
                        <label className="mt-4 block text-sm font-medium">
                            Email <input id="email" defaultValue="ann@example.com" className="mt-1 block w-full rounded-md border px-3 py-1.5" />
                        </label>

                        <div className="mt-4 flex justify-end gap-2">
                            <ModalLink
                                href="#nested"
                                finalFocus="#dismissal-heading"
                                data-testid="open-nested"
                                className="rounded-md border px-3 py-1.5 text-sm"
                            >
                                Open nested modal
                            </ModalLink>
                            <button type="button" data-testid="save-draft" className="rounded-md border px-3 py-1.5 text-sm" onClick={() => setToast(true)}>
                                Save draft
                            </button>
                            <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                                Done
                            </button>
                        </div>

                        {toast && <DraftToast onUndo={() => setToast(false)} />}
                    </>
                )}
            </Modal>

            <Modal name="nested" maxWidth="sm">
                {({ close }) => (
                    <>
                        <h2 className="text-lg font-semibold">Nested modal</h2>

                        <div className="mt-4 flex justify-end gap-2">
                            <button type="button" data-testid="close-all" className="rounded-md border px-3 py-1.5 text-sm" onClick={() => closeAll()}>
                                Close all
                            </button>
                            <button type="button" data-testid="close-nested" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                                Done
                            </button>
                        </div>
                    </>
                )}
            </Modal>

            <Modal name="remove" maxWidth="sm">
                {({ name, close }) => (
                    <>
                        <h2 className="text-lg font-semibold">Remove {name}?</h2>

                        <div className="mt-4 flex justify-end gap-2">
                            <button type="button" className="rounded-md border px-3 py-1.5 text-sm" onClick={close}>
                                Cancel
                            </button>
                            <button
                                type="button"
                                data-testid="confirm-remove"
                                className="rounded-md bg-red-600 px-3 py-1.5 text-sm text-white"
                                onClick={() => remove(name, close)}
                            >
                                Remove
                            </button>
                        </div>
                    </>
                )}
            </Modal>
        </>
    )
}
