import { Link, useForm } from '@inertiajs/react'
import { Modal, useModal } from '@inertiaui/modal-react'
import { useEffect } from 'react'

export default function Draft() {
    const modal = useModal()
    const form = useForm({ title: '' })

    useEffect(() => modal.guard(() => form.isDirty), [modal.id, form.isDirty])

    return (
        <Modal>
            <h2 className="text-lg font-semibold">Write a draft</h2>
            <p className="mt-1 text-sm text-gray-500">Once you type a title, closing the modal, going back, or leaving the page asks first.</p>

            <label className="mt-4 block text-sm font-medium">
                Title
                <input
                    value={form.data.title}
                    onChange={(event) => form.setData('title', event.target.value)}
                    name="title"
                    data-testid="draft-title"
                    className="mt-1 block w-full rounded-md border px-3 py-1.5"
                />
            </label>

            <div className="mt-4 flex justify-end">
                <Link href="/visit" data-testid="leave" className="rounded-md border px-3 py-1.5 text-sm">
                    Leave to another page
                </Link>
            </div>
        </Modal>
    )
}
