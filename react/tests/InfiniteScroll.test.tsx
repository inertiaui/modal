import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { PageResponse } from '../../common'
import InfiniteScroll from '../src/InfiniteScroll'
import Modal from '../src/Modal'
import { open, renderApp } from './app'
import { components, modalPage, page, requests, respondWith } from './setup'

const settle = () => act(async () => await new Promise((resolve) => setTimeout(resolve)))

const scrollProps = (currentPage: number, previousPage: number | null, nextPage: number | null) => ({
    roles: { pageName: 'page', currentPage, previousPage, nextPage, reset: false },
})

/**
 * The response to loading a page of roles, which the server merges into the list.
 */
function rolesPage(number: number, roles: string[], previousPage: number | null, nextPage: number | null, prepend = false): PageResponse {
    return {
        ...page('Roles', `/users/1/roles?page=${number}`, { roles }),
        [prepend ? 'prependProps' : 'mergeProps']: ['roles'],
        scrollProps: scrollProps(number, previousPage, nextPage),
    }
}

components.Roles = ({ roles, manual }: { roles: string[]; manual?: boolean }) => (
    <Modal>
        <InfiniteScroll
            data="roles"
            manual={manual}
            as="ul"
            className="roles"
            previous={({ fetch, hasMore, failed }) => hasMore && <button onClick={fetch}>{failed ? 'Retry previous' : 'Load previous'}</button>}
            next={({ fetch, hasMore, loading, failed }) =>
                loading ? <p>Loading</p> : hasMore && <button onClick={fetch}>{failed ? 'Retry next' : 'Load more'}</button>
            }
        >
            {({ failed }) => (
                <>
                    {roles.map((role) => (
                        <li key={role}>{role}</li>
                    ))}
                    {failed && <li role="status">Load failed</li>}
                </>
            )}
        </InfiniteScroll>
    </Modal>
)

const roles = () => [...document.querySelectorAll('.roles li')].map((item) => item.textContent)

describe('InfiniteScroll in a modal', () => {
    let visible: (element: Element) => boolean

    beforeEach(() => {
        visible = () => true

        vi.stubGlobal(
            'IntersectionObserver',
            class {
                constructor(private callback: IntersectionObserverCallback) {}

                observe(element: Element) {
                    queueMicrotask(() => this.callback([{ isIntersecting: visible(element), target: element } as never], this as never))
                }

                disconnect() {}
            },
        )
    })

    afterEach(() => vi.unstubAllGlobals())

    it('loads the next pages through the modal while the end of the list is in view', async () => {
        renderApp()
        respondWith({ ...modalPage('Roles', '/users/1/roles', { roles: ['admin'] }), scrollProps: scrollProps(1, null, 2) })
        respondWith(rolesPage(2, ['editor'], 1, 3))
        respondWith(rolesPage(3, ['viewer'], 2, null))
        const modal = await open('/users/1/roles')

        for (let i = 0; i < 5; i++) {
            await settle()
        }

        expect(roles()).toEqual(['admin', 'editor', 'viewer'])
        expect(requests.slice(1).map((request) => request.url)).toEqual(['/users/1/roles?page=2', '/users/1/roles?page=3'])
        expect(requests[1].headers).toMatchObject({
            'X-Inertia-Partial-Component': 'Roles',
            'X-Inertia-Partial-Data': 'roles',
            'X-Inertia-Infinite-Scroll-Merge-Intent': 'append',
        })
        expect(modal.url).toBe('/users/1/roles')
        expect(screen.queryByText('Load more')).toBeNull()
    })

    it('loads pages with a button in manual mode, and prepends previous pages', async () => {
        renderApp()
        respondWith({ ...modalPage('Roles', '/users/1/roles?page=2', { roles: ['editor'], manual: true }), scrollProps: scrollProps(2, 1, 3) })
        const modal = await open('/users/1/roles?page=2')
        await settle()

        expect(requests).toHaveLength(1)

        respondWith(rolesPage(3, ['viewer'], 2, null))
        fireEvent.click(screen.getByText('Load more'))
        expect(screen.getByText('Loading')).toBeDefined()
        await settle()

        respondWith(rolesPage(1, ['admin'], null, 2, true))
        fireEvent.click(screen.getByText('Load previous'))
        await settle()

        expect(roles()).toEqual(['admin', 'editor', 'viewer'])
        expect(requests[2].url).toBe('/users/1/roles?page=1')
        expect(requests[2].headers).toMatchObject({ 'X-Inertia-Infinite-Scroll-Merge-Intent': 'prepend' })
        expect(screen.queryByText('Load more')).toBeNull()
        expect(screen.queryByText('Load previous')).toBeNull()
        expect(modal.url).toBe('/users/1/roles?page=2')
    })

    it.each(['previous', 'next'])('exposes a failed %s load and clears it after retrying', async (side) => {
        renderApp()
        respondWith({ ...modalPage('Roles', '/users/1/roles?page=2', { roles: ['editor'], manual: true }), scrollProps: scrollProps(2, 1, 3) })
        await open('/users/1/roles?page=2')
        await settle()

        // With no response queued, the request fails.
        fireEvent.click(screen.getByText(side === 'next' ? 'Load more' : 'Load previous'))
        await settle()

        expect(screen.getByRole('status').textContent).toBe('Load failed')
        expect(screen.getByText(side === 'next' ? 'Load previous' : 'Load more')).toBeDefined()

        respondWith(side === 'next' ? rolesPage(3, ['viewer'], 2, null) : rolesPage(1, ['admin'], null, 2, true))
        fireEvent.click(screen.getByText(`Retry ${side}`))
        await settle()

        expect(screen.queryByRole('status')).toBeNull()
        expect(roles()).toEqual(side === 'next' ? ['editor', 'viewer'] : ['admin', 'editor'])
        expect(requests.slice(1).map((request) => request.url)).toEqual(Array(2).fill(`/users/1/roles?page=${side === 'next' ? 3 : 1}`))
    })

    it("doesn't load pages while the end of the list is out of view", async () => {
        visible = () => false

        renderApp()
        respondWith({ ...modalPage('Roles', '/users/1/roles', { roles: ['admin'] }), scrollProps: scrollProps(1, null, 2) })
        await open('/users/1/roles')
        await settle()

        expect(requests).toHaveLength(1)
        expect(screen.getByText('Load more')).toBeDefined()
    })
})
