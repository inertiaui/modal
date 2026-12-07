import { Deferred as InertiaDeferred, WhenVisible as InertiaWhenVisible } from '@inertiajs/vue3'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'

import Deferred from '../src/Deferred'
import Modal from '../src/Modal'
import WhenVisible from '../src/WhenVisible'
import { open, renderApp, settle } from './app'
import { components, modalPage, page, requests, respondWith } from './setup'

describe('Deferred and WhenVisible in a modal', () => {
    it("are Inertia's own components outside a modal", () => {
        const wrapper = renderApp(
            () => h(Deferred, { data: 'roles' }, { fallback: () => h('p', 'Loading roles'), default: () => h('p', 'Roles') }),
            () => h(WhenVisible, { data: 'permissions' }, { fallback: () => h('p', 'Loading permissions'), default: () => h('p', 'Permissions') }),
        )

        expect(wrapper.findComponent(InertiaDeferred).exists()).toBe(true)
        expect(wrapper.findComponent(InertiaWhenVisible).exists()).toBe(true)
        expect(document.body.textContent).toContain('Loading roles')
    })

    it('Deferred shows its fallback until the modal loaded the deferred props', async () => {
        const fallback = vi.fn(() => h('p', 'Loading roles'))

        components.Roles = defineComponent({
            props: { user: Object, roles: Array },
            setup: (props) => () =>
                h(Modal, null, () =>
                    h(
                        Deferred,
                        { data: ['roles', 'user.name'] },
                        { fallback, default: () => h('p', `${props.user!.name} is ${(props.roles as string[]).join(', ')}`) },
                    ),
                ),
        })

        renderApp()
        respondWith({ ...modalPage('Roles', '/users/1/roles', { user: { name: 'Ann' } }), deferredProps: { default: ['roles'] } })
        respondWith(page('Roles', '/users/1/roles', { roles: ['admin'] }))
        await open('/users/1/roles')
        await settle()

        expect(fallback).toHaveBeenCalled()
        expect(document.body.textContent).not.toContain('Loading roles')
        expect(document.body.textContent).toContain('Ann is admin')
        expect(requests[1].headers).toMatchObject({ 'X-Inertia-Partial-Data': 'roles', 'X-Inertia-Partial-Component': 'Roles' })
    })

    it('WhenVisible reloads the modal once its element is visible', async () => {
        const observed: Element[] = []

        vi.stubGlobal(
            'IntersectionObserver',
            class {
                constructor(private callback: IntersectionObserverCallback) {}

                observe(element: Element) {
                    observed.push(element)
                    queueMicrotask(() => this.callback([{ isIntersecting: true, target: element } as never], this as never))
                }

                disconnect() {}
            },
        )

        components.Permissions = defineComponent({
            props: { permissions: Array },
            setup: (props) => () =>
                h(Modal, null, () =>
                    h(
                        WhenVisible,
                        { data: 'permissions' },
                        { fallback: () => h('p', 'Loading permissions'), default: () => h('p', (props.permissions as string[] | undefined)?.join(', ')) },
                    ),
                ),
        })

        renderApp()
        respondWith(modalPage('Permissions', '/users/1/permissions'))
        respondWith(page('Permissions', '/users/1/permissions', { permissions: ['edit', 'delete'] }))
        await open('/users/1/permissions')
        await settle()
        await settle()

        expect(observed).toHaveLength(1)
        expect(document.body.textContent).toContain('edit, delete')
        expect(document.body.textContent).not.toContain('Loading permissions')
        expect(requests[1].headers).toMatchObject({ 'X-Inertia-Partial-Data': 'permissions' })

        vi.unstubAllGlobals()
    })
})
