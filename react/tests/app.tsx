import { App } from '@inertiajs/react'
import { act, render } from '@testing-library/react'
import { onTestFinished } from 'vitest'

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

/**
 * Match the width queries of sheets as on a phone, or not, and return a function that turns the screen.
 */
export function matchScreen(narrow: boolean) {
    const original = window.matchMedia
    const listeners = new Set<() => void>()

    window.matchMedia = ((query: string) => ({
        get matches() {
            return query.includes('width') ? narrow : query.includes('reduce')
        },
        media: query,
        addEventListener: (_: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    })) as never
    onTestFinished(() => {
        window.matchMedia = original
    })

    return (value: boolean) =>
        act(() => {
            narrow = value
            listeners.forEach((listener) => listener())
        })
}
