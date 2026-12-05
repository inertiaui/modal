import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { stack } from '../../common'
import Modal from '../src/Modal'
import ModalLink from '../src/ModalLink'
import { open, renderApp } from './app'
import { components, modalPage, requests, respondLater, respondWith } from './setup'

components.EditUser = () => <Modal>{({ getParentModal }) => <p>Edit {getParentModal() ? 'child' : 'user'}</p>}</Modal>

const settle = () => act(async () => await new Promise((resolve) => setTimeout(resolve)))

describe('ModalLink', () => {
    it('opens its URL in a modal with the config props, and calls the listeners', async () => {
        const events: string[] = []

        renderApp()
        render(
            <ModalLink
                href="/users/1/edit"
                slideover
                maxWidth="2xl"
                sheetBelow="sm"
                swipeToClose={false}
                className="link"
                onStart={() => events.push('start')}
                onSuccess={() => events.push('success')}
                onClose={() => events.push('close')}
                onAfterEnter={() => events.push('after-enter')}
                onAfterLeave={() => events.push('after-leave')}
                onUserSaved={(name: string) => events.push(`saved ${name}`)}
            >
                {({ loading }) => (loading ? 'Loading' : 'Edit')}
            </ModalLink>,
        )

        const link = screen.getByText('Edit')
        expect(link.tagName).toBe('A')
        expect(link.getAttribute('href')).toBe('/users/1/edit')
        expect(link.className).toBe('link')

        respondWith(modalPage('EditUser', '/users/1/edit'))
        fireEvent.click(link)
        expect(screen.getByText('Loading')).toBeDefined()
        await settle()

        const [modal] = stack.modals
        expect(screen.getByText('Edit user')).toBeDefined()
        expect(modal.config).toMatchObject({ slideover: true, maxWidth: '2xl', sheetBelow: 'sm', swipeToClose: false })
        expect(document.querySelector('.im-slideover-content')).not.toBeNull()

        modal.emit('userSaved', 'Ann')
        await act(async () => void modal.close())

        expect(events).toEqual(['start', 'success', 'after-enter', 'saved Ann', 'close', 'after-leave'])
        expect(requests[0].headers).toMatchObject({ 'X-InertiaUI-Modal': modal.id })
    })

    it('opens the modal with a dialog role, and leaves any other role on the link', async () => {
        renderApp()
        render(
            <>
                <ModalLink href="/users/1/edit" role="alertdialog" scroll="inside">
                    Delete
                </ModalLink>
                <ModalLink href="/users/2/edit" as="button" role="menuitem">
                    Rename
                </ModalLink>
            </>,
        )

        expect(screen.getByText('Delete').hasAttribute('role')).toBe(false)
        expect(screen.getByText('Rename').getAttribute('role')).toBe('menuitem')

        respondWith(modalPage('EditUser', '/users/1/edit'))
        fireEvent.click(screen.getByText('Delete'))
        await settle()
        respondWith(modalPage('EditUser', '/users/2/edit'))
        fireEvent.click(screen.getByText('Rename'))
        await settle()

        expect(stack.modals.map((modal) => modal.config)).toEqual([{ role: 'alertdialog', scroll: 'inside' }, {}])
        expect([...document.querySelectorAll('.im-dialog')].map((dialog) => dialog.getAttribute('role'))).toEqual(['alertdialog', null])
    })

    it('leaves clicks with a modifier key or the middle button to the browser (#209)', async () => {
        renderApp()
        render(<ModalLink href="/users/1/edit">Edit</ModalLink>)
        const link = screen.getByText('Edit')

        for (const init of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { button: 1 }]) {
            expect(fireEvent.click(link, init)).toBe(true)
        }

        await settle()
        expect(requests).toEqual([])
        expect(stack.modals).toEqual([])
    })

    it('opens a non-GET link in a modal on a modifier click, as the browser has no URL to open for it', async () => {
        renderApp()
        render(
            <ModalLink href="/users" method="post">
                Create
            </ModalLink>,
        )

        respondWith(modalPage('EditUser', '/users'))
        expect(fireEvent.click(screen.getByText('Create'), { metaKey: true })).toBe(false)
        await settle()

        expect(requests.map((request) => request.method)).toEqual(['post'])
        expect(screen.getByText('Edit user')).toBeDefined()
    })

    it('prefetches on hover, on mouse down, and on mount, and opens the prefetched page without a request', async () => {
        vi.useFakeTimers()
        renderApp()
        respondWith(modalPage('EditUser', '/users/1/edit'))
        respondWith(modalPage('EditUser', '/users/2/edit'))
        respondWith(modalPage('EditUser', '/users/3/edit'))

        render(
            <>
                <ModalLink href="/users/1/edit" prefetch>
                    Hover
                </ModalLink>
                <ModalLink href="/users/2/edit" prefetch="click">
                    Click
                </ModalLink>
                <ModalLink href="/users/3/edit" prefetch="mount">
                    Mount
                </ModalLink>
            </>,
        )

        expect(requests.map((request) => request.url)).toEqual(['/users/3/edit'])

        // Moving the pointer across the link doesn't prefetch
        fireEvent.mouseEnter(screen.getByText('Hover'))
        fireEvent.mouseLeave(screen.getByText('Hover'))
        await act(async () => vi.advanceTimersByTime(100))
        expect(requests).toHaveLength(1)

        fireEvent.mouseEnter(screen.getByText('Hover'))
        await act(async () => vi.advanceTimersByTime(100))
        fireEvent.mouseDown(screen.getByText('Click'))
        expect(requests.map((request) => request.url)).toEqual(['/users/3/edit', '/users/1/edit', '/users/2/edit'])
        vi.useRealTimers()

        fireEvent.click(screen.getByText('Mount'))
        await settle()
        expect(stack.modals).toHaveLength(1)
        expect(requests).toHaveLength(3)
    })

    it('opens a local modal, and renders as another element', async () => {
        render(
            <>
                <ModalLink href="#confirm" as="button">
                    Open
                </ModalLink>
                <Modal name="confirm">Sure?</Modal>
            </>,
        )

        const button = screen.getByText('Open')
        expect(button.getAttribute('type')).toBe('button')
        expect(button.hasAttribute('href')).toBe(false)

        fireEvent.click(button)
        await settle()

        expect(screen.getByText('Sure?')).toBeDefined()
    })

    it('calls onBlur and onFocus when a modal opens on its modal and closes again', async () => {
        const events: string[] = []

        renderApp()
        render(
            <ModalLink href="/users/1/edit" onBlur={() => events.push('blur')} onFocus={() => events.push('focus')}>
                Edit
            </ModalLink>,
        )

        respondWith(modalPage('EditUser', '/users/1/edit'))
        fireEvent.click(screen.getByText('Edit'))
        await settle()

        respondWith(modalPage('EditUser', '/users/2/edit'))
        await open('/users/2/edit')
        expect(screen.getByText('Edit child')).toBeDefined()

        await act(async () => void stack.modals[1].close())

        expect(events).toEqual(['blur', 'focus'])
    })

    it('passes the result of a closed modal to the onClose of the link that opened it, not the one beneath', async () => {
        const received: Record<string, unknown[]> = { page: [], parent: [] }

        components.Parent = () => (
            <Modal>
                <ModalLink href="/roles/create" onClose={(event) => received.parent.push(event)}>
                    Add role
                </ModalLink>
            </Modal>
        )
        components.CreateRole = () => <Modal>Create role</Modal>

        renderApp()
        render(
            <ModalLink href="/users/1/edit" onClose={(event) => received.page.push(event)}>
                Edit
            </ModalLink>,
        )

        respondWith(modalPage('Parent', '/users/1/edit'))
        fireEvent.click(screen.getByText('Edit'))
        await settle()
        respondWith(modalPage('CreateRole', '/roles/create'))
        fireEvent.click(screen.getByText('Add role'))
        await settle()

        const [parent, child] = stack.modals
        await act(async () => void (await child.resolve({ id: 5 })))

        expect(received).toEqual({ page: [], parent: [{ reason: 'programmatic', result: { id: 5 } }] })

        await act(async () => void (await parent.close('escape')))
        expect(received.page).toEqual([{ reason: 'escape', result: undefined }])
    })

    it('opens an instant modal on click, and calls onSuccess once its page shows', async () => {
        const events: string[] = []

        renderApp()
        render(
            <ModalLink href="/users/1/edit" instant maxWidth="2xl" onSuccess={() => events.push('success')}>
                Edit
            </ModalLink>,
        )

        const respond = respondLater()
        fireEvent.click(screen.getByText('Edit'))
        await settle()

        expect(document.querySelector('.im-loading')).not.toBeNull()
        expect(document.querySelector('.im-modal-wrapper')!.className).toContain('sm:max-w-iui-modal-2xl')
        expect(events).toEqual([])

        respond(modalPage('EditUser', '/users/1/edit'))
        await settle()

        expect(document.querySelector('.im-loading')).toBeNull()
        expect(screen.getByText('Edit user')).toBeDefined()
        expect(events).toEqual(['success'])
    })
})
