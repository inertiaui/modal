import { alert, confirm, Modal, ModalLink } from '@inertiaui/modal-react'
import { useState } from 'react'

import Container from '../Container'

export default function Index() {
    const [result, setResult] = useState('none')

    async function deleteUser() {
        setResult('asking')

        const confirmed = await confirm({
            title: 'Delete Wade Warren?',
            description: "This permanently deletes the user and their posts. You can't undo this.",
            confirmText: 'Delete',
            variant: 'destructive',
        })

        setResult(confirmed ? 'deleted' : 'kept')
    }

    async function archiveProject() {
        setResult('asking')
        setResult((await confirm('Archive the project?')) ? 'archived' : 'unchanged')
    }

    async function exportUsers() {
        setResult('asking')

        await alert({ title: 'Export started', description: "We'll email you once the export is ready." })

        setResult('alert dismissed')
    }

    return (
        <>
            <Container>
                <h2 className="text-lg font-medium text-gray-900">Confirm and alert</h2>

                <p className="mt-1 text-sm text-gray-500">Promise-based dialogs, a ModalLink that asks first, and the dialog that guards ask with.</p>

                <div className="mt-4 flex flex-wrap gap-2">
                    <button
                        type="button"
                        data-testid="delete-user"
                        className="rounded-md bg-red-100 px-2 py-1 text-xs font-medium text-red-600"
                        onClick={deleteUser}
                    >
                        Delete Wade
                    </button>

                    <button
                        type="button"
                        data-testid="archive-project"
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                        onClick={archiveProject}
                    >
                        Archive project
                    </button>

                    <button
                        type="button"
                        data-testid="export-users"
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                        onClick={exportUsers}
                    >
                        Export users
                    </button>

                    <ModalLink
                        href="/confirm/invite"
                        confirm={{ title: 'Invite Wade Warren?', description: "We'll email an invitation to wade@example.com.", confirmText: 'Continue' }}
                        data-testid="invite"
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                    >
                        Invite Wade
                    </ModalLink>

                    <ModalLink
                        href="#notes"
                        confirm="Open the notes?"
                        data-testid="open-notes"
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                    >
                        Notes
                    </ModalLink>
                </div>

                <dl className="mt-4 text-sm">
                    <dt className="mr-1 inline font-medium">Result:</dt>
                    <dd className="inline" data-testid="result">
                        {result}
                    </dd>
                </dl>
            </Container>

            <Modal name="notes" title="Notes">
                <p className="text-sm">Wade prefers email over phone calls.</p>
            </Modal>
        </>
    )
}
