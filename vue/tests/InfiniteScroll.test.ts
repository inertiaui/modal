import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'

import type { PageResponse } from '../../common'
import InfiniteScroll from '../src/InfiniteScroll'
import Modal from '../src/Modal'
import { open, renderApp, settle } from './app'
import { components, modalPage, page, requests, respondWith } from './setup'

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

type Action = { fetch: () => void; hasMore: boolean; loading: boolean; failed: boolean }

components.Roles = defineComponent({
    props: { roles: Array, manual: Boolean },
    setup: (props) => () =>
        h(Modal, null, () =>
            h(
                InfiniteScroll,
                { data: 'roles', manual: props.manual, as: 'ul', class: 'roles' },
                {
                    previous: ({ fetch, hasMore, failed }: Action) =>
                        hasMore ? h('button', { onClick: fetch }, failed ? 'Retry previous' : 'Load previous') : null,
                    next: ({ fetch, hasMore, loading, failed }: Action) =>
                        loading ? h('p', 'Loading') : hasMore ? h('button', { onClick: fetch }, failed ? 'Retry next' : 'Load more') : null,
                    default: ({ failed }: Action) => [
                        ...(props.roles as string[]).map((role) => h('li', { key: role }, role)),
                        failed ? h('li', { role: 'status' }, 'Load failed') : null,
                    ],
                },
            ),
        ),
})

const roles = () => [...document.querySelectorAll('.roles li')].map((item) => item.textContent)
const button = (text: string) => [...document.querySelectorAll('button')].find((element) => element.textContent === text)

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
        expect(button('Load more')).toBeUndefined()
    })

    it('loads pages with a button in manual mode, and prepends previous pages', async () => {
        renderApp()
        respondWith({ ...modalPage('Roles', '/users/1/roles?page=2', { roles: ['editor'], manual: true }), scrollProps: scrollProps(2, 1, 3) })
        const modal = await open('/users/1/roles?page=2')
        await settle()

        expect(requests).toHaveLength(1)

        respondWith(rolesPage(3, ['viewer'], 2, null))
        button('Load more')!.click()
        await nextTick()
        expect(document.body.textContent).toContain('Loading')
        await settle()

        respondWith(rolesPage(1, ['admin'], null, 2, true))
        button('Load previous')!.click()
        await settle()

        expect(roles()).toEqual(['admin', 'editor', 'viewer'])
        expect(requests[2].url).toBe('/users/1/roles?page=1')
        expect(requests[2].headers).toMatchObject({ 'X-Inertia-Infinite-Scroll-Merge-Intent': 'prepend' })
        expect(button('Load more')).toBeUndefined()
        expect(button('Load previous')).toBeUndefined()
        expect(modal.url).toBe('/users/1/roles?page=2')
    })

    it.each(['previous', 'next'])('exposes a failed %s load and clears it after retrying', async (side) => {
        renderApp()
        respondWith({ ...modalPage('Roles', '/users/1/roles?page=2', { roles: ['editor'], manual: true }), scrollProps: scrollProps(2, 1, 3) })
        await open('/users/1/roles?page=2')
        await settle()

        // With no response queued, the request fails.
        button(side === 'next' ? 'Load more' : 'Load previous')!.click()
        await settle()

        expect(document.querySelector('[role="status"]')?.textContent).toBe('Load failed')
        expect(button(side === 'next' ? 'Load previous' : 'Load more')).toBeDefined()

        respondWith(side === 'next' ? rolesPage(3, ['viewer'], 2, null) : rolesPage(1, ['admin'], null, 2, true))
        button(`Retry ${side}`)!.click()
        await settle()

        expect(document.querySelector('[role="status"]')).toBeNull()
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
        expect(button('Load more')).toBeDefined()
    })
})
