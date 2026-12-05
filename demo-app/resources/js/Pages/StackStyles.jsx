import { Modal, ModalLink } from '@inertiaui/modal-react'

import Container from './Container'

const styles = ['cascade', 'dim', 'hide', 'blur']

export default function StackStyles() {
    return (
        <>
            <Container>
                <h2 className="text-lg font-medium text-gray-900">Stack Styles</h2>

                <p className="mt-1 text-sm text-gray-500">Open a modal, then open another one from it to see how the one beneath looks.</p>

                <div className="mt-4 flex flex-wrap gap-2">
                    {styles.map((style) => (
                        <span key={style} className="contents">
                            <ModalLink
                                href="#team"
                                stack={style}
                                data-testid={`open-modal-${style}`}
                                className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                            >
                                Modal ({style})
                            </ModalLink>

                            <ModalLink
                                href="#team"
                                stack={style}
                                slideover
                                data-testid={`open-slideover-${style}`}
                                className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                            >
                                Slideover ({style})
                            </ModalLink>
                        </span>
                    ))}
                </div>
            </Container>

            <Modal name="team">
                {({ config, close }) => (
                    <>
                        <h2 className="text-lg font-semibold">Edit team</h2>
                        <p className="mt-1 text-sm text-gray-500">Change the name and members of Acme.</p>

                        <label className="mt-4 block text-sm font-medium">
                            Team name <input defaultValue="Acme" className="mt-1 block w-full rounded-md border px-3 py-1.5" />
                        </label>

                        <ul className="mt-4 divide-y text-sm">
                            <li className="flex justify-between py-2">
                                Jane Cooper <span className="text-gray-500">Owner</span>
                            </li>
                            <li className="flex justify-between py-2">
                                Wade Warren
                                <ModalLink href="#remove" className="text-red-600">
                                    Remove Wade
                                </ModalLink>
                            </li>
                        </ul>

                        <div className="mt-4 flex justify-end gap-2">
                            <ModalLink href="#invite" stack={config.stack} slideover={config.slideover} className="rounded-md border px-3 py-1.5 text-sm">
                                Invite member
                            </ModalLink>
                            <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                                Save
                            </button>
                        </div>
                    </>
                )}
            </Modal>

            <Modal name="invite">
                {({ config, close }) => (
                    <>
                        <h2 className="text-lg font-semibold">Invite member</h2>
                        <p className="mt-1 text-sm text-gray-500">They get an email with a link to join Acme.</p>

                        <label className="mt-4 block text-sm font-medium">
                            Email <input defaultValue="esther@example.com" className="mt-1 block w-full rounded-md border px-3 py-1.5" />
                        </label>

                        <div className="mt-4 text-sm font-medium">Role</div>
                        <div className="mt-1 flex gap-2">
                            <input defaultValue="Member" aria-label="Role" className="block w-full rounded-md border px-3 py-1.5" />
                            <ModalLink href="#role" stack={config.stack} className="shrink-0 rounded-md border px-3 py-1.5 text-sm">
                                Choose role
                            </ModalLink>
                        </div>

                        <label className="mt-4 block text-sm font-medium">
                            Personal note <textarea rows={4} defaultValue="Welcome to the team!" className="mt-1 block w-full rounded-md border px-3 py-1.5" />
                        </label>

                        <div className="mt-4 flex justify-end gap-2">
                            <button type="button" className="rounded-md border px-3 py-1.5 text-sm" onClick={close}>
                                Cancel
                            </button>
                            <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                                Send invite
                            </button>
                        </div>
                    </>
                )}
            </Modal>

            <Modal name="role">
                {({ close }) => (
                    <>
                        <h2 className="text-lg font-semibold">Choose role</h2>
                        <p className="mt-1 text-sm text-gray-500">A role decides what a member can change.</p>

                        <div className="mt-4 space-y-2 text-sm">
                            <label className="flex items-center gap-2">
                                <input type="radio" name="role" /> Owner
                            </label>
                            <label className="flex items-center gap-2">
                                <input type="radio" name="role" /> Admin
                            </label>
                            <label className="flex items-center gap-2">
                                <input type="radio" name="role" defaultChecked /> Member
                            </label>
                        </div>

                        <div className="mt-4 flex justify-end">
                            <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                                Select
                            </button>
                        </div>
                    </>
                )}
            </Modal>

            <Modal name="remove" maxWidth="sm">
                {({ close }) => (
                    <>
                        <h2 className="text-lg font-semibold">Remove Wade Warren?</h2>
                        <p className="mt-1 text-sm text-gray-500">He loses access to Acme right away.</p>

                        <div className="mt-4 flex justify-end gap-2">
                            <button type="button" className="rounded-md border px-3 py-1.5 text-sm" onClick={close}>
                                Cancel
                            </button>
                            <button type="button" className="rounded-md bg-red-600 px-3 py-1.5 text-sm text-white" onClick={close}>
                                Remove
                            </button>
                        </div>
                    </>
                )}
            </Modal>
        </>
    )
}
