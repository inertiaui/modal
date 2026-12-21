import { mergeDataIntoQueryString, type RequestPayload } from '@inertiajs/core'

import { ResponseCache } from './cache'
import { getHeader, getPath, isBrowser, isSameOrigin, parsePage, sameUrl, toUrl } from './helpers'
import { inertia } from './inertia'
import type { HttpMethod, PageResponse, ProgressOption, QueryStringArrayFormat } from './types'

/**
 * The header with the ID of the modal a request is for.
 */
export const HEADER_MODAL = 'X-InertiaUI-Modal'

/**
 * The header with the URL of the page beneath the open modals.
 */
export const HEADER_BASE_URL = 'X-InertiaUI-Modal-Base-Url'

/**
 * The prop that marks a page as a modal.
 */
export const MODAL_PROP = '_inertiaui_modal'

/**
 * The flash key that tells the frontend to close the top modal, or all of them.
 */
export const CLOSE_FLASH = '_inertiaui_modal_close'

/**
 * The session storage key for the page beneath the modals during a full page visit to a modal URL.
 */
const LOCATION_VISIT_KEY = 'inertiauiModalLocationVisit'

export interface PageRequest {
    url: string
    method?: HttpMethod
    data?: RequestPayload
    headers?: Record<string, string>
    queryStringArrayFormat?: QueryStringArrayFormat
    /** The page whose asset version and once props the request carries. */
    page?: Pick<PageResponse, 'version' | 'props' | 'onceProps'> | null
    /** Reload some props of this component instead of rendering the whole page. */
    partial?: { component: string; only?: string[]; except?: string[]; reset?: string[] }
    progress?: ProgressOption
    /** Leave error pages, redirects, and asset version changes alone, as a prefetch does. */
    silent?: boolean
    /** Tells that the response is no longer wanted, such as for a modal that closed meanwhile, which makes it silent. */
    cancelled?: () => boolean
    /** Return true to handle an HTTP error before Inertia's error event or error page. */
    onHttpException?: (status: number) => boolean | Promise<boolean>
}

export type PageResult =
    /**
     * The server answered with an Inertia page. It is a modal when Inertia::modal()
     * marked it, or when it was rendered for the URL it was requested at, such as
     * Inertia::render() from a modal route. An error page, or the page a redirect
     * led to, such as the login page after the session expired, isn't one.
     */
    | { type: 'page'; page: PageResponse; modal: boolean }
    /**
     * The server answered with an error page, a redirect, or something else the router took over.
     * Without an error, the browser leaves the page for a full page visit, such as after the asset version changed,
     * unless a listener of Inertia's location event canceled it.
     */
    | { type: 'handled'; error?: unknown }

/**
 * Prepare a request: merge GET data into the query string, the way the router does.
 */
export function prepareRequest(
    url: string,
    method: HttpMethod = 'get',
    data: RequestPayload = {},
    queryStringArrayFormat: QueryStringArrayFormat = 'brackets',
): [string, RequestPayload] {
    const [href, payload] = mergeDataIntoQueryString(method, url, data, queryStringArrayFormat)

    return [href, payload]
}

/**
 * The headers the Inertia router sends with a visit, for the given page.
 */
export function inertiaHeaders(page: PageRequest['page'], partial?: PageRequest['partial']): Record<string, string> {
    const headers: Record<string, string> = {
        Accept: 'text/html, application/xhtml+xml',
        'X-Requested-With': 'XMLHttpRequest',
        'X-Inertia': 'true',
    }

    if (page?.version) {
        headers['X-Inertia-Version'] = page.version
    }

    const onceProps = Object.entries(page?.onceProps ?? {})
        .filter(([, onceProp]) => getPath(page!.props, onceProp.prop) !== undefined && (!onceProp.expiresAt || onceProp.expiresAt > Date.now()))
        .map(([key]) => key)

    if (onceProps.length > 0) {
        headers['X-Inertia-Except-Once-Props'] = onceProps.join(',')
    }

    if (partial) {
        const only = [...(partial.only ?? []), ...(partial.reset ?? [])]

        headers['X-Inertia-Partial-Component'] = partial.component

        if (only.length > 0) {
            headers['X-Inertia-Partial-Data'] = only.join(',')
        }

        if (partial.except?.length) {
            headers['X-Inertia-Partial-Except'] = partial.except.join(',')
        }

        if (partial.reset?.length) {
            headers['X-Inertia-Reset'] = partial.reset.join(',')
        }
    }

    return headers
}

