import { Link, useForm } from '@inertiajs/react'
import { Modal, useModal } from '@inertiaui/modal-react'
import { useEffect } from 'react'

export default function Draft() {
    const modal = useModal()
    const form = useForm({ title: '' })

    useEffect(() => modal.guard(() => form.isDirty), [modal.id, form.isDirty])

    function save(event) {
        event.preventDefault()
        form.post('/stack-api/drafts', modal.closeOnSuccess({ preserveScroll: true, result: () => form.data.title }))
    }

    return (
        <Modal>
            <h2 className="text-lg font-semibold">Write a draft</h2>
            <p className="mt-1 text-sm text-gray-500">
                Once you type a title, closing the modal, going back, or leaving the page asks first. Saving closes it without asking.
            </p>

            <form className="mt-4" onSubmit={save}>
                <label className="block text-sm font-medium">
                    Title
                    <input
                        value={form.data.title}
                        onChange={(event) => form.setData('title', event.target.value)}
                        name="title"
                        data-testid="draft-title"
                        className="mt-1 block w-full rounded-md border px-3 py-1.5"
                    />
                </label>

                {form.errors.title && (
                    <p data-testid="draft-error" className="mt-1 text-sm text-red-600">
                        {form.errors.title}
                    </p>
                )}

                <div className="mt-4 flex justify-end gap-2">
                    <Link href="/visit" data-testid="leave" className="rounded-md border px-3 py-1.5 text-sm">
                        Leave to another page
                    </Link>
                    <button type="submit" data-testid="save-draft" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white">
                        Save draft
                    </button>
                </div>
            </form>
        </Modal>
    )
}
