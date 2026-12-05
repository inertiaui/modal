import { useForm } from '@inertiajs/react'
import { Modal } from '@inertiaui/modal-react'

export default function ServerCloseModal() {
    const form = useForm({ name: '' })

    function submit(event) {
        event.preventDefault()
        form.post('/issues/228')
    }

    return (
        <Modal>
            <h2 className="text-lg font-medium text-gray-900">Create something</h2>

            <form className="mt-4" onSubmit={submit}>
                <input
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    name="name"
                    type="text"
                    className="block w-full rounded-md border"
                />

                {form.errors.name && (
                    <p data-testid="name-error" className="text-sm text-red-600">
                        {form.errors.name}
                    </p>
                )}

                <button type="submit" className="mt-4">
                    Create
                </button>
            </form>
        </Modal>
    )
}
