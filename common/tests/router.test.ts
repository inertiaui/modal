import type { HttpRequestConfig, HttpResponse } from '@inertiajs/core'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { PageResponse } from '../types'

const page = (component: string, url: string, props: Record<string, unknown> = {}, extra: Partial<PageResponse> = {}): PageResponse => ({
    component,
    url,
    version: 'v1',
    props: { errors: {}, ...props },
    flash: {},
    ...extra,
})

const modalPage = (component: string, url: string, baseUrl: string, props: Record<string, unknown> = {}, extra: Partial<PageResponse> = {}): PageResponse =>
    page(component, url, { ...props, _inertiaui_modal: { baseUrl, replace: false } }, extra)

interface Swap {
    component: string
    url: string
    preserveState: boolean
}

type ServerResponse = PageResponse | HttpResponse | string

/**
 * Removes the window and document listeners of the routers and engines that earlier tests installed.
 */
const cleanups: Array<() => void> = []

/**
 * Inertia's router, with a fake server that answers by path, and a fresh copy of the engine for each test.
 * A string answers with a redirect the server sends as a 409 response, such as one to a URL with a fragment.
 * A path may start with a method, such as 'POST /login', to answer that method only.
 */
async function boot(
    initialPage: PageResponse,
    server: Record<string, ServerResponse | Promise<ServerResponse> | ((config: HttpRequestConfig) => ServerResponse | Promise<ServerResponse>)>,
    onSwap: (swap: Swap) => void = () => {},
    resolveComponent = async (name: string): Promise<{ name: string }> => ({ name }),
) {
    vi.resetModules()
    sessionStorage.clear()
    // The address bar of the browser the router starts in
    ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(`http://localhost${initialPage.url}`)
    window.scrollTo = vi.fn()

    const added: Array<[EventTarget, Parameters<typeof window.addEventListener>]> = []

    for (const target of [window, document]) {
        const addEventListener = target.addEventListener.bind(target)
        vi.spyOn(target, 'addEventListener').mockImplementation((...args: Parameters<typeof window.addEventListener>) => {
            added.push([target, args])
            addEventListener(...args)
        })
    }

    cleanups.push(() => added.forEach(([target, args]) => target.removeEventListener(...args)))

    const { router, http } = await import('@inertiajs/core')
    router.flushAll()
    const { install, visitModal } = await import('../engine')
    const { stack } = await import('../stack')
    const { resolveWithSkeleton } = await import('../setup')

    const requests: string[] = []
    const payloads: unknown[] = []

    http.setClient({
        request: async (config: HttpRequestConfig) => {
            const url = new URL(config.url, 'http://localhost')
            const path = url.pathname
            requests.push(`${config.method.toUpperCase()} ${path}${url.search}`)
            payloads.push(config.data)
            const entry = server[`${config.method.toUpperCase()} ${path}`] ?? server[path]
            const response = await (typeof entry === 'function' ? entry(config) : entry)

            if (typeof response === 'object' && 'status' in response) {
                return response
            }

            return typeof response === 'string'
                ? { status: 409, data: '', headers: { 'x-inertia-redirect': response } }
                : { status: 200, data: JSON.stringify(response), headers: { 'x-inertia': 'true' } }
        },
    } as never)

    const swaps: Swap[] = []

    install({ initialPage })
    router.init({
        initialPage: initialPage as never,
        resolveComponent: resolveWithSkeleton(resolveComponent, () => ({ name: 'Skeleton' })),
        swapComponent: async ({ page, preserveState }: { page: PageResponse; preserveState: boolean }) => {
            const swap = { component: page.component, url: page.url, preserveState }
            swaps.push(swap)
            onSwap(swap)
        },
    } as never)
    await flush()
    vi.restoreAllMocks()

    /**
     * Visit a URL, or submit a form to it, and wait for the visit to finish, and for the modals it opens.
     */
    const visitWith =
        (method: 'get' | 'post') =>
        async (url: string, onSuccess: (page: PageResponse) => unknown = () => {}) => {
            let landed: PageResponse | undefined

            await new Promise<void>((resolve) =>
                router[method](url, {}, { onSuccess: (page: PageResponse) => onSuccess((landed = page)), onFinish: () => resolve() } as never),
            )
            await flush()

            return landed
        }

    return { router, stack, swaps, requests, payloads, visitModal, visit: visitWith('get'), submit: visitWith('post') }
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 30))