/**
 * Whether Inertia's progress bar can show. It can't when createInertiaApp()
 * didn't set it up, with progress: false, as starting it then throws.
 */
let progressBar = true

/**
 * Show the progress bar once a request takes longer than the delay.
 */
export function startProgress(option: ProgressOption | undefined): () => void {
    if (option === false || !isBrowser) {
        return () => {}
    }

    let started = false
    const timeout = setTimeout(() => {
        if (!progressBar) {
            return
        }

        try {
            inertia.progress.start()
            started = true
        } catch {
            progressBar = false
        }
    }, option?.delay ?? 250)

    return () => {
        clearTimeout(timeout)

        if (started) {
            inertia.progress.finish()
        }
    }
}

/**
 * Request a page outside the router, so the main page stays as it is. Responses
 * the router knows how to handle, such as an asset version change or an error
 * page, are handled the way the router handles them.
 */
export async function requestPage(request: PageRequest): Promise<PageResult> {
    const method = request.method ?? 'get'
    const [url, data] = prepareRequest(request.url, method, request.data ?? {}, request.queryStringArrayFormat)
    const finishProgress = startProgress(request.progress)

    try {
        const response = await inertia.http.getClient().request({
            url,
            method,
            data,
            headers: { ...request.headers, ...inertiaHeaders(request.page, request.partial) },
        })

        return await handleResponse(request, url, response)
    } catch (error) {
        const response = (error as { response?: HttpResponse }).response

        if (!response) {
            throw error
        }

        return await handleResponse(request, url, response, error)
    } finally {
        finishProgress()
    }
}

interface HttpResponse {
    status: number
    data: unknown
    headers: Record<string, string>
}

async function handleResponse(request: PageRequest, url: string, response: HttpResponse, error?: unknown): Promise<PageResult> {
    if (request.silent || request.cancelled?.()) {
        const data = tryParsePage(response.data)

        return response.status < 400 && getHeader(response.headers, 'x-inertia') !== undefined && isPageResponse(data)
            ? { type: 'page', page: data, modal: isModalPage(data) || sameUrl(data.url, url) }
            : { type: 'handled', error: error ?? new Error(`Request failed with status ${response.status}`) }
    }

    const location = getHeader(response.headers, 'x-inertia-location')
    const redirect = getHeader(response.headers, 'x-inertia-redirect')

    if (response.status === 409 && location) {
        // The asset version changed or the server asked for a full page visit
        const version = getHeader(response.headers, 'x-inertia-version')
        locationVisit(toUrl(location), Boolean(version) && version !== request.page?.version, getHeader(request.headers, HEADER_BASE_URL))

        return { type: 'handled' }
    }

    if (response.status === 409 && redirect) {
        inertia.router.visit(redirect)

        return { type: 'handled', error }
    }

    const data = tryParsePage(response.data)
    const isPage = getHeader(response.headers, 'x-inertia') !== undefined && isPageResponse(data)

    if (isPage && response.status < 400) {
        return { type: 'page', page: data as PageResponse, modal: isModalPage(data) || sameUrl((data as PageResponse).url, url) }
    }

    if (response.status >= 400 && (await request.onHttpException?.(response.status))) {
        return { type: 'handled' }
    }

    if (!fireHttpException({ ...response, data })) {
        return { type: 'handled', error: error ?? new Error(`Request failed with status ${response.status}`) }
    }

    if (isPage) {
        // An error page rendered by Inertia, shown as the main page like the router does
        return { type: 'page', page: data as PageResponse, modal: false }
    }

    showErrorDialog(data)

    return { type: 'handled', error: error ?? new Error('The response is not a valid Inertia response.') }
}

