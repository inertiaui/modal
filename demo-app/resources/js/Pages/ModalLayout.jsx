import { Modal, ModalDescription, ModalLink, ModalTitle } from '@inertiaui/modal-react'
import { useState } from 'react'

import Container from './Container'

const fields = [
    'First name',
    'Last name',
    'Email',
    'Phone',
    'Company',
    'Job title',
    'Street',
    'City',
    'Postal code',
    'Country',
    'Website',
    'GitHub',
    'LinkedIn',
    'Mastodon',
    'Time zone',
    'Language',
]

export default function ModalLayout() {
    const [saved, setSaved] = useState(false)

    return (
        <>
            <Container>
                <h2 className="text-lg font-medium text-gray-900">Modal Layout</h2>

                <p className="mt-1 text-sm text-gray-500">
                    Modals with a title and description, and a header and footer that stay in view while the body scrolls.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                    <ModalLink href="#profile" data-testid="open-profile" className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                        Long form
                    </ModalLink>

                    <ModalLink
                        href="#profile"
                        scroll="outside"
                        data-testid="open-profile-outside"
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                    >
                        Long form (outside scroll)
                    </ModalLink>

                    <ModalLink
                        href="#profile"
                        slideover
                        data-testid="open-profile-slideover"
                        className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600"
                    >
                        Long form in a slideover
                    </ModalLink>

                    <ModalLink href="#team" data-testid="open-team" className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                        Title and description
                    </ModalLink>

                    <ModalLink href="#delete" data-testid="open-delete" className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                        Alert dialog
                    </ModalLink>

                    <ModalLink href="#plain" data-testid="open-plain" className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-600">
                        Plain modal
                    </ModalLink>
                </div>

                {saved && (
                    <p data-testid="saved" className="mt-4 text-sm text-green-600">
                        Your profile has been saved.
                    </p>
                )}
            </Container>

            <Modal
                name="profile"
                scroll="inside"
                header={
                    <>
                        <ModalTitle>Edit profile</ModalTitle>
                        <ModalDescription>Change your contact details and the links on your profile.</ModalDescription>
                    </>
                }
                footer={({ close }) => (
                    <>
                        <button type="button" className="rounded-md border px-3 py-1.5 text-sm" onClick={close}>
                            Cancel
                        </button>
                        <button type="submit" form="profile-form" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white">
                            Save
                        </button>
                    </>
                )}
            >
                {({ close }) => (
                    <form
                        id="profile-form"
                        className="space-y-4"
                        onSubmit={(event) => {
                            event.preventDefault()
                            setSaved(true)
                            close()
                        }}
                    >
                        {fields.map((field) => (
                            <label key={field} className="block text-sm font-medium">
                                {field}
                                <input name={field} className="mt-1 block w-full rounded-md border px-3 py-1.5" />
                            </label>
                        ))}
                    </form>
                )}
            </Modal>

            <Modal name="team" title="Acme" description="Jane Cooper owns this team, and Wade Warren is a member.">
                <p className="text-sm">Members can edit their own profile from here.</p>

                <ModalLink href="#profile" className="mt-4 inline-block rounded-md border px-3 py-1.5 text-sm">
                    Edit profile
                </ModalLink>
            </Modal>

            <Modal
                name="delete"
                role="alertdialog"
                title="Delete your account?"
                description="All of your data is removed right away. You can't undo this."
                maxWidth="md"
                footer={({ close }) => (
                    <>
                        <button type="button" className="rounded-md border px-3 py-1.5 text-sm" onClick={close}>
                            Cancel
                        </button>
                        <button type="button" className="rounded-md bg-red-600 px-3 py-1.5 text-sm text-white" onClick={close}>
                            Delete account
                        </button>
                    </>
                )}
            />

            <Modal name="plain">
                {({ close }) => (
                    <>
                        <h2 className="text-lg font-semibold">Plain modal</h2>
                        <p className="mt-1 text-sm text-gray-500">This modal uses none of the layout options.</p>

                        <div className="mt-4 flex justify-end">
                            <button type="button" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white" onClick={close}>
                                Done
                            </button>
                        </div>
                    </>
                )}
            </Modal>
        </>
    )
}
