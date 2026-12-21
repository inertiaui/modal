import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { InstallOptions } from '../engine'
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
 * Removes the window listeners of the engines that earlier tests installed.
 */
const cleanups: Array<() => void> = []

/**
 * A fake router and HTTP client, with a fresh copy of the engine for each test.
 */
async function boot(initialPage: PageResponse, options: Omit<InstallOptions, 'initialPage'> = {}) {
    vi.resetModules()

    const listeners = new Map<string, Set<Listener>>()
    const requests: Request[] = []
    type Response = { status: number; data: unknown; headers: Record<string, string> }
    const responses: Array<(request: Request) => Response | Promise<Response>> = []

    const router = {
        on: vi.fn((type: string, listener: Listener) => {
            listeners.set(type, (listeners.get(type) ?? new Set()).add(listener))

            return () => listeners.get(type)!.delete(listener)
        }),
        visit: vi.fn(),
        reload: vi.fn(),
        // Like the router, which calls onSuccess and onFinish once it rendered the page
        push: vi.fn((params?: { onSuccess?: () => void; onFinish?: () => void }) =>
            queueMicrotask(() => {
                params?.onSuccess?.()
                params?.onFinish?.()
            }),
        ),
        replace: vi.fn((params?: { onSuccess?: () => void; onFinish?: () => void }) =>
            queueMicrotask(() => {
                params?.onSuccess?.()
                params?.onFinish?.()
            }),
        ),
        resolveComponent: vi.fn(async (name: string) => ({ name })),
        decryptHistory: vi.fn(),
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

    const addEventListener = window.addEventListener.bind(window)
    const added: Array<Parameters<typeof window.addEventListener>> = []
    const spy = vi.spyOn(window, 'addEventListener').mockImplementation((...args: Parameters<typeof window.addEventListener>) => {
        added.push(args)
        addEventListener(...args)
    })

    engine.install({ initialPage, ...options })
    spy.mockRestore()
    cleanups.push(() => added.forEach((args) => window.removeEventListener(...args)))

    // Returns what the listeners return, as the router cancels a visit when its before listener returns false
    const fire = (type: string, detail: Record<string, unknown>) => [...(listeners.get(type) ?? [])].map((listener) => listener({ detail }))

    const respondWith = (response: PageResponse, status = 200) =>
        responses.push(() => ({ status, data: JSON.stringify(response), headers: { 'x-inertia': 'true' } }))

    /**
     * Answer the next request once the test calls the returned function.
     */
    const respondLater = () => {
        let answer: (response: PageResponse, status?: number, headers?: Record<string, string>) => void = () => {}
        responses.push(
            () =>
                new Promise<Response>((resolve) => {
                    answer = (response, status = 200, headers = {}) =>
                        resolve({ status, data: JSON.stringify(response), headers: { 'x-inertia': 'true', ...headers } })
                }),
        )

        return (response: PageResponse, status?: number, headers?: Record<string, string>) => answer(response, status, headers)
    }

    return { engine, stack, router, requests, fire, respondWith, respondLater }
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('the modal engine', () => {
    beforeEach(() => {
        ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(`${location.origin}/users`)
    })

    afterEach(() => {
        vi.restoreAllMocks()
        // So the engines of earlier tests leave the popstate events of later ones alone
        cleanups.splice(0).forEach((cleanup) => cleanup())
        // So a full page visit that a test stubbed leaves nothing behind for the page that later tests land on
        sessionStorage.clear()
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

        // Such as a form that fails validation and redirects back
        const backToBase = {
            id: 'a',
            url: new URL('http://localhost/users/1'),
            method: 'put',
            async: false,
            replace: false,
            preserveUrl: false,
            completed: true,
        }
        fire('before', { visit: backToBase })
        fire('error', { page: page('Users/Index', '/users', { errors: { name: 'Required' } }) })
        fire('finish', { visit: backToBase })

        expect(modal.isOpen).toBe(true)

        const elsewhere = { id: 'b', url: new URL('http://localhost/roles'), method: 'get', async: false, replace: false, preserveUrl: false, completed: true }
        fire('before', { visit: elsewhere })
        fire('success', { page: page('Roles/Index', '/roles') })
        fire('finish', { visit: elsewhere })

        expect(stack.modals).toEqual([])
        // Asked when the visit starts, then closed once it lands
        expect(reasons).toEqual(['navigation', 'navigation'])
    })

    it('refreshes a modal and its deferred props when a visit from it lands on its own URL, and gives the page beneath the fresh shared props', async () => {
        const { engine, stack, router, requests, fire, respondWith } = await boot(
            page('Users/Index', '/users', { users: ['Ann'], flash: {} }, { sharedProps: ['errors', 'flash'] }),
        )
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        const modal = await engine.visitModal('/users/1/edit', { navigate: true })

        const submit = {
            id: 'a',
            url: new URL('http://localhost/users/1?redirect=edit'),
            method: 'put',
            async: false,
            replace: false,
            preserveUrl: false,
            completed: true,
        }
        const landed = {
            ...modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Bob', flash: { message: 'Saved' } }),
            sharedProps: ['errors', 'flash'],
            deferredProps: { default: ['roles'] },
        }
        respondWith(page('Users/Edit', '/users/1/edit', { roles: [1] }))
        fire('before', { visit: submit })
        fire('success', { page: landed })
        fire('finish', { visit: submit })
        await flush()

        expect(stack.modals).toEqual([modal])
        expect(requests[1].headers).toMatchObject({ 'X-Inertia-Partial-Data': 'roles' })
        expect(modal.props).toMatchObject({ user: 'Bob', roles: [1] })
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

    it('opens no modals for an entry that a visit from a navigate modal replaced', async () => {
        const { engine, stack, router, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        const go = vi.spyOn(window.history, 'go').mockImplementation(() => {})

        const modal = await engine.visitModal('/users/1/edit', { navigate: true })
        await flush()

        // The form of the modal saved and landed on the page beneath, and the router carried the modal over to its entry
        const snapshot = { baseUrl: '/users', modals: [{ id: modal.id, pushed: true, page: modal.page, config: {} }] }
        const landed = page('Users/Index', '/users', {}, { rememberedState: { _inertiaui_modal: snapshot } })
        fire('navigate', { page: landed, type: 'visit' })

        modal.close()
        await flush()

        expect(go).toHaveBeenCalledWith(-1)
        expect(router.replace).not.toHaveBeenCalled()

        // The step back reaches the entry of the page beneath, then Forward returns to the replaced entry
        window.dispatchEvent(new PopStateEvent('popstate', { state: { page: page('Users/Index', '/users') } }))
        window.dispatchEvent(new PopStateEvent('popstate', { state: { page: landed } }))
        fire('navigate', { page: landed, type: 'history' })
        await flush()

        expect(stack.hasOpenModals()).toBe(false)
    })

    it('keeps a modal that replaced a navigate modal open when going back over the history entry of the replaced one', async () => {
        const { engine, stack, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Wizard/Two', '/wizard/2', '/users'))
        respondWith(modalPage('Wizard/One', '/wizard/1', '/users'))
        const go = vi.spyOn(window.history, 'go').mockImplementation(() => {})

        await engine.visitModal('/wizard/2', { navigate: true })
        await flush()
        const first = await engine.visitModal('/wizard/1', { replace: true })
        await flush()

        expect(go).toHaveBeenCalledWith(-1)
        window.dispatchEvent(new PopStateEvent('popstate', { state: { page: page('Users/Index', '/users') } }))
        await flush()

        expect(first.isOpen).toBe(true)
        expect(stack.modals).toEqual([first])
    })

    describe('with encrypted history', () => {
        /**
         * Go to the history entry at the URL, as Back and Forward do, with the page the router decrypts it to.
         * Returns a listener in place of the router's own, which tells whether the router got to restore the entry.
         */
        function goTo({ router }: Awaited<ReturnType<typeof boot>>, url: string, entry?: PageResponse | Promise<PageResponse>) {
            const restores = vi.fn()
            window.addEventListener('popstate', restores)
            cleanups.push(() => window.removeEventListener('popstate', restores))
            ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(`${location.origin}${url}`)

            if (entry) {
                router.decryptHistory.mockImplementationOnce(async () => entry)
            }

            window.dispatchEvent(new PopStateEvent('popstate', { state: { page: new ArrayBuffer(8) } }))

            return restores
        }

        /**
         * The page the router decrypts the history entry of a navigate modal to, from what the engine pushed for it.
         */
        const entryOf = ({ router }: Awaited<ReturnType<typeof boot>>, push: number) =>
            page('Users/Index', router.push.mock.calls[push][0].url, {}, { rememberedState: router.push.mock.calls[push][0].rememberedState })

        it('opens the modal of an entry again on Forward, over the page beneath, which the router does not render again', async () => {
            const app = await boot(page('Users/Index', '/users'))
            const { engine, stack, router, respondWith } = app
            respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
            const modal = await engine.visitModal('/users/1/edit', { navigate: true })
            await flush()

            // Back to the page beneath closes the modal without reading the entry
            expect(goTo(app, '/users')).not.toHaveBeenCalled()
            await flush()
            expect(stack.modals).toEqual([])

            const restores = goTo(app, '/users/1/edit', entryOf(app, 0))
            await flush()

            expect(restores).not.toHaveBeenCalled()
            expect(stack.modals.map((open) => [open.id, open.isOpen])).toEqual([[modal.id, true]])
            expect(router.replace).toHaveBeenLastCalledWith(expect.objectContaining({ url: '/users/1/edit', preserveState: true }))
        })

        it('closes only the top modal on Back to the entry of the modal beneath it, and asks only its guard', async () => {
            const app = await boot(page('Users/Index', '/users'))
            const { engine, stack, router, respondWith } = app
            respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
            respondWith(modalPage('Users/Roles', '/users/1/roles', '/users'))
            const first = await engine.visitModal('/users/1/edit', { navigate: true })
            await flush()
            const second = await engine.visitModal('/users/1/roles', { navigate: true })
            await flush()
            const { putConfig } = await import('../config')
            const confirm = vi.fn(() => true)
            putConfig('confirm', confirm)
            first.guard(() => true, 'Discard the user?')
            second.guard(() => true, 'Discard the roles?')

            const restores = goTo(app, '/users/1/edit', entryOf(app, 0))
            await flush()

            expect(restores).not.toHaveBeenCalled()
            expect(confirm.mock.calls.map(([message]) => message)).toEqual(['Discard the roles?'])
            expect(stack.modals).toEqual([first])
            expect(first.isOpen).toBe(true)
            expect(router.replace).toHaveBeenLastCalledWith(expect.objectContaining({ url: '/users/1/edit', preserveState: true }))
        })

        it('asks the guards of the modals that close before the router decrypts the entry, which it leaves alone when they stay open', async () => {
            const app = await boot(page('Users/Index', '/users'))
            const { engine, stack, router, respondWith } = app
            respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
            respondWith(modalPage('Users/Roles', '/users/1/roles', '/users'))
            const first = await engine.visitModal('/users/1/edit', { navigate: true })
            await flush()
            const second = await engine.visitModal('/users/1/roles', { navigate: true })
            await flush()
            const { putConfig } = await import('../config')
            const confirm = vi.fn(() => false)
            putConfig('confirm', confirm)
            second.guard(() => true, 'Discard the roles?')
            const go = vi.spyOn(window.history, 'go').mockImplementation(() => {})

            // Decrypting makes it the router's current entry, which router.restore() reads from
            const restores = goTo(app, '/users/1/edit', entryOf(app, 0))
            await flush()

            expect(confirm.mock.calls.map(([message]) => message)).toEqual(['Discard the roles?'])
            expect(router.decryptHistory).not.toHaveBeenCalled()
            expect(go).toHaveBeenCalledWith(1)
            expect(restores).not.toHaveBeenCalled()
            expect(stack.modals).toEqual([first, second])
        })

        it('leaves the entry of another page to the router without decrypting it', async () => {
            const app = await boot(page('Users/Index', '/users'))
            const { engine, router, fire, respondWith } = app
            respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
            await engine.visitModal('/users/1/edit', { navigate: true })
            await flush()
            goTo(app, '/users')
            await flush()

            expect(goTo(app, '/roles')).toHaveBeenCalledOnce()

            // The same modal URL over another page beneath, such as an edit modal opened from a dashboard
            fire('navigate', { page: page('Dashboard', '/dashboard'), type: 'visit' })
            expect(goTo(app, '/users/1/edit')).toHaveBeenCalledOnce()

            expect(router.decryptHistory).not.toHaveBeenCalled()
        })

        it('loads the entry of a navigate modal again when the router cannot decrypt it, or it holds another page', async () => {
            const app = await boot(page('Users/Index', '/users'))
            const { engine, router, respondWith } = app
            respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
            await engine.visitModal('/users/1/edit', { navigate: true })
            await flush()
            goTo(app, '/users')
            await flush()
            const reload = [`${location.origin}/users/1/edit`, { preserveState: true, preserveScroll: true, replace: true }]

            // Such as after the history was cleared
            const failing = goTo(app, '/users/1/edit', Promise.reject(new Error('Unable to decrypt history')))
            await flush()
            expect(failing).not.toHaveBeenCalled()
            expect(router.visit).toHaveBeenLastCalledWith(...reload)

            const another = goTo(app, '/users/1/edit', page('Users/Show', '/users/1/edit'))
            await flush()
            expect(another).not.toHaveBeenCalled()
            expect(router.visit).toHaveBeenCalledTimes(2)
            expect(router.visit).toHaveBeenLastCalledWith(...reload)
        })

        it('drops an entry that the user went on from while the router decrypted it', async () => {
            const app = await boot(page('Users/Index', '/users'))
            const { engine, stack, router, respondWith } = app
            respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
            respondWith(modalPage('Users/Roles', '/users/1/roles', '/users'))
            await engine.visitModal('/users/1/edit', { navigate: true })
            await flush()
            await engine.visitModal('/users/1/roles', { navigate: true })
            await flush()
            let decrypted: (page: PageResponse) => void = () => {}

            // Back twice in a row, where the second step reaches the page beneath before the first entry is decrypted
            goTo(app, '/users/1/edit', new Promise<PageResponse>((resolve) => (decrypted = resolve)))
            goTo(app, '/users')
            decrypted(entryOf(app, 0))
            await flush()

            expect(stack.modals).toEqual([])
            expect(router.replace).toHaveBeenCalledOnce()
            expect(router.replace).toHaveBeenLastCalledWith(expect.objectContaining({ url: '/users' }))
        })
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

        const reload = { id: 'r', url: new URL('http://localhost/users/1/edit'), method: 'get', async: true, replace: false, preserveUrl: false }
        fire('before', { visit: reload })

        expect(reload.url.pathname).toBe('/users')
        expect(reload.preserveUrl).toBe(true)
    })

    it('holds a reload from the close event of a navigate modal until the browser went back over its entry, then reloads the page beneath', async () => {
        const { engine, router, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        const go = vi.spyOn(window.history, 'go').mockImplementation(() => {})
        // Like router.reload() from the close event, which reloads the URL the address bar shows
        const reload = {
            id: 'r',
            url: new URL('http://localhost/users/1/edit'),
            method: 'get',
            async: true,
            replace: false,
            preserveUrl: false,
            only: ['invoices'],
        }
        let made: unknown[] = []

        const modal = await engine.visitModal('/users/1/edit', { navigate: true, onClose: () => (made = fire('before', { visit: reload })) })
        await flush()
        // The router shows the entry it pushed for the modal
        const pushed = router.push.mock.calls[0][0]
        fire('clientVisit', { page: page('Users/Index', pushed.url, {}, { rememberedState: pushed.rememberedState }) })

        modal.close()
        await flush()

        expect(made).toEqual([false])
        expect(go).toHaveBeenCalledWith(-1)
        expect(router.visit).not.toHaveBeenCalled()

        window.dispatchEvent(new PopStateEvent('popstate', { state: { page: page('Users/Index', '/users') } }))

        // Once the router shows the entry of the page beneath, which keeps Inertia from dropping the response
        expect(router.visit).not.toHaveBeenCalled()
        await flush()

        expect(router.visit).toHaveBeenCalledOnce()
        const [url, options] = router.visit.mock.calls[0]
        expect(url.pathname).toBe('/users')
        expect(options).toMatchObject({ async: true, preserveUrl: false, only: ['invoices'] })
    })

    it('holds a reload from the close event of a navigate modal that Back closed until the router shows the page beneath', async () => {
        const { engine, router, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))

        await engine.visitModal('/users/1/edit', { navigate: true })
        await flush()
        const pushed = router.push.mock.calls[0][0]
        fire('clientVisit', { page: page('Users/Index', pushed.url, {}, { rememberedState: pushed.rememberedState }) })

        let showBeneath = () => {}
        router.replace.mockImplementation((params?: { onFinish?: () => void }) => (showBeneath = () => params?.onFinish?.()))
        ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(`${location.origin}/users`)
        window.dispatchEvent(new PopStateEvent('popstate', { state: { page: page('Users/Index', '/users') } }))
        await flush()

        // Like router.reload({ data: { page: 2 } }) from the close event, which reloads the URL the browser went back to
        // with the data in its query string
        const reload = { id: 'r', url: new URL('http://localhost/users?page=2'), method: 'get', async: true, replace: false, preserveUrl: false }

        expect(fire('before', { visit: reload })).toEqual([false])
        expect(router.visit).not.toHaveBeenCalled()

        showBeneath()

        expect(router.visit).toHaveBeenCalledOnce()
        expect(router.visit.mock.calls[0][0].href).toBe('http://localhost/users?page=2')
        expect(router.visit.mock.calls[0][1]).toMatchObject({ async: true, preserveUrl: false })
    })

    it('holds a reload from the close event of a navigate modal until the router shows the entry of the last of two Backs', async () => {
        const { engine, router, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        respondWith(modalPage('Users/Roles', '/users/1/roles', '/users'))
        const setUrl = (url: string) => (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(`${location.origin}${url}`)

        await engine.visitModal('/users/1/edit', { navigate: true })
        await flush()
        const first = router.push.mock.calls[0][0]
        const firstEntry = page('Users/Index', first.url, {}, { rememberedState: first.rememberedState })
        fire('clientVisit', { page: firstEntry })

        await engine.visitModal('/users/1/roles', { navigate: true })
        await flush()
        const second = router.push.mock.calls[1][0]
        fire('clientVisit', { page: page('Users/Index', second.url, {}, { rememberedState: second.rememberedState }) })

        const replaces: Array<{ url: string; onFinish: () => void }> = []
        router.replace.mockImplementation((params: { url: string; onFinish: () => void }) => replaces.push(params))

        // Back to the first modal, whose close event of the second modal reloads, then Back again
        // before the router shows the first modal's entry
        setUrl('/users/1/edit')
        window.dispatchEvent(new PopStateEvent('popstate', { state: { page: firstEntry } }))
        const reload = { id: 'r', url: new URL('http://localhost/users/1/edit'), method: 'get', async: true, replace: false, preserveUrl: false }
        expect(fire('before', { visit: reload })).toEqual([false])

        setUrl('/users')
        window.dispatchEvent(new PopStateEvent('popstate', { state: { page: page('Users/Index', '/users') } }))
        expect(replaces).toHaveLength(2)

        fire('clientVisit', { page: page('Users/Index', replaces[0].url) })
        replaces[0].onFinish()
        expect(router.visit).not.toHaveBeenCalled()

        fire('clientVisit', { page: page('Users/Index', replaces[1].url) })
        replaces[1].onFinish()
        expect(router.visit).toHaveBeenCalledOnce()
        expect(router.visit.mock.calls[0][0].pathname).toBe('/users')
    })

    it('makes a held reload once the history is in step without going back, such as for a navigate modal that another one replaced', async () => {
        const { engine, router, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        respondWith(modalPage('Users/Edit', '/users/2/edit', '/users'))
        const go = vi.spyOn(window.history, 'go').mockImplementation(() => {})
        const reload = { id: 'r', url: new URL('http://localhost/users/1/edit'), method: 'get', async: true, replace: false, preserveUrl: false }
        let made: unknown[] = []

        await engine.visitModal('/users/1/edit', { navigate: true, onClose: () => (made = fire('before', { visit: reload })) })
        await flush()
        const pushed = router.push.mock.calls[0][0]
        fire('clientVisit', { page: page('Users/Index', pushed.url, {}, { rememberedState: pushed.rememberedState }) })

        await engine.visitModal('/users/2/edit', { navigate: true, replace: true })
        expect(made).toEqual([false])
        await flush()

        expect(go).not.toHaveBeenCalled()
        expect(router.visit).toHaveBeenCalledOnce()
        expect(router.visit.mock.calls[0][0].pathname).toBe('/users')
        expect(router.visit.mock.calls[0][1]).toMatchObject({ async: true, preserveUrl: true })
    })

    it('reloads the page once the user closes a modal that reloads on close, but not once a visit to another page closed it', async () => {
        const { engine, router, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        respondWith(modalPage('Users/Edit', '/users/2/edit', '/users'))

        const first = await engine.visitModal('/users/1/edit', { config: { reloadOnClose: { only: ['users'] } } })
        first.close('escape')
        await flush()

        expect(router.reload).toHaveBeenCalledOnce()
        expect(router.reload).toHaveBeenCalledWith({ only: ['users'] })

        const second = await engine.visitModal('/users/2/edit', { config: { reloadOnClose: true } })
        second.close('navigation', { force: true })
        await flush()

        expect(router.reload).toHaveBeenCalledOnce()
    })

    it('reloads the modal that stays open beneath the modals the user closed, once, with the props each of them reloads', async () => {
        const { engine, router, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        respondWith(modalPage('Users/Roles', '/users/1/roles', '/users'))
        respondWith(modalPage('Users/Permissions', '/users/1/permissions', '/users'))

        const user = await engine.visitModal('/users/1/edit')
        const roles = await engine.visitModal('/users/1/roles', { config: { reloadOnClose: { only: ['roles'] } } })
        await engine.visitModal('/users/1/permissions', { config: { reloadOnClose: { only: ['permissions'] } } })
        const reload = vi.spyOn(user, 'reload').mockResolvedValue()

        // Closing the roles modal closes the permissions modal on top of it first
        roles.close()
        await flush()

        expect(router.reload).not.toHaveBeenCalled()
        expect(reload).toHaveBeenCalledOnce()
        expect(reload).toHaveBeenCalledWith({ only: ['permissions', 'roles'] })
    })

    it('sends the deferred props the router reloads from a modal URL to the base URL before it announces the URL', async () => {
        const { engine, fire, respondWith } = await boot(page('Users/Index', '/users', {}, { deferredProps: { default: ['count'] } }))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        await engine.visitModal('/users/1/edit', { navigate: true })
        await flush()

        // The router moves to the modal URL and reloads the deferred props before its clientVisit event
        const reload = {
            id: 'r',
            url: new URL('http://localhost/users/1/edit'),
            method: 'get',
            async: true,
            replace: false,
            preserveUrl: false,
            deferredProps: true,
            only: ['count'],
        }
        fire('before', { visit: reload })

        expect(reload.url.pathname).toBe('/users')
        expect(reload.preserveUrl).toBe(true)
    })

    it('leaves the reloads of the page the user went to after the modals closed alone', async () => {
        const { engine, stack, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        const modal = await engine.visitModal('/users/1/edit')

        modal.close()
        await flush()
        expect(stack.modals).toEqual([])

        fire('success', { page: page('Visit', '/visit') })

        const reload = { id: 'r', url: new URL('http://localhost/visit'), method: 'get', async: true, replace: false, preserveUrl: false }
        fire('before', { visit: reload })

        expect(reload.url.pathname).toBe('/visit')
        expect(reload.preserveUrl).toBe(false)
    })

    it('leaves the deferred props of a modal page that renders as the skeleton to the modal', async () => {
        const direct = { ...modalPage('Teams/Show', '/teams/1', '/teams'), deferredProps: { default: ['projects'] } }
        const { fire } = await boot(direct)
        const { initialComponentFor, resolveWithSkeleton } = await import('../setup')
        const deferred = (id: string) => ({
            id,
            url: new URL('http://localhost/teams/1'),
            method: 'get',
            async: true,
            replace: false,
            preserveUrl: false,
            deferredProps: true,
            only: ['projects'],
        })

        initialComponentFor(direct, 'Teams/Show', () => 'Skeleton')
        expect(fire('before', { visit: deferred('a') })).toEqual([false])

        // Once the router renders the page beneath, its own deferred props load
        await resolveWithSkeleton(
            async (name: string) => name,
            () => 'Skeleton',
        )('Teams/Index', page('Teams/Index', '/teams/1'))
        expect(fire('before', { visit: deferred('b') })).toEqual([undefined])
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
        const failed = { id: 'f', url: new URL('http://localhost/'), method: 'get', async: false, replace: true, preserveUrl: false, completed: true }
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

    it.each([
        ['an absolute URL', `${location.origin}/users/1/edit`, '/users'],
        ['a URL relative to the page', 'users/1/edit', '/users'],
        ['another site', 'https://elsewhere.test/users/1/edit', '/dashboard'],
    ])('opens a modal that loads with a full page visit, such as after a deploy, over the page it was opened from (%s)', async (_, target, beneath) => {
        const { engine, respondLater } = await boot(page('Users/Index', '/users'))
        const onError = vi.fn()
        const respond = respondLater()
        const visit = engine.visitModal('/users/1/edit', { onError })
        await flush()
        respond(page('Users/Index', '/users'), 409, { 'x-inertia-location': target })

        // The visit settles, in case the page stays
        const modal = await visit
        expect(modal.isOpen).toBe(false)
        expect(modal.closeEvent?.reason).toBe('navigation')
        expect(onError).not.toHaveBeenCalled()

        // The full page visit lands on the modal URL, which the server renders over the base route of a direct visit
        ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(`${location.origin}/users/1/edit`)
        const direct = modalPage('Users/Edit', '/users/1/edit', '/dashboard')
        const { router, fire } = await boot(direct)
        fire('navigate', { page: direct, type: 'initial' })
        await flush()

        expect(router.visit).toHaveBeenCalledWith(beneath, expect.objectContaining({ preserveUrl: true }))
    })

    it('reloads the page for a full page visit to the URL it shows, which assigning it would only scroll to its hash', async () => {
        const { engine, respondWith, respondLater } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        const modal = await engine.visitModal('/users/1/edit', { navigate: true })
        ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(`${location.origin}/users/1/edit#roles`)
        const reload = vi.spyOn(window.location, 'reload').mockImplementation(() => {})

        const respond = respondLater()
        const reloading = modal.reload()
        await flush()
        respond(page('Users/Index', '/users'), 409, { 'x-inertia-location': `${location.origin}/users/1/edit` })
        await reloading

        expect(reload).toHaveBeenCalledOnce()
        expect(location.hash).toBe('#roles')
    })

    it('keeps the page when a listener of the location event cancels the full page visit, such as to ask for a reload after a deploy', async () => {
        const { engine, respondLater } = await boot(page('Users/Index', '/users'))
        const events: Array<{ url: string; versionChange: boolean }> = []
        const listener = (event: Event) => {
            const { url, versionChange } = (event as CustomEvent<{ url: URL; versionChange: boolean }>).detail
            events.push({ url: url.href, versionChange })
            event.preventDefault()
        }
        document.addEventListener('inertia:location', listener)
        cleanups.push(() => document.removeEventListener('inertia:location', listener))
        const onError = vi.fn()

        const deployed = respondLater()
        const visit = engine.visitModal('/users/1/edit', { onError })
        await flush()
        deployed(page('Users/Index', '/users'), 409, { 'x-inertia-location': `${location.origin}/users/1/edit`, 'x-inertia-version': 'v2' })

        const modal = await visit
        expect(modal.closeEvent?.reason).toBe('navigation')
        expect(onError).not.toHaveBeenCalled()
        expect(location.href).toBe(`${location.origin}/users`)

        // A canceled visit leaves nothing behind for a later visit to the modal URL, which opens over its base route
        ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(`${location.origin}/users/1/edit`)
        const direct = modalPage('Users/Edit', '/users/1/edit', '/dashboard')
        const landed = await boot(direct)
        landed.fire('navigate', { page: direct, type: 'initial' })
        await flush()

        expect(landed.router.visit).toHaveBeenCalledWith('/dashboard', expect.objectContaining({ preserveUrl: true }))

        // The server asks for a full page visit to another site, without a new asset version
        const elsewhere = landed.respondLater()
        const second = landed.engine.visitModal('/users/2/edit', { onError })
        await flush()
        elsewhere(page('Users/Index', '/users'), 409, { 'x-inertia-location': 'https://elsewhere.test/login' })
        await second

        expect(onError).not.toHaveBeenCalled()
        expect(events).toEqual([
            { url: `${location.origin}/users/1/edit`, versionChange: true },
            { url: 'https://elsewhere.test/login', versionChange: false },
        ])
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

    it('applies a full reload when a partial reload finished while it ran, such as a deferred group', async () => {
        const { engine, respondWith, respondLater } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        const modal = await engine.visitModal('/users/1/edit')

        const respond = respondLater()
        respondWith(page('Users/Edit', '/users/1/edit', { roles: [1] }))
        const onSuccess = vi.fn()
        const full = modal.reload({ onSuccess })
        await modal.reload({ only: ['roles'] })
        respond(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Bob', roles: [2] }))
        await full

        expect(modal.props).toMatchObject({ user: 'Bob', roles: [2] })
        expect(onSuccess).toHaveBeenCalledOnce()
    })

    it('loads the deferred props again after a full reload, as the server leaves them out', async () => {
        const { engine, requests, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith({ ...modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }), deferredProps: { default: ['roles'] } })
        respondWith(page('Users/Edit', '/users/1/edit', { roles: [1] }))
        const modal = await engine.visitModal('/users/1/edit')
        await flush()

        respondWith({ ...modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Bob' }), deferredProps: { default: ['roles'] } })
        respondWith(page('Users/Edit', '/users/1/edit', { roles: [2] }))
        await modal.reload()
        await flush()

        expect(requests[3].headers).toMatchObject({ 'X-Inertia-Partial-Data': 'roles' })
        expect(modal.props).toMatchObject({ user: 'Bob', roles: [2] })
    })

    it('applies full reloads that finish in the order they started', async () => {
        const { engine, respondWith, respondLater } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        const modal = await engine.visitModal('/users/1/edit')

        const respondFirst = respondLater()
        const respondSecond = respondLater()
        const onSuccess = vi.fn()
        const first = modal.reload()
        const second = modal.reload({ onSuccess })
        await flush()
        respondFirst(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Bob' }))
        await first
        respondSecond(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Cid' }))
        await second

        expect(modal.props.user).toBe('Cid')
        expect(onSuccess).toHaveBeenCalledOnce()
    })

    it('ignores a full reload that finished after a later one', async () => {
        const { engine, respondWith, respondLater } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        const modal = await engine.visitModal('/users/1/edit')

        const respond = respondLater()
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Cid' }))
        const onSuccess = vi.fn()
        const earlier = modal.reload({ onSuccess })
        await modal.reload()
        respond(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Bob' }))
        await earlier

        expect(modal.props.user).toBe('Cid')
        expect(onSuccess).not.toHaveBeenCalled()
    })

    it.each([
        { partial: false, newerPartial: false },
        { partial: true, newerPartial: false },
        { partial: false, newerPartial: true },
        { partial: true, newerPartial: true },
    ])('does not close a modal for an older error after a newer reload succeeded ($partial, $newerPartial)', async ({ partial, newerPartial }) => {
        const { engine, respondWith, respondLater } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        const modal = await engine.visitModal('/users/1/edit')

        const respond = respondLater()
        const earlier = modal.reload({ closeOnError: [404], only: partial ? ['user'] : undefined })
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Cid' }))
        await modal.reload({ only: newerPartial ? ['user'] : undefined })
        respond(page('Error', '/users/1/edit'), 404)
        await earlier

        expect(modal.isOpen).toBe(true)
        expect(modal.props.user).toBe('Cid')
    })

    it.each([false, true])('keeps a recovered modal open after an error waited for beforeClose (partial: %s)', async (partial) => {
        const { engine, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        let finish = () => {}
        const beforeClose = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)))
        const modal = await engine.visitModal('/users/1/edit', { beforeClose })

        respondWith(page('Error', '/users/1/edit'), 404)
        const earlier = modal.reload({ closeOnError: [404] })
        await flush()
        expect(beforeClose).toHaveBeenCalledOnce()

        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Cid' }))
        await modal.reload({ only: partial ? ['user'] : undefined })
        finish()
        await earlier

        expect(modal.isOpen).toBe(true)
        expect(modal.props.user).toBe('Cid')
    })

    it('closes for a newer error even when an older partial reload succeeded while beforeClose waited', async () => {
        const { engine, respondWith, respondLater } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        let finish = () => {}
        const modal = await engine.visitModal('/users/1/edit', { beforeClose: () => new Promise<void>((resolve) => (finish = resolve)) })

        const respondEarlier = respondLater()
        const earlier = modal.reload({ only: ['user'] })
        respondWith(page('Error', '/users/1/edit'), 404)
        const later = modal.reload({ only: ['user'], closeOnError: [404] })
        await flush()
        respondEarlier(page('Users/Edit', '/users/1/edit', { user: 'Cid' }))
        await earlier
        expect(modal.props.user).toBe('Cid')
        finish()
        await later

        expect(modal.isOpen).toBe(false)
        expect(await modal.closed).toEqual({ reason: 'error', result: undefined })
    })

    it('keeps the validation errors when the deferred props load, but not on a reload of some props', async () => {
        const { engine, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith({ ...modalPage('Users/Edit', '/users/1/edit', '/users', { errors: { name: 'Required' } }), deferredProps: { default: ['roles'] } })
        respondWith(page('Users/Edit', '/users/1/edit', { roles: [1] }))
        const modal = await engine.visitModal('/users/1/edit')
        await flush()

        expect(modal.props).toMatchObject({ errors: { name: 'Required' }, roles: [1] })

        respondWith(page('Users/Edit', '/users/1/edit', { roles: [2] }))
        await modal.reload({ only: ['roles'] })

        expect(modal.props).toMatchObject({ errors: {}, roles: [2] })
    })

    it('ignores a partial reload of the page a modal showed before a reload redirected it', async () => {
        const { engine, respondWith, respondLater } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        const modal = await engine.visitModal('/users/1/edit')

        const respondPartial = respondLater()
        const partial = modal.reload({ only: ['roles'] })
        respondWith(modalPage('Users/Edit', '/users/2/edit', '/users', { user: 'Bob', roles: ['user-2'] }))
        await modal.reload()
        respondPartial(page('Users/Edit', '/users/1/edit', { roles: ['user-1'] }))
        await partial

        expect(modal.url).toBe('/users/2/edit')
        expect(modal.props).toMatchObject({ user: 'Bob', roles: ['user-2'] })
    })

    it('ignores the responses of a reload once the modal closed, also when they redirect', async () => {
        const { engine, router, respondWith, respondLater } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        const modal = await engine.visitModal('/users/1/edit')

        const respondWithLogin = respondLater()
        const respondWithRedirect = respondLater()
        const reloads = Promise.all([modal.reload({ only: ['roles'] }), modal.reload()])
        await modal.close()
        respondWithLogin(page('Auth/Login', '/login'))
        respondWithRedirect(page('Auth/Login', '/login'), 409, { 'x-inertia-redirect': '/login' })
        await reloads

        expect(router.push).not.toHaveBeenCalled()
        expect(router.visit).not.toHaveBeenCalled()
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

    it('closes the given number of modals from the server, with the result for the lowest of them', async () => {
        const { engine, stack, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Teams/Show', '/teams/1', '/users'))
        respondWith(modalPage('Members/Create', '/teams/1/members/create', '/users'))
        respondWith(modalPage('Roles/Create', '/roles/create', '/users'))

        const first = await engine.visitModal('/teams/1')
        const second = await engine.visitModal('/teams/1/members/create')
        const third = await engine.visitModal('/roles/create')

        fire('flash', { flash: { _inertiaui_modal_close: { levels: 2, result: { id: 3 } } } })

        expect(stack.modals).toEqual([first])
        expect(await third.closed).toEqual({ reason: 'server', result: undefined })
        expect(await second.closed).toEqual({ reason: 'server', result: { id: 3 } })
    })

    it('opens a component as a modal without a URL, with its props, and replaces the top modal with one', async () => {
        const { engine, stack, requests } = await boot(page('Users/Index', '/users'))
        const Confirm = { name: 'Confirm' }

        const first = await engine.visitModal(Confirm, { props: { message: 'Sure?' }, config: { maxWidth: 'sm' } })
        const second = await engine.visitModal(Confirm, { props: { message: 'Really?' }, replace: true })

        expect(requests).toEqual([])
        expect(first.state).toBe('closed')
        expect(await first.closed).toEqual({ reason: 'replace', result: undefined })
        expect(stack.modals).toEqual([second])
        expect(second.component).toBe(Confirm)
        expect(second.page).toBeNull()
        expect(second.props).toEqual({ message: 'Really?' })

        second.resolve(true)
        expect(await second.closed).toEqual({ reason: 'programmatic', result: true })
    })

    it('opens an instant modal at once, then shows its page in the same modal', async () => {
        const { engine, stack, requests, respondLater } = await boot(page('Users/Index', '/users'))
        const respond = respondLater()

        const visit = engine.visitModal('/users/1/edit', { instant: true, config: { maxWidth: 'xl' } })
        await flush()

        const [loading] = stack.modals
        expect(loading.loading).toBe(true)
        expect(loading.page).toBeNull()
        expect(loading.config).toEqual({ maxWidth: 'xl' })
        expect(requests[0].headers['X-InertiaUI-Modal']).toBe(loading.id)
        expect(requests[0].headers['X-InertiaUI-Modal-Base-Url']).toBe('/users')

        respond(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        const modal = await visit

        expect(modal).toBe(loading)
        expect(modal.loading).toBe(false)
        expect(modal.component).toEqual({ name: 'Users/Edit' })
        expect(modal.props.user).toBe('Ann')
        expect(stack.modals).toEqual([modal])
    })

    it('opens an instant modal once its page arrives while the adapter has no loading panel to show', async () => {
        let hasLoadingPanel = false
        const { engine, stack, respondLater } = await boot(page('Users/Index', '/users'), { hasLoadingPanel: () => hasLoadingPanel })
        const respond = respondLater()

        const visit = engine.visitModal('/users/1/edit', { instant: true })
        await flush()

        expect(stack.modals).toEqual([])

        respond(modalPage('Users/Edit', '/users/1/edit', '/users', { user: 'Ann' }))
        const modal = await visit

        expect(modal.loading).toBe(false)
        expect(modal.props.user).toBe('Ann')
        expect(stack.modals).toEqual([modal])

        // The adapter decides on each visit, such as once the app configured a loading component
        hasLoadingPanel = true
        respondLater()
        engine.visitModal('/users/2/edit', { instant: true })
        await flush()

        expect(stack.modals.map((open) => open.loading)).toEqual([false, true])
    })

    it('closes an instant modal when the response is not a modal, or fails', async () => {
        const { engine, stack, router, respondLater } = await boot(page('Users/Index', '/users'))
        const redirect = respondLater()

        const visit = engine.visitModal('/users/1/edit', { instant: true })
        await flush()
        const [loading] = stack.modals
        redirect(page('Auth/Login', '/login'))

        await expect(visit).rejects.toThrow('not a modal')
        expect(await loading.closed).toEqual({ reason: 'navigation', result: undefined })
        expect(router.push).toHaveBeenCalledWith(expect.objectContaining({ component: 'Auth/Login' }))
        expect(stack.modals).toEqual([])

        const fail = respondLater()
        vi.spyOn(document, 'dispatchEvent').mockReturnValue(false)
        const failing = engine.visitModal('/users/1/edit', { instant: true })
        await flush()
        const [second] = stack.modals
        fail(page('Error', '/users/1/edit'), 500)

        await expect(failing).rejects.toThrow()
        expect(await second.closed).toEqual({ reason: 'error', result: undefined })
        expect(stack.modals).toEqual([])
    })

    it('resolves to an instant modal the user closed while it loaded, and ignores its page', async () => {
        const { engine, stack, respondLater } = await boot(page('Users/Index', '/users'))
        const respond = respondLater()

        const visit = engine.visitModal('/users/1/edit', { instant: true })
        await flush()
        stack.modals[0].close('escape')

        const modal = await visit
        respond(modalPage('Users/Edit', '/users/1/edit', '/users'))
        await flush()

        expect(modal.state).toBe('closed')
        expect(await modal.closed).toEqual({ reason: 'escape', result: undefined })
        expect(stack.modals).toEqual([])
    })

    it('replaces the modal beneath an instant modal once the server marks its page with replace()', async () => {
        const { engine, stack, respondWith, respondLater } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Wizard/One', '/wizard/1', '/users'))
        const first = await engine.visitModal('/wizard/1')
        const respond = respondLater()

        const visit = engine.visitModal('/wizard/2', { instant: true })
        await flush()

        expect(first.isOpen).toBe(true)

        respond(modalPage('Wizard/Two', '/wizard/2', '/users', {}, true))
        const second = await visit

        expect(await first.closed).toEqual({ reason: 'replace', result: undefined })
        expect(second.isOpen).toBe(true)
        expect(stack.modals).toEqual([second])
    })

    it('cancels a visit to another page while a guard keeps the modal open, and makes it again once an async confirm agrees', async () => {
        const { engine, stack, router, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        const modal = await engine.visitModal('/users/1/edit')
        const { putConfig } = await import('../config')
        let answer = false
        putConfig('confirm', () => answer)
        modal.guard(() => true)

        const visit = (id: string, url: string, method = 'get') => ({
            id,
            url: new URL(url),
            method,
            async: false,
            replace: false,
            preserveUrl: false,
            onSuccess: vi.fn(),
        })

        expect(fire('before', { visit: visit('a', 'http://localhost/roles') })).toEqual([false])
        // A form submission may redirect back, and a visit to the page beneath keeps the modals
        expect(fire('before', { visit: visit('b', 'http://localhost/users/1', 'put') })).toEqual([undefined])
        expect(fire('before', { visit: visit('c', 'http://localhost/users?page=2') })).toEqual([undefined])
        expect(modal.isOpen).toBe(true)

        answer = true
        expect(fire('before', { visit: visit('d', 'http://localhost/roles') })).toEqual([undefined])

        let confirm: (value: boolean) => void = () => {}
        putConfig('confirm', () => new Promise<boolean>((resolve) => (confirm = resolve)))
        const leaving = visit('e', 'http://localhost/teams')

        expect(fire('before', { visit: leaving })).toEqual([false])
        confirm(true)
        await flush()

        expect(router.visit).toHaveBeenCalledWith(leaving.url, expect.objectContaining({ method: 'get', onSuccess: leaving.onSuccess }))
        expect(stack.modals).toEqual([modal])
    })

    it('goes forward again when a guard keeps a navigate modal open on Back, and lets the router restore the entry when the user agrees', async () => {
        const { engine, stack, fire, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        const go = vi.spyOn(window.history, 'go').mockImplementation(() => {})
        const modal = await engine.visitModal('/users/1/edit', { navigate: true })
        await flush()
        const { putConfig } = await import('../config')
        let answer = false
        putConfig('confirm', () => answer)
        modal.guard(() => true)
        const router = vi.fn()
        window.addEventListener('popstate', router)
        const back = (target: PageResponse) => window.dispatchEvent(new PopStateEvent('popstate', { state: { page: target } }))

        back(page('Users/Index', '/users'))

        expect(go).toHaveBeenCalledWith(1)
        expect(router).not.toHaveBeenCalled()
        expect(modal.isOpen).toBe(true)

        // The popstate of going forward again, which the router must not see either
        back(page('Users/Index', '/users/1/edit'))
        expect(router).not.toHaveBeenCalled()

        answer = true
        const previous = page('Roles/Index', '/roles')
        back(previous)
        fire('navigate', { page: previous, type: 'history' })

        expect(router).toHaveBeenCalledOnce()
        expect(stack.modals).toEqual([])
        expect(await modal.closed).toEqual({ reason: 'back', result: undefined })
        window.removeEventListener('popstate', router)
    })

    it('reloads the page beneath with the reloadOnClose of the visit when the user closes the modal before a component renders it (#329)', async () => {
        const { engine, router } = await boot(page('Users/Index', '/users'))
        const modal = await engine.visitModal({ name: 'Confirm' }, { config: { reloadOnClose: { only: ['users'] } } })

        await modal.close('escape')
        await flush()

        expect(router.reload).toHaveBeenCalledOnce()
        expect(router.reload).toHaveBeenCalledWith({ only: ['users'] })
    })

    it('reloads once what stays open beneath a close that waits for an async beforeClose callback of a modal beneath (#329)', async () => {
        const { engine, router, respondWith } = await boot(page('Users/Index', '/users'))
        let allow = true
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        respondWith(modalPage('Roles/Create', '/roles/create', '/users'))
        const edit = await engine.visitModal('/users/1/edit', { beforeClose: async () => allow, config: { reloadOnClose: { only: ['users'] } } })
        await engine.visitModal('/roles/create', { config: { reloadOnClose: { only: ['roles'] } } })
        const reloadEdit = vi.spyOn(edit, 'reload').mockResolvedValue()

        await edit.close()
        await flush()

        expect(reloadEdit).not.toHaveBeenCalled()
        expect(router.reload).toHaveBeenCalledOnce()
        expect(router.reload).toHaveBeenCalledWith({ only: ['roles', 'users'] })

        // Kept open by its callback, the modal beneath reloads instead
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        respondWith(modalPage('Roles/Create', '/roles/create', '/users'))
        const kept = await engine.visitModal('/users/1/edit', { beforeClose: async () => allow, config: { reloadOnClose: { only: ['users'] } } })
        const create = await engine.visitModal('/roles/create', { config: { reloadOnClose: { only: ['roles'] } } })
        const reloadKept = vi.spyOn(kept, 'reload').mockResolvedValue()
        allow = false
        router.reload.mockClear()

        expect(await kept.close()).toBe(false)
        await flush()

        expect(kept.isOpen).toBe(true)
        expect(create.isOpen).toBe(false)
        expect(reloadKept).toHaveBeenCalledOnce()
        expect(reloadKept).toHaveBeenCalledWith({ only: ['roles'] })
        expect(router.reload).not.toHaveBeenCalled()
    })

    it('leaves out the props a close excepts when two closes reload some props of the page beneath together (#329)', async () => {
        const { engine, router, respondWith } = await boot(page('Users/Index', '/users'))
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        respondWith(modalPage('Roles/Create', '/roles/create', '/users'))
        const edit = await engine.visitModal('/users/1/edit', { config: { reloadOnClose: { only: ['users', 'audit'], except: ['audit'] } } })
        await engine.visitModal('/roles/create', { config: { reloadOnClose: { only: ['roles', 'audit'], except: ['audit'] } } })

        await edit.close()
        await flush()

        expect(router.reload).toHaveBeenCalledOnce()
        expect(router.reload).toHaveBeenCalledWith({ only: ['roles', 'users'] })
    })
})

describe('confirm and alert', () => {
    const AlertDialog = { name: 'AlertDialog' }

    beforeEach(() => {
        ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(`${location.origin}/users`)
    })

    afterEach(() => {
        vi.restoreAllMocks()
        vi.unstubAllGlobals()
        cleanups.splice(0).forEach((cleanup) => cleanup())
    })

    async function bootWithDialog() {
        const booted = await boot(page('Users/Index', '/users'))
        const dialogs = await import('../dialogs')
        const { putConfig } = await import('../config')

        dialogs.registerAlertDialog(AlertDialog)

        /**
         * The alert dialog on top of the stack, once it opened.
         */
        const openDialog = async () => {
            await flush()
            const top = booted.stack.top()!
            expect(top.component).toBe(AlertDialog)

            return top
        }

        return { ...booted, ...dialogs, putConfig, openDialog }
    }

    it('opens the alert dialog as a component modal, and resolves confirm() to true only when its action resolves it', async () => {
        const { stack, confirm, openDialog } = await bootWithDialog()

        const deleting = confirm('Delete Ann?')
        const dialog = await openDialog()

        expect(dialog.props).toEqual({ title: 'Delete Ann?', actionText: 'Confirm', cancelText: 'Cancel', variant: 'default' })
        dialog.resolve(true)
        expect(await deleting).toBe(true)

        // The cancel button closes the dialog without a result, like Escape and a click outside
        for (const reason of ['programmatic', 'escape', 'outside'] as const) {
            const answer = confirm({ title: 'Delete Ann?' })
            ;(await openDialog()).close(reason)

            expect(await answer).toBe(false)
        }

        await flush()
        expect(stack.modals).toEqual([])
    })

    it('passes the options to the dialog, with the button texts of the config for the ones left out', async () => {
        const { confirm, alert, putConfig, openDialog } = await bootWithDialog()
        putConfig({ confirmText: 'Bevestigen', cancelText: 'Annuleren', okText: 'Begrepen' })

        confirm({ title: 'Delete Ann?', description: 'Her posts go too.', variant: 'destructive' })
        expect((await openDialog()).props).toEqual({
            title: 'Delete Ann?',
            description: 'Her posts go too.',
            actionText: 'Bevestigen',
            cancelText: 'Annuleren',
            variant: 'destructive',
        })

        confirm({ title: 'Delete Ann?', confirmText: 'Delete', cancelText: 'Keep' })
        expect((await openDialog()).props).toMatchObject({ actionText: 'Delete', cancelText: 'Keep' })

        // An alert has the action button alone, and resolves however it closes
        const alerting = alert('Ann was deleted.')
        const dialog = await openDialog()

        expect(dialog.props).toEqual({ title: 'Ann was deleted.', actionText: 'Begrepen', variant: 'default' })
        dialog.close('escape')
        expect(await alerting).toBeUndefined()

        alert({ title: 'Ann was deleted.', okText: 'Close', variant: 'destructive' })
        expect((await openDialog()).props).toMatchObject({ actionText: 'Close', variant: 'destructive' })
    })

    it('refuses to open before an adapter registers its dialog', async () => {
        await boot(page('Users/Index', '/users'))
        const { confirm, alert } = await import('../dialogs')

        await expect(confirm('Delete Ann?')).rejects.toThrow('Inertia Modal is not set up')
        await expect(alert('Ann was deleted.')).rejects.toThrow('Inertia Modal is not set up')
    })

    it('asks guards with the browser dialog until the alert dialog is registered, and with the alert dialog after', async () => {
        const { engine, stack, respondWith } = await boot(page('Users/Index', '/users'))
        const { registerAlertDialog } = await import('../dialogs')
        const windowConfirm = vi.fn(() => false)
        vi.stubGlobal('confirm', windowConfirm)
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        const modal = await engine.visitModal('/users/1/edit')
        modal.guard(() => true, 'Discard the role?')

        expect(await modal.close('escape')).toBe(false)
        expect(windowConfirm).toHaveBeenCalledWith('Discard the role?')

        registerAlertDialog(AlertDialog)
        const staying = modal.close('escape')
        await flush()
        const [, dialog] = stack.modals

        expect(dialog.props).toMatchObject({ title: 'Discard the role?', cancelText: 'Cancel' })
        expect(modal.isOpen).toBe(true)

        dialog.close('escape')
        expect(await staying).toBe(false)
        expect(modal.isOpen).toBe(true)

        const leaving = modal.close('close-button')
        await flush()
        stack.top()!.resolve(true)

        expect(await leaving).toBe(true)
        expect(await modal.closed).toEqual({ reason: 'close-button', result: undefined })
        expect(windowConfirm).toHaveBeenCalledOnce()
    })

    it("asks with the browser's own dialog while there's no dialog component, and with the alertDialog config once it's set, guards included", async () => {
        const { engine, stack, respondWith } = await boot(page('Users/Index', '/users'))
        const { registerAlertDialog, confirm, alert } = await import('../dialogs')
        const { putConfig } = await import('../config')
        const windowConfirm = vi.fn(() => true)
        const windowAlert = vi.fn()
        vi.stubGlobal('confirm', windowConfirm)
        vi.stubGlobal('alert', windowAlert)
        // Such as the ModalRoot of the headless entry, which has no styled dialog
        registerAlertDialog(null)

        expect(await confirm({ title: 'Delete Ann?', description: 'Her posts go too.', confirmText: 'Delete' })).toBe(true)
        expect(await alert('Ann was deleted.')).toBeUndefined()
        expect(windowConfirm).toHaveBeenCalledWith('Delete Ann?\n\nHer posts go too.')
        expect(windowAlert).toHaveBeenCalledWith('Ann was deleted.')
        expect(stack.modals).toEqual([])

        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        const modal = await engine.visitModal('/users/1/edit')
        modal.guard(() => true, 'Discard the role?')
        windowConfirm.mockReturnValue(false)

        // The browser's own dialog answers at once
        expect(modal.allowsClose('escape', true)).toBe(false)
        expect(windowConfirm).toHaveBeenLastCalledWith('Discard the role?')

        putConfig('alertDialog', AlertDialog)
        const leaving = modal.close('close-button')
        await flush()
        const [, dialog] = stack.modals

        expect(dialog.component).toBe(AlertDialog)
        expect(dialog.props).toEqual({ title: 'Discard the role?', actionText: 'Confirm', cancelText: 'Cancel', variant: 'default' })

        dialog.resolve(true)

        expect(await leaving).toBe(true)
        expect(windowConfirm).toHaveBeenCalledTimes(2)
    })

    it('keeps a guarded navigate modal open on Back while the alert dialog asks, goes forward when the user cancels, and back once they confirm', async () => {
        const { engine, stack, respondWith, openDialog } = await bootWithDialog()
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        const go = vi.spyOn(window.history, 'go').mockImplementation(() => {})
        const modal = await engine.visitModal('/users/1/edit', { navigate: true })
        await flush()
        modal.guard(() => true)
        const router = vi.fn()
        window.addEventListener('popstate', router)
        const back = (target: PageResponse) => window.dispatchEvent(new PopStateEvent('popstate', { state: { page: target } }))

        back(page('Users/Index', '/users'))
        const staying = await openDialog()

        // The router doesn't see Back while the dialog asks
        expect(staying.props).toMatchObject({ title: 'You have unsaved changes. Do you want to discard them?' })
        expect(router).not.toHaveBeenCalled()
        expect(go).not.toHaveBeenCalled()

        staying.close('escape')
        await flush()

        expect(go).toHaveBeenCalledWith(1)
        expect(modal.isOpen).toBe(true)

        // The popstate of going forward again
        back(page('Users/Index', '/users/1/edit'))
        expect(router).not.toHaveBeenCalled()

        back(page('Roles/Index', '/roles'))
        ;(await openDialog()).resolve(true)
        await flush()

        // The router gets the popstate again, and restores the entry
        expect(router).toHaveBeenCalledOnce()
        expect(router.mock.calls[0][0].state.page).toMatchObject({ component: 'Roles/Index' })
        expect(go).toHaveBeenCalledOnce()
        window.removeEventListener('popstate', router)
    })

    it('cancels a visit to another page while the alert dialog asks, and makes it again once the user confirms', async () => {
        const { engine, router, fire, respondWith, openDialog } = await bootWithDialog()
        respondWith(modalPage('Users/Edit', '/users/1/edit', '/users'))
        const modal = await engine.visitModal('/users/1/edit')
        modal.guard(() => true, 'Discard the role?')
        const visit = (id: string) => ({ id, url: new URL('http://localhost/roles'), method: 'get', async: false, replace: false, preserveUrl: false })

        expect(fire('before', { visit: visit('a') })).toEqual([false])
        ;(await openDialog()).close()
        await flush()

        expect(router.visit).not.toHaveBeenCalled()

        expect(fire('before', { visit: visit('b') })).toEqual([false])
        ;(await openDialog()).resolve(true)
        await flush()

        expect(router.visit).toHaveBeenCalledOnce()
        expect(router.visit).toHaveBeenCalledWith(new URL('http://localhost/roles'), expect.objectContaining({ method: 'get' }))
        expect(modal.isOpen).toBe(true)
    })
})
