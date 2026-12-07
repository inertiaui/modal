import { HttpCancelledError, HttpResponseError } from '@inertiajs/core'
import { http } from '@inertiajs/vue3'

// A small stand-in for Laravel, Inertia's Laravel adapter, and Inertia Modal's PHP package, so the live
// examples in the docs run real Inertia visits and modal requests in the browser. It answers the requests
// Inertia sends through http.setClient(), the same way the Laravel app in the code samples would.

const KIND = Symbol('prop kind')
const routes = []
const shared = {}
let session = { flash: {}, errors: {} }
let latency = 300

/**
 * Register a route. The path may hold parameters, such as /users/:user/edit.
 */
export function route(method, path, handler) {
    const keys = []
    const pattern = new RegExp(`^${path.replace(/:([a-z]+)/gi, (_, key) => (keys.push(key), '([^/]+)'))}/?$`)

    routes.push({ method, pattern, keys, handler })
}

export const get = (path, handler) => route('GET', path, handler)
export const post = (path, handler) => route('POST', path, handler)
export const put = (path, handler) => route('PUT', path, handler)
export const destroy = (path, handler) => route('DELETE', path, handler)

/**
 * Share a prop with every page, like the HandleInertiaRequests middleware.
 */
export function share(key, value) {
    shared[key] = value
}

/**
 * How long each response takes, in milliseconds.
 */
export function setLatency(milliseconds) {
    latency = milliseconds
}

export const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

// The prop types of Inertia's Laravel adapter.
export const defer = (resolve, group = 'default') => ({ [KIND]: 'defer', resolve, group })
export const optional = (resolve) => ({ [KIND]: 'optional', resolve })
export const scroll = (resolve) => ({ [KIND]: 'scroll', resolve })

/**
 * A page of the items, shaped like Laravel's paginator, for an infinite scroll prop.
 */
export function paginate(items, page, perPage = 10) {
    const current = Math.max(1, Number(page) || 1)
    const last = Math.max(1, Math.ceil(items.length / perPage))

    return {
        data: items.slice((current - 1) * perPage, current * perPage),
        current_page: current,
        last_page: last,
        meta: { pageName: 'page', currentPage: current, previousPage: current > 1 ? current - 1 : null, nextPage: current < last ? current + 1 : null },
    }
}

class PageResult {
    constructor(component, props, modal = null) {
        this.component = component
        this.props = props
        this.modal = modal
    }

    /**
     * Inertia::modal()->baseRoute(): the page beneath the modal on a direct visit.
     */
    baseRoute(path) {
        this.modal.baseUrl = path

        return this
    }

    /**
     * Inertia::modal()->replace(): swap the top modal instead of stacking a new one.
     */
    replace() {
        this.modal.replace = true

        return this
    }
}

class RedirectResult {
    constructor(target) {
        this.target = target
    }

    with(key, value) {
        session.flash[key] = value

        return this
    }

    withErrors(errors) {
        session.errors = errors

        return this
    }

    /**
     * The closeModal() macro: closes the top modal, several levels, or all of them, with a result.
     */
    closeModal({ all = false, levels = 1, result } = {}) {
        if (result === undefined && (all || levels === 1)) {
            return this.with('_inertiaui_modal_close', all ? 'all' : 'top')
        }

        return this.with('_inertiaui_modal_close', { ...(all ? { all: true } : { levels }), ...(result === undefined ? {} : { result }) })
    }
}

export const render = (component, props = {}) => new PageResult(component, props)
export const modal = (component, props = {}) => new PageResult(component, props, { baseUrl: null, replace: false })
export const redirect = (path) => new RedirectResult(path)
export const back = () => new RedirectResult(null)

/**
 * The Laravel validator: redirects back with the errors when a rule fails.
 */
export function validate(input, rules) {
    const errors = {}

    for (const [field, check] of Object.entries(rules)) {
        const message = check(input[field], field)

        if (message) {
            errors[field] = message
        }
    }

    return Object.keys(errors).length ? back().withErrors(errors) : null
}

export const required = (value, field) => (String(value ?? '').trim() === '' ? `The ${field.replace(/_/g, ' ')} field is required.` : null)

function header(headers, name) {
    const key = Object.keys(headers ?? {}).find((candidate) => candidate.toLowerCase() === name.toLowerCase())

    return key === undefined ? undefined : String(headers[key])
}

function inputOf(data) {
    if (typeof FormData !== 'undefined' && data instanceof FormData) {
        return Object.fromEntries(data.entries())
    }

    if (typeof data === 'string') {
        return data === '' ? {} : JSON.parse(data)
    }

    return data ?? {}
}

/**
 * The path and query of a URL on the playground's own origin, or null.
 */
function samePath(target) {
    if (!target) {
        return null
    }

    const parsed = new URL(target, location.origin)

    return parsed.origin === location.origin ? parsed.pathname + parsed.search : null
}

async function resolveValue(value, request) {
    const resolved = typeof value === 'function' ? await value(request) : value

    return resolved instanceof Promise ? await resolved : resolved
}

/**
 * Build the page object, like Inertia's Laravel adapter: partial reloads, deferred,
 * optional, and infinite scroll props, shared props, validation errors, and flash data.
 */
