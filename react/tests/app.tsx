import { App } from '@inertiajs/react'
import { act, render } from '@testing-library/react'

import { visitModal, type Modal, type VisitOptions } from '../../common'
import { withModal } from '../src/ModalRoot'
import { components, page } from './setup'

function Users() {
    return <h1>Users</h1>
}

/**
 * Render the app with the modal stack, on the users page.
 */
export function renderApp() {
    return render(
        withModal(
            <App
                initialPage={page('Users', '/users') as never}
                initialComponent={Users as never}
                resolveComponent={(name: string) => (components[name] ?? Users) as never}
            />,
        ),
    )
}

export async function open(href: string | object, options: VisitOptions = {}): Promise<Modal> {
    let modal: Modal | undefined

    await act(async () => {
        modal = await visitModal(href, options)
    })

    return modal!
}
