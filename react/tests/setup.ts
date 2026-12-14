import { act, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

import { configureInertia, flushPrefetchedModals, install, resetConfig, stack, type PageResponse } from '../../common'

export interface FakeRequest {
    url: string
    method: string
    headers: Record<string, string>
}

export const requests: FakeRequest[] = []
const responses: Array<PageResponse | Promise<PageResponse>> = []

export const components: Record<string, unknown> = {}

export const page = (component: string, url: string, props: Record<string, unknown> = {}): PageResponse => ({
    component,
    url,
    version: 'v1',
    props: { errors: {}, ...props },
    flash: {},
})

export const modalPage = (component: string, url: string, props: Record<string, unknown> = {}, baseUrl: string | null = '/users'): PageResponse =>
    page(component, url, { ...props, _inertiaui_modal: { baseUrl, replace: false } })

/**
 * Answer the next modal request with this page.
 */
export function respondWith(response: PageResponse): void {
    responses.push(response)
}

/**
 * Answer the next modal request once the test calls the returned function.
 */
export function respondLater(): (response: PageResponse) => void {
    let answer: (response: PageResponse) => void = () => {}
    responses.push(new Promise<PageResponse>((resolve) => (answer = resolve)))

    return (response) => answer(response)
}

export const router = {
    on: vi.fn(() => () => {}),
    visit: vi.fn(),
    reload: vi.fn(),
    push: vi.fn(),
    replace: vi.fn(),
    resolveComponent: vi.fn(async (name: string) => components[name]),
}

configureInertia({
    router,
    http: {
        onRequest: vi.fn(() => () => {}),
        getClient: () => ({
            request: vi.fn(async (request: FakeRequest) => {
                requests.push(request)
                const response = responses.shift()

                if (!response) {
                    throw new Error(`No response for ${request.url}`)
                }

                return { status: 200, data: JSON.stringify(await response), headers: { 'x-inertia': 'true' } }
            }),
        }),
    },
    progress: { start: vi.fn(), finish: vi.fn() },
} as never)

install({ initialPage: page('Users/Index', '/users') })

// Without the Web Animations API in happy-dom, modals open and close without transitions
window.matchMedia = ((query: string) => ({
    matches: query.includes('reduce'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
})) as never
Element.prototype.getAnimations = () => []

beforeEach(() => {
    requests.length = 0
    responses.length = 0
})

afterEach(async () => {
    cleanup()
    act(() => stack.reset())
    flushPrefetchedModals()
    resetConfig()
    vi.clearAllMocks()
    // The document element lets go of data-inertiaui-modal-open a task later
    await new Promise((resolve) => setTimeout(resolve))
})