describe('the modal engine with the router', () => {
    afterEach(() => {
        vi.restoreAllMocks()
        cleanups.splice(0).forEach((cleanup) => cleanup())
    })

    it('keeps the page a form was submitted from beneath the modal page it lands on', async () => {
        const { stack, swaps, submit } = await boot(page('Auth/Login', '/login', { auth: null }, { sharedProps: ['errors', 'auth'] }), {
            '/login': modalPage('Auth/TwoFactor', '/two-factor', '/login', { method: 'totp', auth: { pending: true } }, { sharedProps: ['errors', 'auth'] }),
        })

        const landed = await submit('/login')

        expect(stack.modals.map((modal) => [modal.page!.component, modal.props.method])).toEqual([['Auth/TwoFactor', 'totp']])
        // The page stays mounted, without the skeleton in between
        expect(swaps.slice(1)).toEqual([
            { component: 'Auth/Login', url: '/two-factor', preserveState: true },
            { component: 'Auth/Login', url: '/two-factor', preserveState: true },
        ])
        // The callbacks of the visit get the page that renders, with the props of the response that every page shares
        expect(landed).toMatchObject({ component: 'Auth/Login', url: '/two-factor', props: { errors: {}, auth: { pending: true } } })
        expect(landed!.props).not.toHaveProperty('method')
    })

    it('reloads the page beneath a modal page a form landed on once the user closes it, instead of the modal URL', async () => {
        const { stack, swaps, requests, submit } = await boot(page('Auth/Login', '/login'), {
            'POST /login': modalPage('Auth/TwoFactor', '/two-factor', '/login'),
            '/login': page('Auth/Login', '/login'),
            '/two-factor': modalPage('Auth/TwoFactor', '/two-factor', '/login'),
        })
        const { putConfig } = await import('../config')
        putConfig({ reloadOnClose: true })

        await submit('/login')
        const requested = requests.length
        stack.modals[0].close()
        await flush()

        expect(requests.slice(requested)).toEqual(['GET /login'])
        expect(swaps.at(-1)).toMatchObject({ component: 'Auth/Login', url: '/login' })
        expect(window.location.pathname).toBe('/login')
    })

    it('reloads the page beneath the modal of a direct visit once the user closes it, instead of the modal URL', async () => {
        const direct = modalPage('Users/Edit', '/users/1/edit', '/users')
        const { stack, swaps, requests } = await boot(direct, {
            '/users': page('Users/Index', '/users'),
            '/users/1/edit': direct,
        })
        const { putConfig } = await import('../config')
        putConfig({ reloadOnClose: true })
        await flush()

        const requested = requests.length
        stack.modals[0].close()
        await flush()

        expect(requests.slice(requested)).toEqual(['GET /users'])
        expect(swaps.at(-1)).toMatchObject({ component: 'Users/Index', url: '/users' })
        expect(window.location.pathname).toBe('/users')
    })

    it.each([
        { trigger: 'callback', modalUrl: '/users/1/edit?tab=profile', data: {}, expected: '/users?status=active' },
        { trigger: 'promise', modalUrl: '/users/1/edit?tab=profile', data: {}, expected: '/users?status=active' },
        { trigger: 'promise', modalUrl: '/users?edit=1', data: {}, expected: '/users?status=active' },
        { trigger: 'promise', modalUrl: '/users/1/edit?tab=profile&page=9', data: { page: 2 }, expected: '/users?status=active&page=2' },
        { trigger: 'promise', modalUrl: '/users?edit=1&status=pending', data: { status: 'archived' }, expected: '/users?status=archived' },
    ])('reloads the base query from the close $trigger of a form-landed modal at $modalUrl', async ({ trigger, modalUrl, data, expected }) => {
        const base = page('Users/Index', '/users?status=active')
        const direct = modalPage('Users/Edit', modalUrl, base.url)
        const { router, stack, swaps, requests, submit } = await boot(base, {
            [new URL(modalUrl, 'http://localhost').pathname]: direct,
            'POST /users': direct,
            '/users': ({ url }) => page('Users/Index', new URL(url).pathname + new URL(url).search),
        })

        await submit(base.url)
        const modal = stack.top()!
        const onBefore = vi.fn()
        const reload = () => router.reload({ only: ['users'], data, onBefore })

        if (trigger === 'callback') {
            const { watchModal } = await import('../../vue/src/context')
            cleanups.push(watchModal(modal, { close: reload }))
        } else {
            modal.closed.then(reload)
        }

        const requested = requests.length
        await modal.close()
        await flush()

        expect(requests.slice(requested)).toEqual([`GET ${expected}`])
        expect(onBefore).toHaveBeenCalledOnce()
        expect(swaps.at(-1)).toMatchObject({ component: 'Users/Index', url: expected })
        expect(window.location.pathname + window.location.search).toBe(expected)
    })

    it.each([
        { query: 'sort[0]=name&tags[]=modal', format: 'brackets' },
        { query: 'tags[]=modal&tags[]=private', format: 'indices' },
        { query: 'tag=first&tag=last', format: 'brackets' },
    ] as const)('leaves unchanged modal query fields out of the close reload after reserializing $query', async ({ query, format }) => {
        const base = page('Users/Index', '/users?status=active&tags[]=public')
        const direct = modalPage('Users/Edit', `/users/1/edit?${query}`, base.url)
        const { router, stack, requests, submit } = await boot(base, {
            'POST /users': direct,
            '/users': ({ url }) => page('Users/Index', new URL(url).pathname + new URL(url).search),
        })

        await submit(base.url)
        stack.top()!.closed.then(() => router.reload({ data: { page: 2 }, queryStringArrayFormat: format }))
        const requested = requests.length
        await stack.top()!.close()
        await flush()

        expect(requests.slice(requested)).toHaveLength(1)
        const url = new URL(requests.at(-1)!.slice('GET '.length), 'http://localhost')
        expect(url.pathname).toBe('/users')
        expect([...url.searchParams]).toEqual([
            ['status', 'active'],
            ['tags[]', 'public'],
            ['page', '2'],
        ])
        expect(window.location.search).toBe(url.search)
    })

    it('keeps nested query changes when a close reload targets the base instead of the modal URL', async () => {
        const base = page('Users/Index', '/users?status=active&filters[team]=support&tags[]=old')
        const direct = modalPage('Users/Edit', '/users/1/edit?tab=profile&filters[role]=guest&tags[]=modal', base.url)
        const { router, stack, requests, submit } = await boot(base, {
            'POST /users': direct,
            '/users': base,
            '/users/1/edit': direct,
        })

        await submit(base.url)
        stack.top()!.closed.then(() => router.reload({ data: { filters: { role: 'admin' }, tags: ['sales', 'billing'] } }))
        const requested = requests.length
        await stack.top()!.close()
        await flush()

        expect(requests.slice(requested)).toHaveLength(1)
        const url = new URL(requests.at(-1)!.slice('GET '.length), 'http://localhost')
        expect(url.pathname).toBe('/users')
        expect([...url.searchParams]).toEqual([
            ['status', 'active'],
            ['filters[role]', 'admin'],
            ['tags[]', 'sales'],
            ['tags[]', 'billing'],
        ])
    })

    it('keeps a query-method reload and its data when a form-landed modal closes', async () => {
        const base = page('Users/Index', '/users')
        const direct = modalPage('Users/Edit', '/users/1/edit', base.url)
        const { router, stack, requests, payloads, swaps, submit } = await boot(base, {
            'POST /users': direct,
            '/users': base,
            '/users/1/edit': direct,
        })

        await new Promise<void>((resolve) => router.query('/users', { term: 'invoice', statuses: ['overdue', 'draft'] }, { onFinish: () => resolve() }))
        await submit('/users')
        stack.top()!.closed.then(() => router.reload({ data: { page: 2 } }))
        const requested = requests.length
        await stack.top()!.close()
        await flush()

        expect(requests.slice(requested)).toEqual(['QUERY /users'])
        expect(payloads.at(-1)).toEqual({ term: 'invoice', statuses: ['overdue', 'draft'], page: 2 })
        expect(swaps.at(-1)).toMatchObject({ component: 'Users/Index', url: '/users' })

        router.reload()
        await flush()

        expect(requests.slice(requested)).toEqual(['QUERY /users', 'QUERY /users'])
        expect(payloads.at(-1)).toEqual({ term: 'invoice', statuses: ['overdue', 'draft'], page: 2 })
    })

    it('reloads the base page after closing a direct-visit modal before that page loaded', async () => {
        const base = page('Users/Index', '/users?status=active')
        const direct = modalPage('Users/Edit', '/users/1/edit?tab=profile', base.url)
        let baseResponse: PageResponse | Promise<PageResponse> = new Promise(() => {})
        const { stack, swaps, requests } = await boot(direct, {
            get '/users'() {
                return baseResponse
            },
            '/users/1/edit': direct,
        })
        const { putConfig } = await import('../config')
        putConfig({ reloadOnClose: true })
        baseResponse = base

        const requested = requests.length
        await stack.top()!.close()
        await flush()

        expect(requests.slice(requested)).toEqual(['GET /users?status=active', 'GET /users?status=active'])
        expect(swaps.at(-1)).toMatchObject({ component: 'Users/Index', url: base.url })
        expect(window.location.pathname + window.location.search).toBe(base.url)
    })

    it.each(['cached', 'in flight'])('waits for a base replacement from a prefetch that is %s before reloading', async (when) => {
        const base = page('Users/Index', '/users?status=active')
        const direct = modalPage('Users/Edit', '/users/1/edit', base.url)
        let baseResponse: PageResponse | Promise<PageResponse> = new Promise(() => {})
        const { router, stack, swaps, requests } = await boot(direct, {
            get '/users'() {
                return baseResponse
            },
            '/users/1/edit': direct,
        })
        const { putConfig } = await import('../config')
        putConfig({ reloadOnClose: true })
        let respond: (page: PageResponse) => void = () => {}
        baseResponse = new Promise((resolve) => (respond = resolve))
        router.prefetch(base.url)
        await flush()

        if (when === 'cached') {
            respond(base)
            await flush()
            expect(router.getCached(base.url)).toBeTruthy()
        } else {
            expect(router.getPrefetching(base.url)).toBeTruthy()
        }

        const requested = requests.length
        await stack.top()!.close()
        await flush()

        if (when === 'in flight') {
            expect(requests.slice(requested)).toEqual([])
            respond(base)
            await flush()
        }

        expect(requests.slice(requested)).toEqual(['GET /users?status=active'])
        expect(swaps.at(-1)).toMatchObject({ component: 'Users/Index', url: base.url })
        expect(window.location.pathname + window.location.search).toBe(base.url)
    })

    it('drops close reloads when the base replacement redirects to another page', async () => {
        const direct = modalPage('Users/Edit', '/users/1/edit', '/users')
        const responses = [new Promise<PageResponse>(() => {}), page('Auth/Login', '/login'), page('Users/Index', '/users')]
        const { stack, swaps, requests } = await boot(direct, {
            get '/users'() {
                return responses.shift()!
            },
            '/users/1/edit': direct,
        })
        const { putConfig } = await import('../config')
        putConfig({ reloadOnClose: true })

        const requested = requests.length
        await stack.top()!.close()
        await flush()

        expect(requests.slice(requested)).toEqual(['GET /users'])
        expect(swaps.at(-1)).toMatchObject({ component: 'Auth/Login', url: '/login' })
        expect(window.location.pathname).toBe('/login')
    })

    it('does not replay held reloads when another navigation interrupts the replacement of a direct-visit modal', async () => {
        const direct = modalPage('Users/Edit', '/users/1/edit', '/users')
        let baseResponse = new Promise<PageResponse>(() => {})
        const { stack, swaps, requests, visit } = await boot(direct, {
            get '/users'() {
                return baseResponse
            },
            '/users/1/edit': direct,
            '/dashboard': page('Dashboard', '/dashboard'),
        })
        const { putConfig } = await import('../config')
        putConfig({ reloadOnClose: true })

        await stack.top()!.close()
        await flush()
        const requested = requests.length
        let respond: (page: PageResponse) => void = () => {}
        baseResponse = new Promise((resolve) => (respond = resolve))

        await visit('/dashboard')
        respond(page('Users/Index', '/users', { refreshed: true }))
        await flush()

        expect(swaps.at(-1)).toMatchObject({ component: 'Dashboard', url: '/dashboard' })
        expect(requests.slice(requested)).toEqual(['GET /dashboard'])
        expect(window.location.pathname).toBe('/dashboard')
    })

    it.each(['another visit', 'cancelAll'])('lets the next page reload after %s cancels a cached replacement during component resolution', async (action) => {
        const direct = modalPage('Users/Edit', '/users/1/edit', '/users')
        let baseResponse: PageResponse | Promise<PageResponse> = new Promise(() => {})
        let resolveComponent: (() => void) | undefined
        let loadingComponent = false
        const { router, stack, swaps, requests, visit } = await boot(
            direct,
            {
                get '/users'() {
                    return baseResponse
                },
                '/dashboard': page('Dashboard', '/dashboard', { refreshed: true }),
            },
            () => {},
            (name) =>
                loadingComponent && name === 'Users/Index' ? new Promise((resolve) => (resolveComponent = () => resolve({ name }))) : Promise.resolve({ name }),
        )
        const { putConfig } = await import('../config')
        putConfig({ reloadOnClose: true })
        baseResponse = page('Users/Index', '/users')
        router.prefetch('/users')
        await flush()
        expect(router.getCached('/users')).toBeTruthy()

        loadingComponent = true
        await stack.top()!.close()
        await flush()
        expect(resolveComponent).toBeTypeOf('function')

        if (action === 'cancelAll') {
            router.cancelAll({ async: false })
            resolveComponent!()
            await flush()
            await visit('/dashboard')
        } else {
            const navigation = visit('/dashboard')
            resolveComponent!()
            await navigation
        }

        let reloaded: PageResponse | undefined
        const requested = requests.length
        router.reload({
            onSuccess: (page) => {
                reloaded = page as PageResponse
            },
        })
        await flush()

        expect(requests.slice(requested)).toEqual(['GET /dashboard'])
        expect(reloaded).toMatchObject({ component: 'Dashboard', props: { refreshed: true } })
        expect(swaps.at(-1)).toMatchObject({ component: 'Dashboard', url: '/dashboard' })
        expect(window.location.pathname).toBe('/dashboard')
    })

    it.each(['location', 'httpException'] as const)('lets the next page reload after a cached replacement is stopped by %s', async (event) => {
        const direct = modalPage('Users/Edit', '/users/1/edit', '/users')
        let baseResponse: ServerResponse | Promise<ServerResponse> = new Promise(() => {})
        const { router, stack, swaps, requests, visit } = await boot(direct, {
            get '/users'() {
                return baseResponse
            },
            '/dashboard': page('Dashboard', '/dashboard'),
        })
        const { putConfig } = await import('../config')
        putConfig({ reloadOnClose: true })
        cleanups.push(router.on(event, () => false))
        baseResponse =
            event === 'location'
                ? { status: 409, data: '', headers: { 'x-inertia-location': 'https://example.com/login' } }
                : { status: 403, data: JSON.stringify(page('Errors/Forbidden', '/users')), headers: { 'x-inertia': 'true' } }
        router.prefetch('/users')
        await flush()
        expect(router.getCached('/users')).toBeTruthy()

        await stack.top()!.close()
        await flush()
        await visit('/dashboard')
        const requested = requests.length
        router.reload()
        await flush()

        expect(requests.slice(requested)).toEqual(['GET /dashboard'])
        expect(swaps.at(-1)).toMatchObject({ component: 'Dashboard', url: '/dashboard' })
        expect(window.location.pathname).toBe('/dashboard')
    })

    it.each(['network', 'cached'])('reloads the base page after its %s replacement redirects to that page with a fragment', async (source) => {
        const direct = modalPage('Users/Edit', '/users/1/edit', '/users')
        let finishRedirect: (page: PageResponse) => void = () => {}
        const responses: Array<ServerResponse | Promise<ServerResponse>> = [
            new Promise(() => {}),
            '/users#top',
            new Promise((resolve) => (finishRedirect = resolve)),
            page('Users/Index', '/users', { refreshed: true }),
        ]
        const { router, stack, requests, swaps } = await boot(direct, {
            get '/users'() {
                return responses.shift()!
            },
        })
        const { putConfig } = await import('../config')
        putConfig({ reloadOnClose: true })
        let refreshed = false
        cleanups.push(
            router.on('success', (event) => {
                refreshed = event.detail.page.props.refreshed === true
            }),
        )

        if (source === 'cached') {
            router.prefetch('/users')
            await flush()
            expect(router.getCached('/users')).toBeTruthy()
        }

        const requested = requests.length
        await stack.top()!.close()
        await flush()

        expect(requests.slice(requested)).toEqual(source === 'cached' ? ['GET /users'] : ['GET /users', 'GET /users'])
        expect(refreshed).toBe(false)
        finishRedirect(page('Users/Index', '/users'))
        await flush()

        expect(requests.slice(requested)).toEqual(source === 'cached' ? ['GET /users', 'GET /users'] : ['GET /users', 'GET /users', 'GET /users'])
        expect(refreshed).toBe(true)
        expect(swaps.at(-1)).toMatchObject({ component: 'Users/Index', url: '/users#top' })
        expect(window.location.pathname + window.location.hash).toBe('/users#top')
        expect(stack.hasOpenModals()).toBe(false)
    })

    it('waits for the base replacement before reloading beneath a new navigate modal', async () => {
        const direct = modalPage('Users/Edit', '/users/1/edit', '/users')
        let finishReplacement: (page: PageResponse) => void = () => {}
        const responses = [
            new Promise<PageResponse>(() => {}),
            new Promise<PageResponse>((resolve) => (finishReplacement = resolve)),
            page('Users/Index', '/users', { refreshed: true }),
        ]
        const { router, stack, requests, swaps, visitModal } = await boot(direct, {
            get '/users'() {
                return responses.shift()!
            },
            '/roles/create': modalPage('Roles/Create', '/roles/create', '/users'),
        })
        const { putConfig } = await import('../config')
        putConfig({ reloadOnClose: true })
        let refreshed = false
        cleanups.push(
            router.on('success', (event) => {
                refreshed = event.detail.page.props.refreshed === true
            }),
        )

        await stack.top()!.close()
        await flush()
        const requested = requests.length
        const modal = await visitModal('/roles/create', { navigate: true })
        await flush()

        expect(requests.slice(requested)).toEqual(['GET /roles/create'])
        expect(refreshed).toBe(false)
        finishReplacement(page('Users/Index', '/users'))
        await flush()
        await flush()

        expect(requests.slice(requested)).toEqual(['GET /roles/create', 'GET /users'])
        expect(refreshed).toBe(true)
        expect(stack.top()).toBe(modal)
        expect(modal.isOpen).toBe(true)
        expect(swaps.at(-1)).toMatchObject({ component: 'Users/Index', url: '/roles/create' })
        expect(window.location.pathname).toBe('/roles/create')
    })

    it.each(['before starting', 'before starting from prefetch', 'in flight'])(
        'lets the next page reload after canceling a modal replacement %s',
        async (when) => {
            const direct = modalPage('Users/Edit', '/users/1/edit', '/users')
            let baseResponse: PageResponse | Promise<PageResponse> = new Promise(() => {})
            const { router, stack, swaps, requests, visit } = await boot(direct, {
                get '/users'() {
                    return baseResponse
                },
                '/users/1/edit': direct,
                '/dashboard': page('Dashboard', '/dashboard'),
            })
            const { putConfig } = await import('../config')
            putConfig({ reloadOnClose: true })

            if (when === 'before starting from prefetch') {
                baseResponse = page('Users/Index', '/users')
                router.prefetch('/users')
                await flush()
                expect(router.getCached('/users')).toBeTruthy()
            }

            const remove = router.on('before', (event) => {
                if (when !== 'in flight' && !event.detail.visit.async && event.detail.visit.url.pathname === '/users') {
                    return false
                }
            })
            cleanups.push(remove)

            const closing = requests.length
            await stack.top()!.close()
            await flush()

            if (when === 'in flight') {
                const requested = requests.length
                router.cancelAll({ async: false })
                await flush()

                expect(requests.slice(requested)).toEqual([])
            } else {
                expect(requests.slice(closing)).toEqual([])
            }

            remove()
            await visit('/dashboard')
            const requested = requests.length
            router.reload()
            await flush()

            expect(requests.slice(requested)).toEqual(['GET /dashboard'])
            expect(swaps.at(-1)).toMatchObject({ component: 'Dashboard', url: '/dashboard' })
            expect(window.location.pathname).toBe('/dashboard')
        },
    )

    it('keeps the page beneath a modal mounted when a form in the modal redirects back to it with errors', async () => {
        const { stack, swaps, visitModal, submit } = await boot(page('Users/Index', '/users'), {
            '/users/create': modalPage('Users/Create', '/users/create', '/users'),
            '/users/store': modalPage('Users/Create', '/users/create', '/users', { errors: { name: 'The name field is required.' } }),
        })

        const modal = await visitModal('/users/create')
        await flush()
        const swapped = swaps.length

        await submit('/users/store')

        expect(stack.modals).toEqual([modal])
        expect(modal.props.errors).toEqual({ name: 'The name field is required.' })
        expect(swaps.slice(swapped).map(({ component, preserveState }) => [component, preserveState])).toEqual([
            ['Users/Index', true],
            ['Users/Index', true],
        ])
    })

    it('keeps the page beneath while the onSuccess callback of the submission updates its props', async () => {
        const { router, stack, swaps, requests, submit } = await boot(page('Users/Index', '/users'), {
            '/users/invite': modalPage('Users/Invite', '/users/invite', '/users'),
        })

        await submit(
            '/users/invite',
            () =>
                new Promise<void>((resolve) =>
                    router.replace({ props: (props) => ({ ...props, saved: true }), preserveState: true, onFinish: () => resolve() }),
                ),
        )

        expect(stack.modals.map((modal) => modal.page!.component)).toEqual(['Users/Invite'])
        expect(requests).toEqual(['POST /users/invite'])
        expect(swaps.every(({ preserveState }) => preserveState)).toBe(true)
    })

    it('opens the modal page a submission reaches through a redirect to a URL with a fragment', async () => {
        const { stack, submit } = await boot(page('Users/Index', '/users'), {
            '/users/save': '/users/invite#code',
            '/users/invite': modalPage('Users/Invite', '/users/invite', '/users'),
        })

        await submit('/users/save')

        expect(stack.modals.map((modal) => modal.page!.component)).toEqual(['Users/Invite'])
    })

    it('leaves the modal page a submission landed on once its onSuccess callback visits another page', async () => {
        const { router, stack, submit } = await boot(page('Users/Index', '/users'), {
            '/users/invite': modalPage('Users/Invite', '/users/invite', '/users'),
        })

        await submit(
            '/users/invite',
            () => new Promise<void>((resolve) => router.push({ component: 'Dashboard', url: '/dashboard', props: { errors: {} }, onFinish: () => resolve() })),
        )

        expect(stack.hasOpenModals()).toBe(false)
        expect(window.location.pathname).toBe('/dashboard')
    })

    it('opens the modal page a client visit in the onSuccess callback of the submission renders instead', async () => {
        const { router, stack, submit } = await boot(page('Users/Index', '/users'), {
            '/users/invite': modalPage('Users/Invite', '/users/invite', '/users'),
        })

        await submit(
            '/users/invite',
            () =>
                new Promise<void>((resolve) =>
                    router.replace({
                        component: 'Users/Index',
                        url: '/users/invite',
                        props: { errors: {}, step: 'review', _inertiaui_modal: { baseUrl: '/users', replace: false } },
                        preserveState: true,
                        onFinish: () => resolve(),
                    }),
                ),
        )

        expect(stack.modals.map((modal) => [modal.page!.component, modal.props.step])).toEqual([['Users/Index', 'review']])
    })

    it('keeps the page beneath for a submission while another submission is rejected before it starts', async () => {
        let respond: (page: PageResponse) => void = () => {}
        const { router, stack, submit } = await boot(page('Users/Index', '/users'), {
            '/users/invite': new Promise((resolve) => (respond = resolve)),
        })

        const submitted = submit('/users/invite')
        await flush()
        // Such as a guard against double submissions
        const stop = router.on('before', (event) => event.detail.visit.method !== 'post')
        router.post('/users/invite')
        stop()
        respond(modalPage('Users/Invite', '/users/invite', '/users'))
        await submitted

        expect(stack.modals.map((modal) => modal.page!.component)).toEqual(['Users/Invite'])
    })

    it('leaves the response of another visit alone while a submission is under way', async () => {
        let respond: (page: PageResponse) => void = () => {}
        const { router, stack, submit } = await boot(page('Users/Index', '/users'), {
            '/users': modalPage('Users/Upgrade', '/users/upgrade', '/users'),
            '/users/save': new Promise((resolve) => (respond = resolve)),
        })

        const submitted = submit('/users/save')
        await flush()
        await new Promise<void>((resolve) => router.reload({ onFinish: () => resolve() }))
        respond(page('Users/Index', '/users', { saved: true }))
        await submitted

        expect(stack.hasOpenModals()).toBe(false)
    })

    it('renders the modal page a link lands on over the page it was made from as before', async () => {
        const { stack, swaps, visit } = await boot(page('Users/Index', '/users'), {
            '/users/1/edit': modalPage('Users/Edit', '/users/1/edit', '/users', { user: { id: 1 } }),
        })

        const landed = await visit('/users/1/edit')

        expect(stack.modals.map((modal) => modal.page!.component)).toEqual(['Users/Edit'])
        expect(swaps[1]).toMatchObject({ component: 'Users/Edit', preserveState: false })
        expect(landed).toMatchObject({ component: 'Users/Edit', props: { user: { id: 1 } } })
    })

    it.each(['visit', 'submit'] as const)('opens the modal page a %s lands on when the page beneath remembers state while it renders', async (action) => {
        // Inertia copies its page when it remembers state, as useRemember() does when a page mounts
        let router: Awaited<ReturnType<typeof boot>>['router'] | undefined
        const booted = await boot(page('Users/Index', '/users'), { '/users/1/edit': modalPage('Users/Edit', '/users/1/edit', '/users') }, (swap) => {
            if (swap.component === 'Users/Index') {
                router?.remember({ name: 'Ann' }, 'users-form')
            }
        })
        router = booted.router

        await booted[action]('/users/1/edit')

        expect(booted.stack.modals.map((modal) => modal.page!.component)).toEqual(['Users/Edit'])
    })

    it('leaves a prefetched modal page as the server sent it, for the next visit that uses it', async () => {
        const { router, visit } = await boot(page('Users/Index', '/users'), {
            '/users/1/edit': modalPage('Users/Edit', '/users/1/edit', '/users', { user: { id: 1 } }),
        })

        router.prefetch('/users/1/edit', {}, { cacheFor: '1m' })
        await flush()
        await visit('/users/1/edit')

        expect((await router.getCached('/users/1/edit')!.response).getPageResponse()).toMatchObject({
            component: 'Users/Edit',
            props: { user: { id: 1 }, _inertiaui_modal: { baseUrl: '/users' } },
        })
    })

    it('carries the remembered state of the page beneath into the history entry of the modal page a form lands on', async () => {
        let router: Awaited<ReturnType<typeof boot>>['router'] | undefined
        const booted = await boot(
            page('Dashboard', '/dashboard'),
            {
                '/users': page('Users/Index', '/users'),
                '/users/invite': modalPage('Users/Invite', '/users/invite', '/users'),
            },
            (swap) => {
                if (swap.component === 'Users/Index' && !swap.preserveState) {
                    router?.remember({ name: '' }, 'users-form')
                }
            },
        )
        router = booted.router

        await booted.visit('/users')
        // Typed into the form once the page rendered
        router.remember({ name: 'Ann' }, 'users-form')
        await booted.submit('/users/invite')

        expect(booted.stack.modals.map((modal) => modal.page!.component)).toEqual(['Users/Invite'])
        expect(router.restore('users-form')).toEqual({ name: 'Ann' })
    })

    it.each([false, true])('reloads the page and every open URL-backed modal without leaving the stack (navigate: %s)', async (navigate) => {
        let revision = 1
        const { router, stack, visitModal, requests } = await boot(page('Users/Index', '/users?page=2', { revision }), {
            '/users': () => page('Users/Index', '/users?page=2', { revision }),
            '/users/1/edit': () => modalPage('Users/Edit', '/users/1/edit', '/users?page=2', { revision }),
            '/roles/create': () => modalPage('Roles/Create', '/roles/create', '/users?page=2', { revision }),
        })
        const first = await visitModal('/users/1/edit', { navigate })
        const second = await visitModal('/roles/create', { navigate })
        const local = await visitModal({ name: 'Local' }, { props: { draft: 'Unsaved' } })
        await flush()
        const url = window.location.href
        const requested = requests.length
        const updated: PageResponse[] = []
        router.on('success', (event) => updated.push(event.detail.page as unknown as PageResponse))
        revision = 2

        const { reloadAll } = await import('../engine')
        reloadAll()
        await flush()

        expect(requests.slice(requested).sort()).toEqual(['GET /roles/create', 'GET /users/1/edit', 'GET /users?page=2'])
        expect(first.props.revision).toBe(2)
        expect(second.props.revision).toBe(2)
        expect(updated.at(-1)?.props.revision).toBe(2)
        expect(stack.modals).toEqual([first, second, local])
        expect(local.props.draft).toBe('Unsaved')
        expect(window.location.href).toBe(url)
    })

    it('reloads the modal without duplicating a base request that still shows the skeleton', async () => {
        const direct = modalPage('Users/Edit', '/users/1/edit', '/users')
        let respond: (response: PageResponse) => void = () => {}
        const { stack, requests } = await boot(direct, {
            '/users': () => new Promise<PageResponse>((resolve) => (respond = resolve)),
            '/users/1/edit': direct,
        })
        const modal = stack.top()!
        const requested = requests.length

        const { reloadAll } = await import('../engine')
        reloadAll()
        await flush()
        const additional = requests.slice(requested)
        respond(page('Users/Index', '/users'))
        await flush()

        expect(additional).toEqual(['GET /users/1/edit'])
        expect(modal.isOpen).toBe(true)
        expect(window.location.pathname).toBe('/users/1/edit')
    })

    it.each(['only', 'except'] as const)('partially reloads every component with its own partial headers (%s)', async (option) => {
        let revision = 1
        const headers: Record<string, string>[] = []
        const response =
            (component: string, url: string, modal = false) =>
            (request: HttpRequestConfig) => {
                headers.push(request.headers as Record<string, string>)
                const props = revision === 1 ? { count: 1, title: 'Original' } : { count: 2 }

                return modal ? modalPage(component, url, '/users', props) : page(component, url, props)
            }
        const { router, visitModal } = await boot(page('Users/Index', '/users', { count: 1, title: 'Original' }), {
            '/users': response('Users/Index', '/users'),
            '/users/1/edit': response('Users/Edit', '/users/1/edit', true),
            '/roles/create': response('Roles/Create', '/roles/create', true),
        })
        const first = await visitModal('/users/1/edit')
        const second = await visitModal('/roles/create')
        const updated: PageResponse[] = []
        router.on('success', (event) => updated.push(event.detail.page as unknown as PageResponse))
        headers.length = 0
        revision = 2

        const { reloadAll } = await import('../engine')
        reloadAll(option === 'only' ? { only: ['count'] } : { except: ['title'] })
        await flush()

        expect(headers.map((header) => header['X-Inertia-Partial-Component']).sort()).toEqual(['Roles/Create', 'Users/Edit', 'Users/Index'])
        expect(
            headers.every(
                (header) => header[option === 'only' ? 'X-Inertia-Partial-Data' : 'X-Inertia-Partial-Except'] === (option === 'only' ? 'count' : 'title'),
            ),
        ).toBe(true)
        expect(first.props).toMatchObject({ count: 2, title: 'Original' })
        expect(second.props).toMatchObject({ count: 2, title: 'Original' })
        expect(updated.at(-1)?.props).toMatchObject({ count: 2, title: 'Original' })
    })

    it.each(['inertia', 'html', 'rejected'] as const)('closes only the unavailable modal on an opted-in status, bypassing its guard (%s)', async (format) => {
        let gone = false
        let count = 1
        const { stack, visitModal, requests } = await boot(page('Users/Index', '/users'), {
            '/users': page('Users/Index', '/users'),
            '/users/1/edit': () => {
                if (!gone) {
                    return modalPage('Users/Edit', '/users/1/edit', '/users')
                }

                const response = {
                    status: 404,
                    data: format === 'html' ? '<h1>Not found</h1>' : page('Error', '/users/1/edit'),
                    headers: format === 'html' ? {} : { 'x-inertia': 'true' },
                }

                if (format === 'rejected') {
                    throw Object.assign(new Error('Not found'), { response })
                }

                return response
            },
            '/roles/create': () => modalPage('Roles/Create', '/roles/create', '/users', { count: count++ }),
        })
        const beforeClose = vi.fn(async () => false)
        const first = await visitModal('/users/1/edit', { navigate: true, beforeClose, config: { reloadOnClose: 'all' } })
        const child = await visitModal('/roles/create', { navigate: true, beforeClose: () => false })
        await flush()
        const exception = vi.fn()
        document.addEventListener('inertia:httpException', exception)
        cleanups.push(() => document.removeEventListener('inertia:httpException', exception))
        const requested = requests.length
        gone = true

        const { reloadAll } = await import('../engine')
        reloadAll({ closeOnError: [404] })
        await flush()

        expect(first.isOpen).toBe(false)
        expect(await first.closed).toEqual({ reason: 'error', result: undefined })
        expect(beforeClose).toHaveBeenCalledWith(expect.objectContaining({ reason: 'error', cancelable: false }))
        expect(stack.modals).toEqual([child])
        expect(child.props.count).toBe(2)
        expect(exception).not.toHaveBeenCalled()
        expect(document.querySelector('#inertia-error-dialog')).toBeNull()
        expect(requests.slice(requested).sort()).toEqual(['GET /roles/create', 'GET /users', 'GET /users/1/edit'])
        expect(window.location.pathname).toBe('/roles/create')
    })

    it.each([false, true])('closes only the unavailable modal when its deferred reload returns an opted-in error (navigate: %s)', async (navigate) => {
        let reloading = false
        const { stack, visitModal, swaps } = await boot(page('Users/Index', '/users'), {
            '/users': page('Users/Index', '/users'),
            '/users/1': modalPage('Users/Details', '/users/1', '/users'),
            '/users/1/edit': (request) =>
                !reloading
                    ? modalPage('Users/Edit', '/users/1/edit', '/users')
                    : request.headers?.['X-Inertia-Partial-Data'] === 'roles'
                      ? { status: 404, data: page('Error', '/users/1/edit'), headers: { 'x-inertia': 'true' } }
                      : modalPage('Users/Edit', '/users/1/edit', '/users', {}, { deferredProps: { default: ['roles'] } }),
        })
        const parent = await visitModal('/users/1', { navigate })
        const child = await visitModal('/users/1/edit', { navigate })
        await flush()
        reloading = true

        const { reloadAll } = await import('../engine')
        reloadAll({ closeOnError: [404] })
        await flush()

        expect(stack.modals).toEqual([parent])
        expect(await child.closed).toEqual({ reason: 'error', result: undefined })
        expect(swaps.at(-1)?.component).toBe('Users/Index')
        expect(window.location.pathname).toBe(navigate ? '/users/1' : '/users')
    })

    it('waits for an opted-in deferred error to close the last navigate modal before refreshing the base', async () => {
        let reloading = false
        let respond: (response: HttpResponse) => void = () => {}
        const { router, stack, visitModal, requests } = await boot(page('Users/Index', '/users', { revision: 1 }), {
            '/users': page('Users/Index', '/users', { revision: 2 }),
            '/users/1/edit': (request) =>
                !reloading
                    ? modalPage('Users/Edit', '/users/1/edit', '/users')
                    : request.headers?.['X-Inertia-Partial-Data'] === 'roles'
                      ? new Promise<HttpResponse>((resolve) => (respond = resolve))
                      : modalPage('Users/Edit', '/users/1/edit', '/users', {}, { deferredProps: { default: ['roles'] } }),
        })
        const modal = await visitModal('/users/1/edit', { navigate: true })
        await flush()
        const updated: PageResponse[] = []
        router.on('success', (event) => updated.push(event.detail.page as unknown as PageResponse))
        const requested = requests.length
        reloading = true

        const { reloadAll } = await import('../engine')
        reloadAll({ closeOnError: [404] })
        await flush()
        expect(requests.slice(requested)).toEqual(['GET /users/1/edit', 'GET /users/1/edit'])

        respond({ status: 404, data: page('Error', '/users/1/edit'), headers: { 'x-inertia': 'true' } })
        await flush()

        expect(await modal.closed).toEqual({ reason: 'error', result: undefined })
        expect(stack.modals).toEqual([])
        expect(updated.at(-1)?.props.revision).toBe(2)
        expect(window.location.pathname).toBe('/users')
        expect(requests.slice(requested)).toEqual(['GET /users/1/edit', 'GET /users/1/edit', 'GET /users'])
    })

    it.each(['manual', 'close'] as const)('refreshes the base page after an unavailable last navigate modal closes (%s)', async (trigger) => {
        let gone = false
        let respond: (response: PageResponse) => void = () => {}
        const { router, stack, visitModal } = await boot(page('Users/Index', '/users', { revision: 1 }), {
            '/users': () => new Promise<PageResponse>((resolve) => (respond = resolve)),
            '/users/1/edit': () =>
                gone
                    ? { status: 404, data: page('Error', '/users/1/edit'), headers: { 'x-inertia': 'true' } }
                    : modalPage('Users/Edit', '/users/1/edit', '/users'),
        })
        const modal = await visitModal('/users/1/edit', { navigate: true })
        const confirmation =
            trigger === 'close' ? await visitModal({ name: 'Confirm' }, { config: { reloadOnClose: { all: true, closeOnError: [404] } } }) : null
        await flush()
        const updated: PageResponse[] = []
        router.on('success', (event) => updated.push(event.detail.page as unknown as PageResponse))
        gone = true

        const { reloadAll } = await import('../engine')

        if (confirmation) {
            await confirmation.close()
        } else {
            reloadAll({ closeOnError: [404] })
        }

        await flush()
        expect(modal.isOpen).toBe(false)
        respond(page('Users/Index', '/users', { revision: 2 }))
        await flush()

        expect(stack.modals).toEqual([])
        expect(updated.at(-1)?.props.revision).toBe(2)
        expect(window.location.pathname).toBe('/users')
    })

    it('does not reload a different page the user visits while the modals reload', async () => {
        let reloading = false
        let respond: (response: PageResponse) => void = () => {}
        const { stack, visitModal, visit, requests } = await boot(page('Users/Index', '/users'), {
            '/users': page('Users/Index', '/users'),
            '/users/1/edit': () =>
                reloading ? new Promise<PageResponse>((resolve) => (respond = resolve)) : modalPage('Users/Edit', '/users/1/edit', '/users'),
            '/dashboard': page('Dashboard', '/dashboard'),
        })
        await visitModal('/users/1/edit')
        reloading = true
        const requested = requests.length

        const { reloadAll } = await import('../engine')
        reloadAll()
        await visit('/dashboard')
        respond(modalPage('Users/Edit', '/users/1/edit', '/users'))
        await flush()

        expect(requests.slice(requested)).toEqual(['GET /users/1/edit', 'GET /dashboard'])
        expect(stack.modals).toEqual([])
        expect(window.location.pathname).toBe('/dashboard')
    })

    it.each(['Dashboard', 'Users/Index'])('drops a pending base reload after leaving for %s and returning to the same URL', async (component) => {
        let reloading = false
        let respond: (response: PageResponse) => void = () => {}
        const { visitModal, visit, requests } = await boot(page('Users/Index', '/users'), {
            '/users': page('Users/Index', '/users'),
            '/users/1/edit': () =>
                reloading ? new Promise<PageResponse>((resolve) => (respond = resolve)) : modalPage('Users/Edit', '/users/1/edit', '/users'),
            '/archived-users': page(component, '/archived-users'),
        })
        await visitModal('/users/1/edit')
        reloading = true

        const { reloadAll } = await import('../engine')
        reloadAll()
        await visit('/archived-users')
        await visit('/users')
        const requested = requests.length
        respond(modalPage('Users/Edit', '/users/1/edit', '/users'))
        await flush()

        expect(requests.slice(requested)).toEqual([])
        expect(window.location.pathname).toBe('/users')
    })

    it('drops a pending base reload while a modal on another base page loads', async () => {
        let reloading = false
        let respond: (response: PageResponse) => void = () => {}
        let respondBase: (response: PageResponse) => void = () => {}
        const { visitModal, visit, requests } = await boot(page('Users/Index', '/users'), {
            '/users': page('Users/Index', '/users'),
            '/users/1/edit': () =>
                reloading ? new Promise<PageResponse>((resolve) => (respond = resolve)) : modalPage('Users/Edit', '/users/1/edit', '/users'),
            '/projects/1/edit': modalPage('Projects/Edit', '/projects/1/edit', '/projects'),
            '/projects': () => new Promise<PageResponse>((resolve) => (respondBase = resolve)),
        })
        await visitModal('/users/1/edit')
        reloading = true

        const { reloadAll } = await import('../engine')
        reloadAll()
        await visit('/projects/1/edit')
        const requested = requests.length
        respond(modalPage('Users/Edit', '/users/1/edit', '/users'))
        await flush()
        const additional = requests.slice(requested)
        respondBase(page('Projects/Index', '/projects'))
        await flush()

        expect(additional).toEqual([])
        expect(window.location.pathname).toBe('/projects/1/edit')
    })

    it('still refreshes the base after its props changed while the modals reloaded', async () => {
        let reloading = false
        let respond: (response: PageResponse) => void = () => {}
        let revision = 1
        const { router, visitModal, requests } = await boot(page('Users/Index', '/users', { revision: 0 }), {
            '/users': () => page('Users/Index', '/users', { revision: revision++ }),
            '/users/1/edit': () =>
                reloading ? new Promise<PageResponse>((resolve) => (respond = resolve)) : modalPage('Users/Edit', '/users/1/edit', '/users'),
        })
        const modal = await visitModal('/users/1/edit', { navigate: true })
        await flush()
        const updated: PageResponse[] = []
        router.on('success', (event) => updated.push(event.detail.page as unknown as PageResponse))
        reloading = true
        const requested = requests.length

        const { reloadAll } = await import('../engine')
        reloadAll()
        router.reload({ only: ['revision'] })
        await flush()
        expect(updated.at(-1)?.props.revision).toBe(1)
        respond(modalPage('Users/Edit', '/users/1/edit', '/users'))
        await flush()

        expect(requests.slice(requested)).toEqual(['GET /users/1/edit', 'GET /users', 'GET /users'])
        expect(updated.at(-1)?.props.revision).toBe(2)
        expect(modal.isOpen).toBe(true)
        expect(window.location.pathname).toBe('/users/1/edit')
    })

    it.each([
        { status: 404, closeOnError: undefined },
        { status: 403, closeOnError: [404] },
        { status: 500, closeOnError: [404] },
    ])('keeps the usual error handling unless the status was opted in ($status, $closeOnError)', async ({ status, closeOnError }) => {
        let failed = false
        const { stack, visitModal, swaps } = await boot(page('Users/Index', '/users'), {
            '/users': page('Users/Index', '/users'),
            '/users/1/edit': () =>
                failed
                    ? { status, data: page('Error', '/users/1/edit'), headers: { 'x-inertia': 'true' } }
                    : modalPage('Users/Edit', '/users/1/edit', '/users'),
        })
        const modal = await visitModal('/users/1/edit')
        failed = true

        const { reloadAll } = await import('../engine')
        reloadAll({ closeOnError })
        await flush()

        expect(await modal.closed).toEqual({ reason: 'navigation', result: undefined })
        expect(stack.modals).toEqual([])
        expect(swaps.at(-1)?.component).toBe('Error')
    })

    it('merges close-on-error options and reloads each target only once when several modals reload the whole stack on close', async () => {
        let revision = 1
        const { stack, visitModal, requests, router } = await boot(page('Users/Index', '/users', { revision }), {
            '/users': () => page('Users/Index', '/users', { revision }),
            '/users/1/edit': () =>
                revision === 1
                    ? modalPage('Users/Edit', '/users/1/edit', '/users', { revision })
                    : { status: 404, data: page('Error', '/users/1/edit'), headers: { 'x-inertia': 'true' } },
            '/roles/create': () => modalPage('Roles/Create', '/roles/create', '/users', { revision }),
        })
        const first = await visitModal('/users/1/edit')
        const second = await visitModal('/roles/create')
        const third = await visitModal({ name: 'Review' }, { config: { reloadOnClose: 'all' } })
        await visitModal({ name: 'Confirm' }, { config: { reloadOnClose: { all: true, only: ['revision'], closeOnError: [404] } } })
        const updated: PageResponse[] = []
        router.on('success', (event) => updated.push(event.detail.page as unknown as PageResponse))
        const requested = requests.length
        revision = 2

        await third.close()
        await flush()

        expect(requests.slice(requested).sort()).toEqual(['GET /roles/create', 'GET /users', 'GET /users/1/edit'])
        expect(stack.modals).toEqual([second])
        expect(await first.closed).toEqual({ reason: 'error', result: undefined })
        expect(second.props.revision).toBe(2)
        expect(updated.at(-1)?.props.revision).toBe(2)
    })

    it('opens a modal that loads longer than the progress delay when the progress bar is off', async () => {
        // Without setupProgress(), as createInertiaApp() leaves the progress bar with progress: false
        const slow = (response: PageResponse) => new Promise<PageResponse>((resolve) => setTimeout(() => resolve(response), 600))
        const { stack, visitModal } = await boot(page('Users/Index', '/users'), {
            get '/users/create'() {
                return slow(modalPage('Users/Create', '/users/create', '/users'))
            },
            get '/users/invite'() {
                return slow(modalPage('Users/Invite', '/users/invite', '/users'))
            },
        })

        const modal = await visitModal('/users/create')
        // Another one, once the first found the progress bar off
        const nested = await visitModal('/users/invite')
        await flush()

        expect(stack.modals).toEqual([modal, nested])
        expect(document.getElementById('nprogress')).toBeNull()
    })

    it.each([false, true])(
        'goes back over the pending entry of a navigate modal that closes, not over the entry beneath (encrypted=%s)',
        async (encryptHistory) => {
            let finishPush: (component: { name: string }) => void = () => {}
            const pending = new Promise<{ name: string }>((resolve) => (finishPush = resolve))
            let slow = false
            let blocked = false
            const { visitModal } = await boot(
                page('Users/Index', '/users', {}, { encryptHistory }),
                { '/users/1/edit': modalPage('Users/Edit', '/users/1/edit', '/users') },
                () => {},
                async (name) => {
                    if (slow && name === 'Users/Index') {
                        blocked = true

                        return pending
                    }

                    return { name }
                },
            )
            const steps: Array<[number | undefined, string]> = []
            vi.spyOn(window.history, 'go').mockImplementation((delta) => steps.push([delta, window.location.pathname]))
            slow = true

            const modal = await visitModal('/users/1/edit', { navigate: true })
            await vi.waitFor(() => expect(blocked).toBe(true))
            await modal.close()
            await flush()
            const earlySteps = [...steps]
            finishPush({ name: 'Users/Index' })
            await vi.waitFor(() => expect(steps).toEqual([[-1, '/users/1/edit']]))

            expect(earlySteps).toEqual([])
        },
    )

    it.each([false, true])('holds a close reload until the pending modal entry is written (encrypted=%s)', async (encryptHistory) => {
        const base = page('Users/Index', '/users', {}, { encryptHistory })
        let finishPush: (component: { name: string }) => void = () => {}
        const pending = new Promise<{ name: string }>((resolve) => (finishPush = resolve))
        let slow = false
        let blocked = false
        const { router, visitModal, requests, swaps } = await boot(
            base,
            { '/users': base, '/users/1/edit': modalPage('Users/Edit', '/users/1/edit', '/users') },
            () => {},
            async (name) => {
                if (slow && name === 'Users/Index' && !blocked) {
                    blocked = true

                    return pending
                }

                return { name }
            },
        )
        const go = window.history.go.bind(window.history)
        const steps: Array<[number | undefined, string]> = []
        vi.spyOn(window.history, 'go').mockImplementation((delta) => {
            steps.push([delta, window.location.pathname])
            go(delta!)
        })
        slow = true

        const modal = await visitModal('/users/1/edit', { navigate: true, onClose: () => router.reload() })
        await vi.waitFor(() => expect(blocked).toBe(true))
        await modal.close()
        await flush()
        const earlyRequests = [...requests]
        finishPush({ name: 'Users/Index' })
        await vi.waitFor(() => expect(window.location.pathname).toBe('/users'))
        await flush()

        expect(earlyRequests).toEqual(['GET /users/1/edit'])
        expect(steps).toEqual([[-1, '/users/1/edit']])
        expect(requests).toEqual(['GET /users/1/edit', 'GET /users'])
        expect(swaps.at(-1)).toMatchObject({ component: 'Users/Index', url: '/users' })
    })

    it.each([false, true])('allows later modal closes after a synchronous component resolver error (queued=%s)', async (queued) => {
        let mode: 'ready' | 'delay' | 'fail' = 'ready'
        let finishPush: (component: { name: string }) => void = () => {}
        const pending = new Promise<{ name: string }>((resolve) => (finishPush = resolve))
        const failure = new Error('Unable to resolve component')
        // Validation errors still write an entry, through the router's onError rather than onSuccess.
        const base = page('Users/Index', '/users', { errors: queued ? { name: 'Please enter a name.' } : {} })
        const { visitModal, visit, swaps } = await boot(
            page('Dashboard', '/dashboard'),
            {
                '/users': base,
                '/users/1/edit': modalPage('Users/Edit', '/users/1/edit', '/users'),
                '/users/1/roles': modalPage('Users/Roles', '/users/1/roles', '/users'),
                '/users/2/edit': modalPage('Users/Edit', '/users/2/edit', '/users'),
            },
            () => {},
            (name) => {
                if (name === 'Users/Index' && mode === 'delay') {
                    mode = 'fail'

                    return pending
                }

                if (name === 'Users/Index' && mode === 'fail') {
                    mode = 'ready'
                    throw failure
                }

                return Promise.resolve({ name })
            },
        )
        await visit('/users')
        const errors: unknown[] = []
        const onRejection = (error: unknown) => errors.push(error)
        // Inertia propagates client-visit failures as unhandled rejections. Only the intentional failure is expected.
        process.on('unhandledRejection', onRejection)

        try {
            mode = queued ? 'delay' : 'fail'
            const first = await visitModal('/users/1/edit', { navigate: true })
            const second = queued ? await visitModal('/users/1/roles', { navigate: true }) : null
            finishPush({ name: 'Users/Index' })
            await vi.waitFor(() => expect(errors).toEqual([failure]))

            await second?.close()
            await first.close()
            await vi.waitFor(() => expect(window.location.pathname).toBe('/users'))
            const next = await visitModal('/users/2/edit', { navigate: true })
            await vi.waitFor(() => expect(window.location.pathname).toBe('/users/2/edit'))
            await next.close()
            await vi.waitFor(() => expect(window.location.pathname).toBe('/users'))
            await vi.waitFor(() => expect(swaps.at(-1)?.url).toBe('/users'))

            window.history.back()
            await vi.waitFor(() => expect(window.location.pathname).toBe('/dashboard'))
            expect(errors).toEqual([failure])
        } finally {
            process.off('unhandledRejection', onRejection)
        }
    })

    it.each([false, true])('keeps one modal entry when another modal opens during a held close (encrypted=%s)', async (encryptHistory) => {
        let finishPush: (component: { name: string }) => void = () => {}
        const pending = new Promise<{ name: string }>((resolve) => (finishPush = resolve))
        let slow = false
        let blocked = false
        const { visitModal, stack } = await boot(
            page('Users/Index', '/users', {}, { encryptHistory }),
            {
                '/users/1/edit': modalPage('Users/Edit', '/users/1/edit', '/users'),
                '/users/1/roles': modalPage('Users/Roles', '/users/1/roles', '/users'),
            },
            () => {},
            async (name) => {
                if (slow && name === 'Users/Index' && !blocked) {
                    blocked = true

                    return pending
                }

                return { name }
            },
        )
        const length = window.history.length
        slow = true
        const first = await visitModal('/users/1/edit', { navigate: true })
        await vi.waitFor(() => expect(blocked).toBe(true))
        await first.close()
        const second = await visitModal('/users/1/roles', { navigate: true })
        finishPush({ name: 'Users/Index' })
        await vi.waitFor(() => expect(window.location.pathname).toBe('/users/1/roles'))

        expect(window.history.length - length).toBe(1)
        expect(stack.top()).toBe(second)
        window.history.back()
        await vi.waitFor(() => expect(window.location.pathname).toBe('/users'))
        expect(stack.hasOpenModals()).toBe(false)
        window.history.forward()
        await vi.waitFor(() => expect(stack.top()?.url).toBe('/users/1/roles'))
        expect(stack.modals.filter((modal) => modal.isOpen)).toHaveLength(1)
    })

    it.each([false, true])('keeps a modal that opens while the browser steps back over a closed modal (encrypted=%s)', async (encryptHistory) => {
        const { visitModal, stack } = await boot(page('Users/Index', '/users', {}, { encryptHistory }), {
            '/users/1/edit': modalPage('Users/Edit', '/users/1/edit', '/users'),
            '/users/1/roles': modalPage('Users/Roles', '/users/1/roles', '/users'),
        })
        const length = window.history.length
        const first = await visitModal('/users/1/edit', { navigate: true })
        await vi.waitFor(() => expect(window.location.pathname).toBe('/users/1/edit'))
        await flush()
        const go = window.history.go.bind(window.history)
        let stepBack: (() => void) | undefined
        vi.spyOn(window.history, 'go').mockImplementation((delta) => {
            stepBack = () => go(delta!)
        })

        await first.close()
        await vi.waitFor(() => expect(stepBack).toBeDefined())
        const second = await visitModal('/users/1/roles', { navigate: true })
        stepBack!()
        await vi.waitFor(() => expect(window.location.pathname).toBe('/users/1/roles'))

        expect(stack.baseUrl).toBe('/users')
        expect(stack.top()).toBe(second)
        expect(window.history.length - length).toBe(1)
        window.history.back()
        await vi.waitFor(() => expect(window.location.pathname).toBe('/users'))
        expect(stack.hasOpenModals()).toBe(false)
        window.history.forward()
        await vi.waitFor(() => expect(stack.top()?.url).toBe('/users/1/roles'))
        expect(stack.modals.filter((modal) => modal.isOpen)).toHaveLength(1)
    })
})
