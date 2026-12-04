import { act, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import Deferred from '../src/Deferred'
import Modal from '../src/Modal'
import WhenVisible from '../src/WhenVisible'
import { open, renderApp } from './app'
import { components, modalPage, page, requests, respondWith } from './setup'

const settle = () => act(async () => await new Promise((resolve) => setTimeout(resolve)))

describe('Deferred and WhenVisible in a modal', () => {
    it('Deferred shows its fallback until the modal loaded the deferred props', async () => {
        const fallback = vi.fn(() => <p>Loading roles</p>)

        components.Roles = ({ user, roles }: { user: { name: string }; roles: string[] }) => (
            <Modal>
                <Deferred data={['roles', 'user.name']} fallback={fallback}>
                    {() => (
                        <p>
                            {user.name} is {roles.join(', ')}
                        </p>
                    )}
                </Deferred>
            </Modal>
        )

        renderApp()
        respondWith({ ...modalPage('Roles', '/users/1/roles', { user: { name: 'Ann' } }), deferredProps: { default: ['roles'] } })
        respondWith(page('Roles', '/users/1/roles', { roles: ['admin'] }))
        await open('/users/1/roles')
        await settle()

        expect(fallback).toHaveBeenCalled()
        expect(screen.queryByText('Loading roles')).toBeNull()
        expect(screen.getByText('Ann is admin')).toBeDefined()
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

        components.Permissions = ({ permissions }: { permissions?: string[] }) => (
            <Modal>
                <WhenVisible data="permissions" fallback={<p>Loading permissions</p>}>
                    <p>{permissions?.join(', ')}</p>
                </WhenVisible>
            </Modal>
        )

        renderApp()
        respondWith(modalPage('Permissions', '/users/1/permissions'))
        respondWith(page('Permissions', '/users/1/permissions', { permissions: ['edit', 'delete'] }))
        await open('/users/1/permissions')
        await settle()

        expect(observed).toHaveLength(1)
        expect(screen.getByText('edit, delete')).toBeDefined()
        expect(screen.queryByText('Loading permissions')).toBeNull()
        expect(requests[1].headers).toMatchObject({ 'X-Inertia-Partial-Data': 'permissions' })

        vi.unstubAllGlobals()
    })
})
