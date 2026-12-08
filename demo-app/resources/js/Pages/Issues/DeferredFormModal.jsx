import { useForm } from '@inertiajs/react'
import { Deferred, Modal } from '@inertiaui/modal-react'
import { useState } from 'react'

export default function DeferredFormModal({ roles, saved, errors }) {
    const form = useForm({ name: '' })
    const [reloaded, setReloaded] = useState(false)

    function submit(event) {
        event.preventDefault()
        form.post('/issues/309/edit')
    }

    return (
        <Modal>
            {({ reload }) => (
                <>
                    <h2 className="text-lg font-medium text-gray-900">Edit the team</h2>

                    <Deferred data="roles" fallback={<p data-testid="roles">Loading roles...</p>}>
                        <p data-testid="roles">{roles}</p>
                    </Deferred>

                    {saved && <p data-testid="saved">Saved {saved}</p>}
                    {errors?.name && <p data-testid="name-error">{errors.name}</p>}
                    {reloaded && <p data-testid="reloaded">Reloaded</p>}

                    <button type="button" onClick={() => reload({ onSuccess: () => setReloaded(true) })} className="mt-4 underline">
                        Reload
                    </button>

                    <form className="mt-4" onSubmit={submit}>
                        <input
                            value={form.data.name}
                            onChange={(event) => form.setData('name', event.target.value)}
                            name="name"
                            type="text"
                            className="block w-full rounded-md border"
                        />

                        <button type="submit" className="mt-4">
                            Save
                        </button>
                    </form>
                </>
            )}
        </Modal>
    )
}