async function pageFor(result, request) {
    const partialComponent = header(request.headers, 'X-Inertia-Partial-Component')
    const isPartial = partialComponent === result.component
    const only = isPartial ? (header(request.headers, 'X-Inertia-Partial-Data') ?? '').split(',').filter(Boolean) : []
    const except = isPartial ? (header(request.headers, 'X-Inertia-Partial-Except') ?? '').split(',').filter(Boolean) : []
    const reset = (header(request.headers, 'X-Inertia-Reset') ?? '').split(',').filter(Boolean)
    const prepend = header(request.headers, 'X-Inertia-Infinite-Scroll-Merge-Intent') === 'prepend'

    const page = {
        component: result.component,
        props: {},
        url: request.url.pathname + request.url.search,
        version: null,
        flash: session.flash,
    }

    const deferredProps = {}
    const mergeProps = []
    const prependProps = []
    const scrollProps = {}
    const all = { ...shared, ...result.props }

    for (const [key, value] of Object.entries(all)) {
        const requested = isPartial ? (only.length ? only.includes(key) : true) && !except.includes(key) : true
        const kind = value?.[KIND]

        if (!requested) {
            continue
        }

        if (kind === 'defer' && !isPartial) {
            ;(deferredProps[value.group] ??= []).push(key)
            continue
        }

        if (kind === 'optional' && !isPartial) {
            continue
        }

        if (kind === 'scroll') {
            const { meta, ...paginator } = await resolveValue(value.resolve, request)
            page.props[key] = paginator

            if (!reset.includes(key)) {
                ;(prepend ? prependProps : mergeProps).push(`${key}.data`)
            }

            scrollProps[key] = { ...meta, reset: reset.includes(key) }
            continue
        }

        page.props[key] = await resolveValue(kind ? value.resolve : value, request)
    }

    page.props.errors = session.errors

    // Like every prop, a partial reload only returns the modal marker when it asks for it
    if (result.modal && !isPartial) {
        page.props._inertiaui_modal = { baseUrl: resolveBaseUrl(result.modal, request), replace: result.modal.replace }
    }

    Object.entries({ deferredProps, mergeProps, prependProps, scrollProps }).forEach(([key, value]) => {
        if (Object.keys(value).length) {
            page[key] = value
        }
    })

    session = { flash: {}, errors: {} }

    return page
}

/**
 * Modal::resolveBaseUrl(): the base URL header of the stack, the referer of an Inertia request,
 * or the base route, skipping a URL that points at the modal itself.
 */
function resolveBaseUrl(modal, request) {
    const candidates = [header(request.headers, 'X-InertiaUI-Modal-Base-Url'), header(request.headers, 'X-Inertia') ? request.referer : null, modal.baseUrl]
    const self = request.url.pathname + request.url.search

    return candidates.map(samePath).find((candidate) => candidate && candidate !== self) ?? null
}

async function dispatch(method, target, headers, input, redirects = 0) {
    const parsed = new URL(target, location.origin)
    const path = parsed.pathname

    // Like Inertia Modal's service provider: back() returns to the page beneath the open modals.
    // The browser sends the Referer itself, so the page in the iframe's address stands in for it.
    const referer = samePath(header(headers, 'X-InertiaUI-Modal-Base-Url')) ?? samePath(header(headers, 'Referer')) ?? location.pathname + location.search

    for (const candidate of routes) {
        const match = candidate.method === method && path.match(candidate.pattern)

        if (!match) {
            continue
        }

        const params = Object.fromEntries(candidate.keys.map((key, index) => [key, decodeURIComponent(match[index + 1])]))
        const request = { method, url: parsed, path, params, query: Object.fromEntries(parsed.searchParams), input, headers, referer }
        const result = await candidate.handler(request)

        if (result instanceof RedirectResult) {
            if (redirects > 5) {
                throw new Error(`Too many redirects from ${path}`)
            }

            // The browser follows the redirect with a GET request and the same headers.
            return dispatch('GET', result.target ?? referer, headers, {}, redirects + 1)
        }

        return { status: 200, page: await pageFor(result, request) }
    }

    return { status: 404, page: null }
}

/**
 * Render the page of a direct visit, such as the first load or a reload, for createInertiaApp().
 */
export async function visit(path) {
    const { page } = await dispatch('GET', path, {}, {})

    // Serialize it like a response, so the app never shares objects with the server's data
    return JSON.parse(JSON.stringify(page))
}

/**
 * The HTTP client Inertia sends its visits and Inertia Modal its modal requests through.
 */
export const client = {
    async request(config) {
        const processed = await http.processRequest(config)
        const target = processed.params && Object.keys(processed.params).length ? `${processed.url}?${new URLSearchParams(processed.params)}` : processed.url

        await sleep(latency)

        if (processed.signal?.aborted) {
            throw new HttpCancelledError('Request was cancelled', processed.url)
        }

        const { status, page } = await dispatch(processed.method.toUpperCase(), target, processed.headers ?? {}, inputOf(processed.data))

        if (!page) {
            throw new HttpResponseError(`Request failed with status ${status}`, { status, data: 'Not Found', headers: {} }, processed.url)
        }

        return http.processResponse({
            status,
            data: JSON.stringify(page),
            headers: { 'x-inertia': 'true', 'content-type': 'application/json', vary: 'X-Inertia' },
        })
    },
}
