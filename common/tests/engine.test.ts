import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { PageResponse } from '../types'

type Listener = (event: { detail: Record<string, unknown> }) => void

interface Request {
    url: string
    method: string
    headers: Record<string, string>
}

const page = (component: string, url: string, props: Record<string, unknown> = {}, extra: Partial<PageResponse> = {}): PageResponse => ({
    component,
    url,
    version: 'v1',
    props: { errors: {}, ...props },
    flash: {},
    ...extra,
})

const modalPage = (component: string, url: string, baseUrl: string | null, props: Record<string, unknown> = {}, replace = false): PageResponse =>
    page(component, url, { ...props, _inertiaui_modal: { baseUrl, replace } })

/**
 * A fake router and HTTP client, with a fresh copy of the engine for each test.
 */
async function boot(initialPage: PageResponse) {
    vi.resetModules()

    const listeners = new Map<string, Set<Listener>>()
    const requests: Request[] = []
    const responses: Array<(request: Request) => { status: number; data: unknown; headers: Record<string, string> }> = []

    const router = {
        on: vi.fn((type: string, listener: Listener) => {
            listeners.set(type, (listeners.get(type) ?? new Set()).add(listener))

            return () => listeners.get(type)!.delete(listener)
        }),
        visit: vi.fn(),
        push: vi.fn(),
        replace: vi.fn(),
        resolveComponent: vi.fn(async (name: string) => ({ name })),
    }

    const http = {
        onRequest: vi.fn(() => () => {}),
        getClient: () => ({
            request: vi.fn(async (request: Request) => {
                requests.push(request)
                const respond = responses.shift()

                if (!respond) {
                    throw new Error(`No response for ${request.url}`)
                }

                return respond(request)
            }),
        }),
    }

    const { configureInertia } = await import('../inertia')
    configureInertia({ router, http, progress: { start: vi.fn(), finish: vi.fn() } } as never)

    const engine = await import('../engine')
    const { stack } = await import('../stack')

    engine.install({ initialPage })

    const fire = (type: string, detail: Record<string, unknown>) => listeners.get(type)?.forEach((listener) => listener({ detail }))

    const respondWith = (response: PageResponse, status = 200) =>
        responses.push(() => ({ status, data: JSON.stringify(response), headers: { 'x-inertia': 'true' } }))

    return { engine, stack, router, requests, fire, respondWith }
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('the modal engine', () => {
    beforeEach(() => {
        window.history.replaceState(null, '', '/users')
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    it('opens a modal page from the server on top of the current page', async () => {
        const { engine, stack, requests, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: { id: 1 } }))

        const modal = await engine.visitModal('/users/1/edit')

        expect(requests[0].headers).toMatchObject({
            'X-Inertia': 'true',
            'X-Inertia-Version': 'v1',
            'X-InertiaUI-Modal-Base-Url': '/users',
            'X-InertiaUI-Modal': modal.id,
        })
        expect(modal.props).toEqual({ errors: {}, user: { id: 1 } })
        expect(modal.component).toEqual({ name: 'Users/Edit' })
        expect(stack.modals).toEqual([modal])
        expect(stack.baseUrl).toBe('/users')
    })

    it('renders a response that is not a modal as the main page', async () => {
        const { engine, stack, router, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(page('Auth/Login', '/login'))
        const onError = vi.fn()

        await expect(engine.visitModal('/users/1/edit', { onError })).rejects.toThrow('not a modal')

        expect(router.push).toHaveBeenCalledWith(expect.objectContaining({ component: 'Auth/Login', url: '/login' }))
        expect(onError).toHaveBeenCalledOnce()
        expect(stack.modals).toEqual([])
    })

    it('opens a page rendered for the requested URL as a modal, like Inertia::render() from a modal route', async () => {
        const { engine, stack, router, respondWith } = await boot(page('Users/Index', '/users'))
        // Laravel sorts the query string of page.url
        respondWith(page('Roles/Create', '/roles/create?a=1&b=two%20words', { name: 'Admin' }))
        respondWith(page('Roles/Create', '/roles/create?a=1&b=two%20words', { name: 'Editor' }))

        const modal = await engine.visitModal('/roles/create?b=two+words&a=1')
        await modal.reload()

        expect(router.push).not.toHaveBeenCalled()
        expect(stack.modals).toEqual([modal])
        expect(modal.isOpen).toBe(true)
        expect(modal.props.name).toBe('Editor')
        expect(stack.baseUrl).toBe('/users')
    })

    it('replaces the top modal when the server or the visit asks to', async () => {
        const { engine, stack, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Wizard/One', '/wizard/1', '/users'))
        respondWith(modalPage('Wizard/Two', '/wizard/2', '/users', {}, true))
        const reasons: string[] = []

        const first = await engine.visitModal('/wizard/1', { beforeClose: ({ reason }) => void reasons.push(reason) })
        const second = await engine.visitModal('/wizard/2')

        expect(first.state).toBe('closed')
        expect(reasons).toEqual(['replace'])
        expect(stack.modals).toEqual([second])
    })

    it('closes the top modal, or all of them, as the flash data of a response asks', async () => {
        const { engine, stack, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        respondWith(modalPage('Roles/Edit', '/roles/1/edit', '/users'))
        respondWith(modalPage('Roles/Edit', '/roles/2/edit', '/users'))

        const first = await engine.visitModal('/users/1/edit')
        await engine.visitModal('/roles/1/edit')

        fire('flash', { flash: { _inertiaui_modal_close: 'top' } })
        expect(stack.modals).toEqual([first])

        await engine.visitModal('/roles/2/edit')
        fire('flash', { flash: { _inertiaui_modal_close: 'all' } })
        expect(stack.modals).toEqual([])
    })

    it('keeps the modals when a visit lands back on the page beneath them, and closes them when it leaves', async () => {
        const { engine, stack, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        const modal = await engine.visitModal('/users/1/edit')
        const reasons: string[] = []
        modal.onBeforeClose(({ reason }) => void reasons.push(reason))

        const backToBase = { id: 'a', url: new URL('http://localhost/users/1'), async: false, replace: false, preserveUrl: false, completed: true }
        fire('before', { visit: backToBase })
        fire('error', { page: page('Users/Index', '/users', { errors: { name: 'Required' } }) })
        fire('finish', { visit: backToBase })

        expect(modal.isOpen).toBe(true)

        const elsewhere = { id: 'b', url: new URL('http://localhost/roles'), async: false, replace: false, preserveUrl: false, completed: true }
        fire('before', { visit: elsewhere })
        fire('success', { page: page('Roles/Index', '/roles') })
        fire('finish', { visit: elsewhere })

        expect(stack.modals).toEqual([])
        expect(reasons).toEqual(['navigation'])
    })

    it('refreshes a modal when a visit from it lands on its own URL, and gives the page beneath the fresh shared props', async () => {
        const { engine, stack, router, fire, respondWith } = await boot(
            page('Users/Index', '/users', { users: ['Ann'], flash: {} }, { sharedProps: ['errors', 'flash'] }),
        )
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        const modal = await engine.visitModal('/users/1/edit', { navigate: true })

        const submit = { id: 'a', url: new URL('http://localhost/users/1?redirect=edit'), async: false, replace: false, preserveUrl: false, completed: true }
        const landed = { ...modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Bob', flash: { message: 'Saved' } }), sharedProps: ['errors', 'flash'] }
        fire('before', { visit: submit })
        fire('success', { page: landed })
        fire('finish', { visit: submit })
        await flush()

        expect(stack.modals).toEqual([modal])
        expect(modal.props.user).toBe('Bob')
        expect(router.replace).toHaveBeenLastCalledWith(
            expect.objectContaining({
                component: 'Users/Index',
                url: '/users/1/edit',
                props: { errors: {}, users: ['Ann'], flash: { message: 'Saved' } },
            }),
        )
    })

    it('gives a navigate modal a history entry, and goes back over it when it closes', async () => {
        const { engine, router, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        const go = vi.spyOn(window.history, 'go').mockImplementation(() => {})

        const modal = await engine.visitModal('/users/1/edit', { navigate: true })
        await flush()

        expect(router.push).toHaveBeenCalledOnce()
        const pushed = router.push.mock.calls[0][0]
        expect(pushed.url).toBe('/users/1/edit')
        expect(pushed.rememberedState._inertiaui_modal).toMatchObject({ baseUrl: '/users', modals: [{ id: modal.id, pushed: true }] })

        modal.close()
        await flush()

        expect(go).toHaveBeenCalledWith(-1)
        expect(router.replace).not.toHaveBeenCalled()
    })

    it('leaves the elements of a modal config out of its history entry, which the browser cannot clone', async () => {
        const { engine, router, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))

        await engine.visitModal('/users/1/edit', {
            navigate: true,
            config: { slideover: true, finalFocus: document.body, initialFocus: '#email', portal: document.body },
        })
        await flush()

        const [snapshot] = router.push.mock.calls[0][0].rememberedState._inertiaui_modal.modals
        expect(snapshot.config).toEqual({ slideover: true, initialFocus: '#email' })
        expect(() => structuredClone(snapshot)).not.toThrow()
    })

    it('sends reloads of the page beneath a modal URL to the base URL, without changing the URL', async () => {
        const { engine, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        await engine.visitModal('/users/1/edit', { navigate: true })
        await flush()

        // The router now shows the modal URL for the page beneath it
        fire('clientVisit', { page: page('Users/Index', '/users/1/edit') })

        const reload = { id: 'r', url: new URL('http://localhost/users/1/edit'), async: true, replace: false, preserveUrl: false }
        fire('before', { visit: reload })

        expect(reload.url.pathname).toBe('/users')
        expect(reload.preserveUrl).toBe(true)
    })

    it('opens the modal of a direct visit, then loads the page beneath it with the modal URL kept', async () => {
        const direct = modalPage('Users/Edit', '/users/1/edit', '/users', { user: { id: 1 } })
        const { stack, router, fire } = await boot(direct)

        fire('navigate', { page: direct, type: 'initial' })
        await flush()

        expect(stack.modals.map((modal) => modal.page!.component)).toEqual(['Users/Edit'])
        expect(router.visit).toHaveBeenCalledWith('/users', expect.objectContaining({ replace: true, preserveUrl: true }))

        // The router renders the base page with the modal URL
        const base = page('Users/Index', '/users/1/edit')
        fire('success', { page: base })
        router.visit.mock.calls[0][1].onSuccess(base)

        expect(router.replace).toHaveBeenCalledOnce()
        const replaced = router.replace.mock.calls[0][0]
        expect(replaced.url).toBe('/users/1/edit')
        expect(replaced.rememberedState._inertiaui_modal).toMatchObject({ baseUrl: '/users', modals: [{ pushed: false }] })
    })

    it('leaves a closed modal of a direct visit closed when a visit renders no page, such as an error page', async () => {
        const direct = modalPage('Standalone', '/standalone', null)
        const { stack, fire } = await boot(direct)

        fire('navigate', { page: direct, type: 'initial' })
        await flush()
        stack.modals[0].close()
        await flush()

        // Inertia completes the visit, but shows the error page in a dialog and keeps the current page
        const failed = { id: 'f', url: new URL('http://localhost/'), async: false, replace: true, preserveUrl: false, completed: true }
        fire('before', { visit: failed })
        fire('finish', { visit: failed })
        await flush()

        expect(stack.modals).toEqual([])
    })

    it('opens a modal route that is the base URL of a direct visit beneath it', async () => {
        const direct = modalPage('Roles/Edit', '/users/1/roles/2', '/users/1')
        const { stack, router, fire } = await boot(direct)

        fire('navigate', { page: direct, type: 'initial' })
        await flush()

        // The base URL is a modal route too, with the users index as its own base
        router.visit.mock.calls[0][1].onSuccess(modalPage('Users/Show', '/users/1/roles/2', '/users'))
        await flush()

        expect(stack.modals.map((modal) => [modal.page!.component, modal.url])).toEqual([
            ['Users/Show', '/users/1'],
            ['Roles/Edit', '/users/1/roles/2'],
        ])
        expect(router.visit).toHaveBeenLastCalledWith('/users', expect.objectContaining({ preserveUrl: true }))
    })

    it('reloads the props of a modal from its own URL and merges them', async () => {
        const { engine, stack, requests, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann', roles: [1] }))
        // A partial reload only returns the props it asked for, without the modal marker
        respondWith({ ...page('Users/Edit', '/users/1/edit', { roles: [2] }), mergeProps: ['roles'] })
        const modal = await engine.visitModal('/users/1/edit')

        await modal.reload({ only: ['roles'] })

        expect(requests[1].url).toBe('/users/1/edit')
        expect(requests[1].headers).toMatchObject({
            'X-Inertia-Partial-Component': 'Users/Edit',
            'X-Inertia-Partial-Data': 'roles',
            'X-InertiaUI-Modal': modal.id,
        })
        expect(modal.props).toMatchObject({ user: 'Ann', roles: [1, 2] })
        expect(stack.modals).toEqual([modal])
    })

    it('merges partial reloads that run at the same time, such as deferred groups', async () => {
        const { engine, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        const modal = await engine.visitModal('/users/1/edit')

        respondWith(page('Users/Edit', '/users/1/edit', { roles: [1] }))
        respondWith(page('Users/Edit', '/users/1/edit', { teams: [2] }))
        await Promise.all([modal.reload({ only: ['roles'] }), modal.reload({ only: ['teams'] })])

        expect(modal.props).toMatchObject({ user: 'Ann', roles: [1], teams: [2] })
    })

    it('keeps the URL of a modal on a reload with preserveUrl, such as loading the next page of a list', async () => {
        const { engine, requests, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Roles', '/users/1/roles', '/users', { roles: [1] }))
        const modal = await engine.visitModal('/users/1/roles')

        respondWith({ ...page('Users/Roles', '/users/1/roles?page=2', { roles: [2] }), mergeProps: ['roles'] })
        await modal.reload({ only: ['roles'], data: { page: 2 }, preserveUrl: true })

        expect(requests[1].url).toBe('/users/1/roles?page=2')
        expect(modal.url).toBe('/users/1/roles')
        expect(modal.props).toMatchObject({ roles: [1, 2] })

        respondWith({ ...page('Users/Roles', '/users/1/roles?page=3', { roles: [3] }), mergeProps: ['roles'] })
        await modal.reload({ only: ['roles'], data: { page: 3 } })

        expect(modal.url).toBe('/users/1/roles?page=3')
    })

    it('opens a prefetched modal without a request, and flushes it by tag', async () => {
        const { engine, stack, requests, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))

        await engine.prefetch('/users/1/edit', { cacheTags: 'users' })
        await engine.prefetch('/users/1/edit')
        const modal = await engine.visitModal('/users/1/edit')

        expect(requests).toHaveLength(1)
        expect(stack.modals).toEqual([modal])

        fire('finish', { visit: { id: 'save', async: false, completed: true, invalidateCacheTags: ['users'] } })
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        await engine.visitModal('/users/1/edit')

        expect(requests).toHaveLength(2)
    })

    it('opens a stale prefetched modal at once and refreshes its props', async () => {
        const { engine, requests, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { name: 'Old' }))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { name: 'New' }))

        await engine.prefetch('/users/1/edit', { cacheFor: [0, '1m'] })
        await new Promise((resolve) => setTimeout(resolve, 5))
        const modal = await engine.visitModal('/users/1/edit')

        expect(modal.props.name).toBe('Old')
        await flush()
        expect(requests).toHaveLength(2)
        expect(modal.props.name).toBe('New')
    })

    it('refuses to open modals before it is set up', async () => {
        vi.resetModules()
        const engine = await import('../engine')

        await expect(engine.visitModal('/users/1/edit')).rejects.toThrow('not set up')
    })

    it('opens a registered local modal with its props', async () => {
        const { engine, stack } = await boot(page('Users/Index', '/users'))
        const unregister = stack.registerLocalModal('confirm')

        const modal = await engine.visitModal('#confirm', { props: { title: 'Sure?' } })

        expect(modal.name).toBe('confirm')
        expect(modal.props).toEqual({ title: 'Sure?' })

        unregister()
        await expect(engine.visitModal('#confirm')).rejects.toThrow('has not been registered')
    })
})
