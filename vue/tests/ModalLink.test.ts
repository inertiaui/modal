import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'

import { stack } from '../../common'
import type { HeadlessModalSlotProps } from '../src/context'
import Modal from '../src/Modal'
import ModalLink from '../src/ModalLink'
import { open, renderApp, settle } from './app'
import { components, modalPage, requests, respondLater, respondWith } from './setup'

components.EditUser = defineComponent({
    setup: () => () => h(Modal, null, { default: ({ getParentModal }: HeadlessModalSlotProps) => h('p', `Edit ${getParentModal() ? 'child' : 'user'}`) }),
})

const byText = (text: string) => [...document.querySelectorAll<HTMLElement>('a, button, p')].find((element) => element.textContent?.trim() === text)

const click = (element: Element, init: MouseEventInit = {}) => element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }))

describe('ModalLink', () => {
    it('opens its URL in a modal with the config props, and emits the events', async () => {
        const events: string[] = []

        renderApp(() =>
            h(
                ModalLink,
                {
                    href: '/users/1/edit',
                    slideover: true,
                    maxWidth: '2xl',
                    sheetBelow: 'sm',
                    swipeToClose: false,
                    class: 'link',
                    onStart: () => events.push('start'),
                    onSuccess: () => events.push('success'),
                    onClose: () => events.push('close'),
                    onAfterEnter: () => events.push('after-enter'),
                    onAfterLeave: () => events.push('after-leave'),
                    onUserSaved: (name: string) => events.push(`saved ${name}`),
                },
                { default: ({ loading }: { loading: boolean }) => (loading ? 'Loading' : 'Edit') },
            ),
        )

        const link = byText('Edit')!
        expect(link.tagName).toBe('A')
        expect(link.getAttribute('href')).toBe('/users/1/edit')
        expect(link.className).toBe('link')
        expect(link.hasAttribute('onUserSaved')).toBe(false)

        respondWith(modalPage('EditUser', '/users/1/edit'))
        click(link)
        await nextTick()
        expect(link.textContent).toBe('Loading')
        await settle()

        const [modal] = stack.modals
        expect(byText('Edit user')).toBeDefined()
        expect(modal.config).toMatchObject({ slideover: true, maxWidth: '2xl', sheetBelow: 'sm', swipeToClose: false })
        expect(document.querySelector('.im-slideover-content')).not.toBeNull()

        modal.emit('userSaved', 'Ann')
        await modal.close()
        await flushPromises()

        expect(events).toEqual(['start', 'success', 'after-enter', 'saved Ann', 'close', 'after-leave'])
        expect(requests[0].headers).toMatchObject({ 'X-InertiaUI-Modal': modal.id })
    })

    it('opens the modal with a dialog role, and leaves any other role on the link', async () => {
        renderApp(
            () => h(ModalLink, { href: '/users/1/edit', role: 'alertdialog', scroll: 'inside' }, () => 'Delete'),
            () => h(ModalLink, { href: '/users/2/edit', as: 'button', role: 'menuitem' }, () => 'Rename'),
        )

        expect(byText('Delete')!.hasAttribute('role')).toBe(false)
        expect(byText('Rename')!.getAttribute('role')).toBe('menuitem')

        respondWith(modalPage('EditUser', '/users/1/edit'))
        click(byText('Delete')!)
        await settle()
        respondWith(modalPage('EditUser', '/users/2/edit'))
        click(byText('Rename')!)
        await settle()

        expect(stack.modals.map((modal) => modal.config)).toEqual([{ role: 'alertdialog', scroll: 'inside' }, {}])
        expect([...document.querySelectorAll('.im-dialog')].map((dialog) => dialog.getAttribute('role'))).toEqual(['alertdialog', null])
    })

    it('passes navigate, replace, and beforeClose to the visit', async () => {
        const beforeClose = vi.fn(() => false)

        renderApp(() => h(ModalLink, { href: '/users/1/edit', beforeClose }, () => 'Edit'))
        respondWith(modalPage('EditUser', '/users/1/edit'))
        const first = await open('/users/1/edit')

        respondWith(modalPage('EditUser', '/users/1/edit'))
        click(byText('Edit')!)
        await settle()

        const [, second] = stack.modals
        expect(await second.close()).toBe(false)
        expect(beforeClose).toHaveBeenCalledWith(expect.objectContaining({ reason: 'programmatic' }))
        expect(second.isOpen).toBe(true)
        expect(first.isOpen).toBe(true)
    })

    it('replaces the modal on top with the replace prop', async () => {
        renderApp(() => h(ModalLink, { href: '/users/2/edit', replace: true }, () => 'Replace'))
        respondWith(modalPage('EditUser', '/users/1/edit'))
        const first = await open('/users/1/edit')

        respondWith(modalPage('EditUser', '/users/2/edit'))
        click(byText('Replace')!)
        await settle()

        expect(first.state).not.toBe('open')
        expect(stack.modals.filter((modal) => modal.isOpen).map((modal) => modal.url)).toEqual(['/users/2/edit'])
    })

    it("leaves replacing to the server's replace() when the replace prop isn't set", async () => {
        renderApp(() => h(ModalLink, { href: '/users/2/edit' }, () => 'Next'))
        respondWith(modalPage('EditUser', '/users/1/edit'))
        const first = await open('/users/1/edit')

        const next = modalPage('EditUser', '/users/2/edit')
        respondWith({ ...next, props: { ...next.props, _inertiaui_modal: { baseUrl: '/users', replace: true } } })
        click(byText('Next')!)
        await settle()

        expect(first.state).not.toBe('open')
        expect(stack.modals.filter((modal) => modal.isOpen).map((modal) => modal.url)).toEqual(['/users/2/edit'])
    })

    it('leaves clicks with a modifier key or the middle button to the browser (#209)', async () => {
        renderApp(() => h(ModalLink, { href: '/users/1/edit' }, () => 'Edit'))
        const link = byText('Edit')!

        for (const init of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { button: 1 }]) {
            expect(click(link, init)).toBe(true)
        }

        await settle()
        expect(requests).toEqual([])
        expect(stack.modals).toEqual([])
    })

    it('opens a non-GET link in a modal on a modifier click, as the browser has no URL to open for it', async () => {
        renderApp(() => h(ModalLink, { href: '/users', method: 'post' }, () => 'Create'))

        respondWith(modalPage('EditUser', '/users'))
        expect(click(byText('Create')!, { metaKey: true })).toBe(false)
        await settle()

        expect(requests.map((request) => request.method)).toEqual(['post'])
        expect(byText('Edit user')).toBeDefined()
    })

    it('prefetches on hover, on mouse down, and on mount, and opens the prefetched page without a request', async () => {
        vi.useFakeTimers()
        const events: string[] = []

        respondWith(modalPage('EditUser', '/users/1/edit'))
        respondWith(modalPage('EditUser', '/users/2/edit'))
        respondWith(modalPage('EditUser', '/users/3/edit'))

        renderApp(
            () =>
                h(
                    ModalLink,
                    { href: '/users/1/edit', prefetch: true, onPrefetching: () => events.push('prefetching'), onPrefetched: () => events.push('prefetched') },
                    () => 'Hover',
                ),
            () => h(ModalLink, { href: '/users/2/edit', prefetch: 'click' }, () => 'Click'),
            () => h(ModalLink, { href: '/users/3/edit', prefetch: 'mount' }, () => 'Mount'),
        )

        expect(requests.map((request) => request.url)).toEqual(['/users/3/edit'])

        // Moving the pointer across the link doesn't prefetch
        const hover = byText('Hover')!
        hover.dispatchEvent(new MouseEvent('mouseenter'))
        hover.dispatchEvent(new MouseEvent('mouseleave'))
        await vi.advanceTimersByTimeAsync(100)
        expect(requests).toHaveLength(1)

        hover.dispatchEvent(new MouseEvent('mouseenter'))
        await vi.advanceTimersByTimeAsync(100)
        byText('Click')!.dispatchEvent(new MouseEvent('mousedown', { button: 0 }))
        expect(requests.map((request) => request.url)).toEqual(['/users/3/edit', '/users/1/edit', '/users/2/edit'])
        await vi.advanceTimersByTimeAsync(0)
        expect(events).toEqual(['prefetching', 'prefetched'])
        vi.useRealTimers()

        click(byText('Mount')!)
        await settle()
        expect(stack.modals).toHaveLength(1)
        expect(requests).toHaveLength(3)
    })

    it('opens a local modal, and renders as another element', async () => {
        renderApp(
            () => h(ModalLink, { href: '#confirm', as: 'button' }, () => 'Open'),
            () => h(Modal, { name: 'confirm' }, () => h('p', 'Sure?')),
        )

        const button = byText('Open')!
        expect(button.tagName).toBe('BUTTON')
        expect(button.hasAttribute('href')).toBe(false)

        click(button)
        await settle()

        expect(byText('Sure?')).toBeDefined()
    })

    it('passes each slot to the component it renders as, with the slot props of that component and the loading state (#321)', async () => {
        const ListItem = defineComponent({
            setup(_, { slots }) {
                return () => h('li', [slots.default?.(), slots.append?.({ roles: 3 })])
            },
        })

        renderApp(() =>
            h(
                ModalLink,
                { href: '/users/1/edit', as: ListItem },
                {
                    default: ({ loading }: { loading: boolean }) => h('span', loading ? 'Opening' : 'Ada'),
                    append: ({ loading, roles }: { loading: boolean; roles: number }) => h('small', loading ? 'Wait' : `${roles} roles`),
                },
            ),
        )

        const item = document.querySelector('li')!
        const texts = () => [...item.children].map((child) => child.textContent)
        expect(item.getAttribute('href')).toBe('/users/1/edit')
        expect(texts()).toEqual(['Ada', '3 roles'])

        respondWith(modalPage('EditUser', '/users/1/edit'))
        click(item)
        await nextTick()
        expect(texts()).toEqual(['Opening', 'Wait'])

        await settle()
        expect(byText('Edit user')).toBeDefined()
        expect(texts()).toEqual(['Ada', '3 roles'])
    })

    it('emits blur and focus when a modal opens on its modal and closes again', async () => {
        const events: string[] = []

        renderApp(() => h(ModalLink, { href: '/users/1/edit', onBlur: () => events.push('blur'), onFocus: () => events.push('focus') }, () => 'Edit'))

        respondWith(modalPage('EditUser', '/users/1/edit'))
        click(byText('Edit')!)
        await settle()

        respondWith(modalPage('EditUser', '/users/2/edit'))
        await open('/users/2/edit')
        expect(byText('Edit child')).toBeDefined()

        await stack.modals[1].close()
        await flushPromises()

        expect(events).toEqual(['blur', 'focus'])
    })

    it('passes the result of a closed modal to the close event of the link that opened it, not the one beneath', async () => {
        const received: Record<string, unknown[]> = { page: [], parent: [] }

        components.Parent = defineComponent({
            setup: () => () =>
                h(Modal, null, () => h(ModalLink, { href: '/roles/create', onClose: (event: unknown) => received.parent.push(event) }, () => 'Add role')),
        })
        components.CreateRole = defineComponent({ setup: () => () => h(Modal, null, () => h('p', 'Create role')) })

        renderApp(() => h(ModalLink, { href: '/users/1/edit', onClose: (event: unknown) => received.page.push(event) }, () => 'Edit'))

        respondWith(modalPage('Parent', '/users/1/edit'))
        click(byText('Edit')!)
        await settle()
        respondWith(modalPage('CreateRole', '/roles/create'))
        click(byText('Add role')!)
        await settle()

        const [parent, child] = stack.modals
        await child.resolve({ id: 5 })
        await flushPromises()

        expect(received).toEqual({ page: [], parent: [{ reason: 'programmatic', result: { id: 5 } }] })

        await parent.close('escape')
        expect(received.page).toEqual([{ reason: 'escape', result: undefined }])
    })

    it('opens an instant modal on click, and emits success once its page shows', async () => {
        const events: string[] = []

        renderApp(() => h(ModalLink, { href: '/users/1/edit', instant: true, maxWidth: '2xl', onSuccess: () => events.push('success') }, () => 'Edit'))

        const respond = respondLater()
        click(byText('Edit')!)
        await settle()

        expect(document.querySelector('.im-loading')).not.toBeNull()
        expect(document.querySelector('.im-modal-wrapper')!.className).toContain('sm:max-w-iui-modal-2xl')
        expect(events).toEqual([])

        respond(modalPage('EditUser', '/users/1/edit'))
        await settle()

        expect(document.querySelector('.im-loading')).toBeNull()
        expect(byText('Edit user')).toBeDefined()
        expect(events).toEqual(['success'])
    })
})
