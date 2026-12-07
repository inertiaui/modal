import { Modal, ModalLink } from '@inertiaui/modal-react'
import { useState } from 'react'

export default function Team() {
    const [role, setRole] = useState(null)
    const [member, setMember] = useState(null)

    return (
        <Modal>
            {({ resolve }) => (
                <>
                    <h2 className="text-lg font-semibold">Edit team</h2>
                    <p className="mt-1 text-sm text-gray-500">A role or member you add in a nested modal comes back here.</p>

                    <dl className="mt-4 space-y-1 text-sm">
                        <div>
                            <dt className="inline font-medium">Role:</dt>{' '}
                            <dd className="inline" data-testid="team-role">
                                {role ?? 'none'}
                            </dd>
                        </div>
                        <div>
                            <dt className="inline font-medium">Member:</dt>{' '}
                            <dd className="inline" data-testid="team-member">
                                {member ?? 'none'}
                            </dd>
                        </div>
                    </dl>

                    <div className="mt-4 flex justify-end gap-2">
                        <ModalLink
                            href="/stack-api/role"
                            data-testid="choose-role"
                            className="rounded-md border px-3 py-1.5 text-sm"
                            onClose={({ result }) => result && setRole(result.name)}
                        >
                            Choose role
                        </ModalLink>

                        <ModalLink
                            href="/stack-api/member"
                            data-testid="add-member"
                            className="rounded-md border px-3 py-1.5 text-sm"
                            onClose={({ result }) => result && setMember(result.name)}
                        >
                            Add member
                        </ModalLink>

                        <button
                            type="button"
                            data-testid="team-done"
                            className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white"
                            onClick={() => resolve({ team: 'Acme', role })}
                        >
                            Done
                        </button>
                    </div>
                </>
            )}
        </Modal>
    )
}
