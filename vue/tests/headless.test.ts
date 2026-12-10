import { App } from '@inertiajs/vue3'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, type Component } from 'vue'

import { configureInertia, stack } from '../../common'
import type { HeadlessModalSlotProps } from '../src/context'
import { alert, confirm, HeadlessModal, ModalLink, ModalRoot, putConfig, visitModal } from '../src/headless'
import { settle } from './app'
import { components, fakeInertia, modalPage, page, requests, respondLater } from './setup'

// The entry connects Inertia's own router, so put the fake one back
configureInertia(fakeInertia as never)

/**
 * The dialog of a custom UI, which shows whether its modal is still loading.
 */
const MyModal = defineComponent({
    setup:
        (_, { slots }) =>
        () =>
            h(HeadlessModal, null, {
                default: ({ isOpen, loading }: HeadlessModalSlotProps) => isOpen && h('div', { class: 'my-modal', 'data-loading': loading }, slots.default?.()),
            }),
})

components.EditUser = defineComponent({ setup: () => () => h(MyModal, null, () => 'Edit user') })

const Users = defineComponent({ render: () => h('h1', 'Users') })

const app = (initialPage = page('Users', '/users')) =>
    h(App as Component, { initialPage, initialComponent: Users, resolveComponent: (name: string) => components[name] ?? Users })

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
        mount(() => [h(ModalRoot, null, () => app()), h(ModalLink, { href: '/users/1/edit', confirm: 'Edit Ann?' }, () => 'Edit Ann')], {
            attachTo: document.body,
        })

        expect(await confirm({ title: 'Delete Ann?', description: 'Her posts go too.' })).toBe(false)
        expect(await alert('Ann was deleted.')).toBeUndefined()

        document.querySelector('a')!.click()
        await settle()

        expect(windowConfirm.mock.calls).toEqual([['Delete Ann?\n\nHer posts go too.'], ['Edit Ann?']])
        expect(windowAlert.mock.calls).toEqual([['Ann was deleted.']])
        expect(requests).toEqual([])

        putConfig('alertDialog', defineComponent({ props: ['title'], setup: (props) => () => h(MyModal, null, () => props.title) }))
        confirm('Delete Ann?')
        await settle()

        expect(myModals()).toEqual(['Delete Ann? (false)'])
        expect(windowConfirm).toHaveBeenCalledTimes(2)
    })

    it('opens an instant modal once its page arrives, until the loading config or slot gives it a loading panel', async () => {
        const wrapper = mount(() => h(ModalRoot, null, () => app()), { attachTo: document.body })
        const respond = respondLater()

        const visit = visitModal('/users/1/edit', { instant: true })
        await settle()

        expect(stack.modals).toEqual([])

        respond(modalPage('EditUser', '/users/1/edit'))
        await visit
        await settle()

        expect(myModals()).toEqual(['Edit user (false)'])

        putConfig('loading', defineComponent({ setup: () => () => h(MyModal, null, () => 'Fetching the user') }))
        respondLater()
        visitModal('/users/2/edit', { instant: true })
        await settle()

        expect(myModals()).toEqual(['Edit user (false)', 'Fetching the user (true)'])
        wrapper.unmount()

        // The loading slot is the loading panel itself, with its own HeadlessModal
        mount(() => h(ModalRoot, null, { default: () => app(), loading: () => h(MyModal, null, () => 'From the slot') }), { attachTo: document.body })
        await settle()

        expect(myModals()).toEqual(['Edit user (false)', 'From the slot (true)'])
        expect(document.querySelector('.im-modal-content')).toBeNull()
    })

    it('renders the skeleton without the styles of the theme, and no backdrop', async () => {
        mount(() => h(ModalRoot, null, () => app(modalPage('EditUser', '/users/1/edit'))), { attachTo: document.body })
        await settle()

        expect(document.querySelector('.im-skeleton')!.outerHTML).toBe('<div class="im-skeleton"></div>')
        expect(document.querySelector('.im-backdrop')).toBeNull()
    })
})
