import { Modal, ModalLink, visitModal } from '@inertiaui/modal-react'
import { useState } from 'react'

import ConfirmDelete from '../../Components/ConfirmDelete'
import Container from '../Container'

export default function Index() {
    const [teamResult, setTeamResult] = useState(null)
    const [deleteResult, setDeleteResult] = useState(null)
    const [draftResult, setDraftResult] = useState(null)

    async function deleteWade() {
        const modal = await visitModal(ConfirmDelete, { props: { name: 'Wade Warren' } })
        const { result } = await modal.closed

        setDeleteResult(result ? 'deleted' : 'kept')
    }

    return (
        <>
            <Container>
                <h2 className="text-lg font-medium text-gray-900">Stack API</h2>

                <p className="mt-1 text-sm text-gray-500">
                    Results from closed modals, closing several levels, unsaved changes, instant modals, and kept local modals.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                    <ModalLink
                        href="/stack-api/team"
                        data-testid="open-team"
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                        onClose={({ result }) => setTeamResult(result ?? null)}
                    >
                        Edit team
                    </ModalLink>

                    <ModalLink
                        href="/stack-api/draft"
                        navigate
                        data-testid="open-draft"
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                        onClose={({ result }) => setDraftResult(result ?? null)}
                    >
                        Write a draft
                    </ModalLink>

                    <ModalLink
                        href="/stack-api/slow"
                        instant
                        maxWidth="xl"
                        data-testid="open-slow"
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                    >
                        Open instantly
                    </ModalLink>

                    <ModalLink
                        href="/stack-api/expired"
                        instant
                        data-testid="open-expired"
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                    >
                        Open with an expired session
                    </ModalLink>

                    <ModalLink href="#filters" data-testid="open-filters" className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                        Filters
                    </ModalLink>

                    <button
                        type="button"
                        data-testid="delete-wade"
                        className="rounded-md bg-red-100 px-2 py-1 text-xs font-medium text-red-600"
                        onClick={deleteWade}
                    >
                        Delete Wade
                    </button>
                </div>

                <dl className="mt-4 space-y-1 text-sm">
                    <div>
                        <dt className="inline font-medium">Team result:</dt>{' '}
                        <dd className="inline" data-testid="team-result">
                            {teamResult ? JSON.stringify(teamResult) : 'none'}
                        </dd>
                    </div>
                    <div>
                        <dt className="inline font-medium">Delete result:</dt>{' '}
                        <dd className="inline" data-testid="delete-result">
                            {deleteResult ?? 'none'}
                        </dd>
                    </div>
                    <div>
                        <dt className="inline font-medium">Saved draft:</dt>{' '}
                        <dd className="inline" data-testid="draft-result">
                            {draftResult ?? 'none'}
                        </dd>
                    </div>
                </dl>
            </Container>

            <Modal name="filters" keepMounted>
                {({ close }) => (
                    <>
                        <h2 className="text-lg font-semibold">Filters</h2>
                        <p className="mt-1 text-sm text-gray-500">What you type stays when you close and reopen this modal.</p>

                        <label className="mt-4 block text-sm font-medium">
                            Search
                            <input name="search" data-testid="filter-search" className="mt-1 block w-full rounded-md border px-3 py-1.5" />
                        </label>

                        <div className="mt-4 flex justify-end">
                            <button type="button" data-testid="filters-done" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                                Done
                            </button>
                        </div>
                    </>
                )}
            </Modal>
        </>
    )
}