/**
 * Load the URL with a full page visit, like the router does. A modal URL on this site remembers the
 * page beneath the modals, so that page loads beneath the modal again instead of the base URL the
 * server gives a direct visit.
 */
function locationVisit(url: URL, versionChange: boolean, baseUrl: string | undefined): void {
    // Like the router, it fires Inertia's location event first, which a listener may cancel to keep the page, such as to ask the user to reload it
    if (!document.dispatchEvent(new CustomEvent('inertia:location', { cancelable: true, detail: { url, versionChange } }))) {
        return
    }

    try {
        if (baseUrl && isSameOrigin(url)) {
            sessionStorage.setItem(LOCATION_VISIT_KEY, JSON.stringify({ url: url.href, baseUrl }))
        } else {
            sessionStorage.removeItem(LOCATION_VISIT_KEY)
        }
    } catch {
        // Without session storage, the modal loads over the base URL the server gives it
    }

    // Assigning a URL that only differs from the current one in its hash scrolls instead of loading the page, so reload it like the router does
    if (url.href.split('#')[0] === window.location.href.split('#')[0]) {
        window.location.reload()
    } else {
        window.location.href = url.href
    }
}

/**
 * The URL of the page that was beneath the modals before the full page visit to this URL. It's read once.
 */
export function takeLocationVisitBaseUrl(url: string): string | null {
    try {
        const visit = JSON.parse(sessionStorage.getItem(LOCATION_VISIT_KEY) ?? 'null') as { url?: unknown; baseUrl?: unknown } | null
        sessionStorage.removeItem(LOCATION_VISIT_KEY)

        return typeof visit?.url === 'string' && typeof visit.baseUrl === 'string' && isSameOrigin(visit.url) && sameUrl(visit.url, url) ? visit.baseUrl : null
    } catch {
        return null
    }
}

function tryParsePage(data: unknown): unknown {
    try {
        return parsePage(data)
    } catch {
        // Not JSON, such as an HTML error page
        return data
    }
}

export function isPageResponse(data: unknown): data is PageResponse {
    return data !== null && typeof data === 'object' && typeof (data as PageResponse).component === 'string' && typeof (data as PageResponse).props === 'object'
}

export function isModalPage(page: unknown): boolean {
    return isPageResponse(page) && page.props[MODAL_PROP] !== undefined && page.props[MODAL_PROP] !== null
}

/**
 * Fire the router's httpException event, which listeners may cancel to handle
 * the response themselves.
 */
function fireHttpException(response: HttpResponse): boolean {
    return document.dispatchEvent(new CustomEvent('inertia:httpException', { cancelable: true, detail: { response } }))
}

/**
 * Show a response that isn't an Inertia page in a dialog, like the router does,
 * so errors from the server are visible during development.
 */
function showErrorDialog(data: unknown): void {
    const html =
        typeof data === 'string'
            ? data
            : `All Inertia requests must receive a valid Inertia response, however a plain JSON response was received.<hr>${JSON.stringify(data)}`

    const page = document.createElement('html')
    page.innerHTML = html
    page.querySelectorAll('a').forEach((a) => a.setAttribute('target', '_top'))

    const iframe = document.createElement('iframe')
    iframe.setAttribute('sandbox', 'allow-scripts')
    Object.assign(iframe.style, { display: 'block', boxSizing: 'border-box', width: '100%', height: '100%', backgroundColor: 'white', borderRadius: '5px' })

    const dialog = document.createElement('dialog')
    dialog.id = 'inertia-error-dialog'
    Object.assign(dialog.style, {
        width: 'calc(100vw - 100px)',
        height: 'calc(100vh - 100px)',
        padding: '0',
        margin: 'auto',
        border: 'none',
        backgroundColor: 'transparent',
    })
    dialog.addEventListener('click', (event) => event.target === dialog && dialog.close())
    dialog.addEventListener('close', () => dialog.remove())
    dialog.appendChild(iframe)

    document.body.prepend(dialog)
    dialog.showModal()
    iframe.srcdoc = page.outerHTML
}

/**
 * Pages fetched ahead of time by prefetch(), by method, URL, and data.
 */
export const prefetchCache = new ResponseCache<PageResponse>()
