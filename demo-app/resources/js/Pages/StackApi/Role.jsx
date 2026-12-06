import { useForm } from '@inertiajs/react'
import { Modal } from '@inertiaui/modal-react'

export default function Role({ levels }) {
    const form = useForm({ name: '', levels })

    function submit(event) {
        event.preventDefault()
        form.post('/stack-api/roles')
    }

    return (
        <Modal>
            <h2 className="text-lg font-semibold">Choose role</h2>

            <form className="mt-4" onSubmit={submit}>
                <label className="block text-sm font-medium">
                    Name
                    <input
                        value={form.data.name}
                        onChange={(event) => form.setData('name', event.target.value)}
                        name="name"
                        data-testid="role-name"
                        className="mt-1 block w-full rounded-md border px-3 py-1.5"
                    />
                </label>

                {form.errors.name && (
                    <p data-testid="role-error" className="mt-1 text-sm text-red-600">
                        {form.errors.name}
                    </p>
                )}

                <div className="mt-4 flex justify-end">
                    <button type="submit" data-testid="save-role" className="rounded-md bg-gray-900 px-3 py-1.5 text-sm text-white">
                        Save role
                    </button>
                </div>
            </form>
        </Modal>
    )
}
