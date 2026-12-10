import { App } from '@inertiajs/react'
import { act, fireEvent, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { stack } from '../../common'
import { alert, confirm, HeadlessModal, ModalLink, putConfig, visitModal, withModal } from '../src/headless'
import { components, modalPage, page, requests, respondLater } from './setup'

/**
 * The dialog of a custom UI, which shows whether its modal is still loading.
 */
function MyModal({ children }: { children: ReactNode }) {
    return (
        <HeadlessModal>
            {({ isOpen, loading }) =>
                isOpen && (
                    <div className="my-modal" data-loading={String(loading)}>
                        {children}
                    </div>
                )
            }
        </HeadlessModal>
    )
}

components.EditUser = () => <MyModal>Edit user</MyModal>

const Users = () => <h1>Users</h1>

const app = (initialPage = page('Users', '/users')) => (
    <App initialPage={initialPage as never} initialComponent={Users as never} resolveComponent={(name: string) => (components[name] ?? Users) as never} />
)

const settle = () => act(async () => await new Promise((resolve) => setTimeout(resolve)))

const myModals = () => [...document.querySelectorAll('.my-modal')].map((element) => `${element.textContent} (${element.getAttribute('data-loading')})`)

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('the headless entry', () => {
    it("asks with the browser's own dialog until the alertDialog config sets one, also for the confirm prop of ModalLink", async () => {
        const windowConfirm = vi.fn(() => false)
        const windowAlert = vi.fn()
        vi.stubGlobal('confirm', windowConfirm)
        vi.stubGlobal('alert', windowAlert)
        render(withModal(app()))
        render(
            <ModalLink href="/users/1/edit" confirm="Edit Ann?">
                Edit Ann
            </ModalLink>,
        )

        expect(await confirm({ title: 'Delete Ann?', description: 'Her posts go too.' })).toBe(false)
        expect(await alert('Ann was deleted.')).toBeUndefined()

        await act(async () => void fireEvent.click(document.querySelector('a')!))
        await settle()

        expect(windowConfirm.mock.calls).toEqual([['Delete Ann?\n\nHer posts go too.'], ['Edit Ann?']])
        expect(windowAlert.mock.calls).toEqual([['Ann was deleted.']])
        expect(requests).toEqual([])

        putConfig('alertDialog', ({ title }: { title: string }) => <MyModal>{title}</MyModal>)
        await act(async () => void confirm('Delete Ann?'))
        await settle()

        expect(myModals()).toEqual(['Delete Ann? (false)'])
        expect(windowConfirm).toHaveBeenCalledTimes(2)
    })

    it('opens an instant modal once its page arrives, until the loading config gives it a loading panel', async () => {
        render(withModal(app()))
        const respond = respondLater()

        const visit = visitModal('/users/1/edit', { instant: true })
        await settle()

        expect(stack.modals).toEqual([])

        respond(modalPage('EditUser', '/users/1/edit'))
        await act(async () => void (await visit))
        await settle()

        expect(myModals()).toEqual(['Edit user (false)'])

        putConfig('loading', () => <MyModal>Fetching the user</MyModal>)
        respondLater()
        await act(async () => void visitModal('/users/2/edit', { instant: true }))
        await settle()

        expect(myModals()).toEqual(['Edit user (false)', 'Fetching the user (true)'])
        expect(document.querySelector('.im-modal-content')).toBeNull()
    })

    it('renders the skeleton without the styles of the theme, and no backdrop', async () => {
        render(withModal(app(modalPage('EditUser', '/users/1/edit'))))
        await settle()

        expect(document.querySelector('.im-skeleton')!.outerHTML).toBe('<div class="im-skeleton"></div>')
        expect(document.querySelector('.im-backdrop')).toBeNull()
    })
})
