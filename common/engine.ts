import { ResponseCache } from './cache'
import { getConfig } from './config'
import { generateId, getHeader, isBrowser, samePath, sameUrl, toPath, toUrl } from './helpers'
import { inertia } from './inertia'
import { CLOSE_FLASH, HEADER_BASE_URL, HEADER_MODAL, MODAL_PROP, isModalPage, prefetchCache, prepareRequest, requestPage } from './request'
import { Modal, stack, stackHooks } from './stack'
import type { ModalPageMeta, ModalProps, PageResponse, PrefetchOptions, VisitOptions } from './types'

/**
 * The key under the main page's remembered state that holds the navigate
 * modals of a history entry, so Back and Forward can restore them.
 */
const HISTORY_KEY = '_inertiaui_modal'

/**
 * How many modal routes may open beneath each other on a direct visit.
 */
const MAX_NESTED_BASES = 5

interface HistoryModal {
    id: string
    page: PageResponse
    config: ModalProps
    /** Whether the modal has a history entry of its own, so Back closes it. */
    pushed: boolean
}

interface HistorySnapshot {
    baseUrl: string | null
    modals: HistoryModal[]
}

type HistoryLink = Pick<HistoryModal, 'id' | 'pushed'>

const state = {
    installed: false,
    /** The main page, as the router last rendered it. */
    page: null as PageResponse | null,
    /** The last main page that wasn't a modal page. */
    previousPage: null as PageResponse | null,
    /** The URL of the page beneath the modals, kept until the history is in step after they close. */
    baseUrl: null as string | null,
    /** The navigate modals the current history entry holds. */
    history: [] as HistoryLink[],
    historyDirty: false,
    historySyncScheduled: false,
    expectingBack: false,
    /** Router visits made by the engine itself, such as loading the page beneath a direct visit. */
    ownVisits: new Set<string>(),
    pushedVisits: new Set<string>(),
    /** The main page when each visit started, to tell whether the visit rendered a page. */
    visitPages: new Map<string, PageResponse | null>(),
}

export interface InstallOptions {
    initialPage: PageResponse
}

/**
 * Connect the modal stack to the router: follow the main page, keep history
 * in step with navigate modals, open modals from modal pages, and close them
 * when the user leaves the page beneath them. Runs once, in the browser,
 * before the router initializes, so it sees the initial navigate event and
 * handles popstate before the router does.
 */
export function install({ initialPage }: InstallOptions): void {
    trackPage(initialPage)

    if (state.installed || !isBrowser) {
        return
    }

    state.installed = true

    const { router, http } = inertia

    stackHooks.closing = (modal, reason) => {
        // After Back or a visit to another page, the history already moved on
        if (modal.navigate && reason !== 'back' && reason !== 'navigation') {
            scheduleHistorySync()
        }
    }

    stackHooks.handOff = handOff

    window.addEventListener('popstate', onPopstate, { capture: true })

    http.onRequest((config) => {
        const baseUrl = currentBaseUrl()

        if (
            baseUrl &&
            stack.hasOpenModals() &&
            getHeader(config.headers, 'X-Inertia') !== undefined &&
            getHeader(config.headers, HEADER_BASE_URL) === undefined
        ) {
            config.headers = { ...config.headers, [HEADER_BASE_URL]: baseUrl }
        }

        return config
    })

    router.on('before', (event) => onBeforeVisit(event.detail.visit))
    router.on('navigate', (event) => onNavigate(event.detail.page as unknown as PageResponse, event.detail.type))
    router.on('success', (event) => trackPage(event.detail.page as unknown as PageResponse))
    router.on('error', (event) => event.detail.page && trackPage(event.detail.page as unknown as PageResponse))
    router.on('clientVisit', (event) => trackPage(event.detail.page as unknown as PageResponse))
    router.on('finish', (event) => onFinishVisit(event.detail.visit))
    router.on('flash', (event) => handleCloseFlash(event.detail.flash))
}

/**
 * Open a modal from a URL, or a local modal from #name.
 */
export async function visitModal(href: string, options: VisitOptions = {}): Promise<Modal> {
    if (!isBrowser) {
        throw new Error("Modals open in the browser only, so visitModal() can't run during server-side rendering.")
    }

    if (!state.installed) {
        throw new Error('Inertia Modal is not set up. Pass withModal to the withApp option of createInertiaApp(), or render ModalRoot in your setup.')
    }

    if (href.startsWith('#')) {
        return openLocalModal(href.substring(1), options)
    }

    const method = options.method ?? 'get'
    const [url, data] = prepareRequest(href, method, options.data ?? {}, options.queryStringArrayFormat)
    const id = generateId()

    options.onStart?.()

    const cached = prefetchCache.get(ResponseCache.key(method, url, data))
    let page = cached?.response
    // Only modals are prefetched
    let isModal = true

    if (!page) {
        const result = await requestPage({
            url,
            method,
            data,
            headers: { ...options.headers, [HEADER_MODAL]: id, ...baseUrlHeader() },
            page: state.page,
            progress: options.progress ?? (getConfig('progress') as VisitOptions['progress']),
        }).catch((error) => ({ type: 'handled' as const, error }))

        if (result.type === 'handled') {
            options.onError?.(result.error)

            throw result.error
        }

        page = result.page
        isModal = result.modal
    }

    handleCloseFlash(page.flash)

    if (!isModal) {
        handOff(page)

        const error = new Error(`The response of ${url} is not a modal, so it was rendered as a page.`)
        options.onError?.(error)

        throw error
    }

    options.onSuccess?.()

    const modal = await openPage(page, { ...options, id })

    if (cached?.stale) {
        // Show the prefetched modal at once, and refresh its props
        modal.reload()
    }

    return modal
}

/**
 * Fetch a modal ahead of time, so opening it doesn't wait for the server.
 */
export function prefetch(href: string, options: PrefetchOptions = {}): Promise<void> {
    if (href.startsWith('#')) {
        return Promise.resolve()
    }

    const method = options.method ?? 'get'
    const [url, data] = prepareRequest(href, method, options.data ?? {}, options.queryStringArrayFormat)
    const key = ResponseCache.key(method, url, data)

    if (prefetchCache.get(key)?.stale === false) {
        return Promise.resolve()
    }

    const inFlight = prefetchCache.getInFlight(key)

    if (inFlight) {
        return inFlight.then(() => {})
    }

    options.onPrefetching?.()

    const request = requestPage({
        url,
        method,
        data,
        headers: { ...options.headers, [HEADER_MODAL]: generateId(), ...baseUrlHeader() },
        page: state.page,
        progress: false,
        silent: true,
    })
        .then((result) => {
            if (result.type !== 'page' || !result.modal) {
                throw result.type === 'handled' ? result.error : new Error(`The response of ${url} is not a modal.`)
            }

            prefetchCache.set(key, result.page, options.cacheFor ?? 30000, options.cacheTags)
            options.onPrefetched?.()

            return result.page
        })
        .finally(() => prefetchCache.deleteInFlight(key))

    prefetchCache.setInFlight(key, request)

    return request.then(
        () => {},
        () => {},
    )
}

/**
 * Remove prefetched modals cached with any of the given tags, or all of them.
 */
export function flushPrefetchedModals(cacheTags?: string | string[]): void {
    prefetchCache.flush(cacheTags)
}

interface OpenOptions extends VisitOptions {
    id?: string
    /** Where to insert the modal, such as beneath the others for the page beneath a direct visit. */
    index?: number
    /** Whether opening the modal pushes a history entry. False when the URL already shows it. */
    pushHistory?: boolean
}

/**
 * Put a modal page on the stack.
 */
async function openPage(page: PageResponse, options: OpenOptions = {}): Promise<Modal> {
    const component = await inertia.router.resolveComponent(page.component)
    // A page from Inertia::render() has no base URL to fall back to
    const meta = (page.props[MODAL_PROP] as ModalPageMeta | undefined) ?? { baseUrl: null, replace: false }
    const navigate = options.navigate ?? (getConfig('navigate') as boolean)

    rememberBaseUrl(meta.baseUrl)

    const modal = new Modal({
        id: options.id,
        page,
        component,
        config: options.config,
        navigate,
        beforeClose: options.beforeClose,
        onClose: options.onClose,
        onAfterLeave: options.onAfterLeave,
    })

    Object.entries(options.listeners ?? {}).forEach(([event, listener]) => modal.on(event, listener))

    if (options.onClosePrevented) {
        modal.on('close-prevented', options.onClosePrevented)
    }

    const replaced = options.index === undefined && (options.replace ?? meta.replace) ? stack.top() : null

    if (replaced && navigate && replaced.navigate) {
        // The modal takes over the history entry of the one it replaces
        state.history = state.history.map((link) => (link.id === replaced.id ? { ...link, id: modal.id } : link))
        state.historyDirty = true
    }

    replaced?.close('replace', { force: true })
    stack.add(modal, options.index)
    modal.loadDeferredProps()

    if (navigate && options.pushHistory !== false) {
        scheduleHistorySync()
    }

    return modal
}

function openLocalModal(name: string, options: VisitOptions): Promise<Modal> {
    if (!stack.hasLocalModal(name)) {
        return Promise.reject(new Error(`The local modal "${name}" has not been registered.`))
    }

    rememberBaseUrl(null)

    const modal = new Modal({
        name,
        props: options.props ?? {},
        config: options.config,
        beforeClose: options.beforeClose,
        onClose: options.onClose,
        onAfterLeave: options.onAfterLeave,
    })

    Object.entries(options.listeners ?? {}).forEach(([event, listener]) => modal.on(event, listener))

    if (options.onClosePrevented) {
        modal.on('close-prevented', options.onClosePrevented)
    }

    if (options.replace) {
        stack.top()?.close('replace', { force: true })
    }

    return Promise.resolve(stack.add(modal))
}

/**
 * Remember the URL of the page beneath the first modal that opens.
 */
function rememberBaseUrl(fromServer: string | null): void {
    if (stack.baseUrl) {
        return
    }

    const pageUrl = state.page && !isModalPage(state.page) ? state.page.url : null

    stack.baseUrl = pageUrl ?? fromServer
    state.baseUrl = stack.baseUrl
}

function currentBaseUrl(): string | null {
    return stack.baseUrl ?? state.baseUrl
}

function baseUrlHeader(): Record<string, string> {
    const baseUrl = stack.hasOpenModals() ? currentBaseUrl() : state.page && !isModalPage(state.page) ? state.page.url : null

    return baseUrl ? { [HEADER_BASE_URL]: baseUrl } : {}
}

function trackPage(page: PageResponse): void {
    state.page = page

    if (!isModalPage(page)) {
        // While a modal URL shows in the address bar, the page beneath it lives at the base URL
        const baseUrl = stack.hasOpenModals() ? currentBaseUrl() : null

        state.previousPage = baseUrl ? { ...page, url: baseUrl } : page
    }
}

/**
 * Close modals as the server asked with closeModal().
 */
function handleCloseFlash(flash: Record<string, unknown> | undefined): void {
    const close = flash?.[CLOSE_FLASH]

    if (close === 'all') {
        stack.closeAll('server', { force: true })
    } else if (close === 'top') {
        stack.top()?.close('server', { force: true })
    }
}

/**
 * Render a page the server returned to a modal request as the main page,
 * such as the login page after the session expired.
 */
function handOff(page: PageResponse): void {
    stack.closeAll('navigation', { force: true, immediate: true })

    const { flash, ...rest } = page

    inertia.router.push({ ...rest, flash: flash ?? {}, preserveScroll: false, preserveState: false } as Parameters<typeof inertia.router.push>[0])
}

function onBeforeVisit(visit: { id: string; url: URL; async: boolean; replace: boolean; preserveUrl: boolean }): void {
    if (state.ownVisits.has(visit.id)) {
        return
    }

    state.visitPages.set(visit.id, state.page)

    if (visit.async) {
        // While a modal URL shows in the address bar, reloads of the page
        // beneath it, such as deferred props and polls, go to that page's URL.
        const baseUrl = currentBaseUrl()

        if (baseUrl && state.page && !sameUrl(state.page.url, baseUrl) && sameUrl(visit.url, state.page.url)) {
            visit.url = toUrl(baseUrl)
            visit.preserveUrl = true
        }

        return
    }

    if (stack.modals.some((modal) => modal.isOpen && modal.navigate)) {
        // A visit from a navigate modal replaces its history entry, so Back
        // doesn't return to a modal that was submitted
        visit.replace = true
    }

    if (!visit.replace && !sameUrl(visit.url, window.location.href)) {
        state.pushedVisits.add(visit.id)
    }
}

/**
 * After a visit by the router: open the modal it landed on, keep the modals
 * when it landed back on the page beneath them, or close them when it left.
 */
function onFinishVisit(visit: { id: string; async: boolean; completed: boolean; invalidateCacheTags?: string | string[] }): void {
    const own = state.ownVisits.delete(visit.id)
    const pushed = state.pushedVisits.delete(visit.id)
    const pageAtStart = state.visitPages.get(visit.id)
    state.visitPages.delete(visit.id)

    if (visit.completed && visit.invalidateCacheTags?.length) {
        prefetchCache.flush(visit.invalidateCacheTags)
    }

    // Inertia also completes a visit the server answered with an error page, which renders no page
    if (own || visit.async || !visit.completed || !state.page || state.page === pageAtStart) {
        return
    }

    const page = state.page

    if (isModalPage(page)) {
        landOnModalPage(page, { pushed })

        return
    }

    if (!stack.hasOpenModals()) {
        return
    }

    const baseUrl = currentBaseUrl()

    if (baseUrl && samePath(page.url, baseUrl)) {
        // Such as a form in a modal that redirected back with validation
        // errors: the visit replaced the history entry of the top navigate
        // modal, so write its URL and the stack back into it
        stack.baseUrl = state.baseUrl = page.url

        if (state.history.length > 0) {
            state.historyDirty = true
            scheduleHistorySync()
        }

        return
    }

    stack.closeAll('navigation', { force: true, immediate: true })
    state.history = []
}

function onNavigate(page: PageResponse, type: 'initial' | 'visit' | 'history'): void {
    trackPage(page)

    if (type === 'initial' && isModalPage(page)) {
        landOnModalPage(page, { pushed: false })
    } else if (type === 'history') {
        restoreFromHistory(page)
    }
}

/**
 * The router rendered a modal page as the main page, on a direct visit or a
 * visit by the router. The adapter renders the skeleton for it, while the
 * modal opens on top and the page beneath it loads.
 */
function landOnModalPage(page: PageResponse, { pushed }: { pushed: boolean }): void {
    const meta = page.props[MODAL_PROP] as ModalPageMeta
    const stacks = stack.hasOpenModals() && meta.baseUrl !== null && samePath(meta.baseUrl, currentBaseUrl())

    if (!stacks) {
        stack.closeAll('navigation', { force: true, immediate: true })
        stack.baseUrl = state.baseUrl = meta.baseUrl
        state.history = []
    }

    const previous = state.previousPage
    const top = stacks ? stack.top() : null

    if (previous && top?.page && top.page.component === page.component && sameUrl(top.page.url, page.url)) {
        // Such as a form in the modal that redirected to the modal's own URL:
        // refresh the modal instead of stacking a copy of it
        top.updatePage(page)
        restoreBasePage(previous, top.navigate ? page : { ...page, url: currentBaseUrl() ?? previous.url })

        return
    }

    const id = generateId()

    state.history = [...state.history, { id, pushed }]
    state.historyDirty = true

    openPage(page, { id, navigate: true, pushHistory: false }).then(() => {
        if (!meta.baseUrl) {
            // Without a base URL, the skeleton stays beneath the modal
            return
        }

        if (previous && samePath(previous.url, meta.baseUrl)) {
            restoreBasePage(previous, page)
        } else {
            loadBasePage(meta.baseUrl, page.url, [toPath(page.url, { hash: false })])
        }
    })
}

/**
 * Render the page that was beneath the modals again, without a request, with
 * the URL of the page that landed in the address bar. The props shared with
 * every page, such as the user and flash messages, come from the page that landed.
 */
function restoreBasePage(base: PageResponse, landed: PageResponse): void {
    const { flash: _flash, ...page } = base
    const shared = Object.fromEntries((landed.sharedProps ?? []).filter((key) => key in landed.props).map((key) => [key, landed.props[key]]))

    state.historyDirty = false

    inertia.router.replace({
        ...page,
        props: { ...page.props, ...shared },
        url: landed.url,
        deferredProps: undefined,
        preserveScroll: true,
        preserveState: false,
        rememberedState: rememberedStateWith(state.history),
    } as Parameters<typeof inertia.router.replace>[0])
}

/**
 * Load the page beneath a modal that opened on a direct visit. The modal URL
 * stays in the address bar. When the base URL is itself a modal route, that
 * modal opens beneath the others and its own base URL loads next.
 */
function loadBasePage(baseUrl: string, url: string, visited: string[]): void {
    inertia.router.visit(baseUrl, {
        replace: true,
        preserveUrl: true,
        preserveScroll: true,
        onBefore: (visit) => {
            state.ownVisits.add(visit.id)
        },
        onSuccess: (response) => {
            const page = { ...(response as unknown as PageResponse), url: toPath(baseUrl) }

            if (!isModalPage(page)) {
                stack.baseUrl = state.baseUrl = toPath(baseUrl)
                state.historyDirty = true
                syncHistory()

                return
            }

            const meta = page.props[MODAL_PROP] as ModalPageMeta
            const bottom = stack.modals.findIndex((modal) => modal.isOpen)
            const id = generateId()

            state.history = [{ id, pushed: false }, ...state.history]
            stack.baseUrl = state.baseUrl = meta.baseUrl

            openPage(page, { id, navigate: true, index: Math.max(bottom, 0), pushHistory: false }).then(() => {
                const next = meta.baseUrl ? toPath(meta.baseUrl, { hash: false }) : null

                if (next && !visited.includes(next) && visited.length < MAX_NESTED_BASES) {
                    loadBasePage(next, url, [...visited, next])
                }
            })
        },
    })
}

/**
 * The router restored a history entry: open and close modals to match it.
 */
function restoreFromHistory(page: PageResponse): void {
    state.expectingBack = false

    if (isModalPage(page)) {
        landOnModalPage(page, { pushed: false })

        return
    }

    const snapshot = snapshotOf(page)

    if (!snapshot) {
        stack.closeAll('back', { force: true, immediate: true })
        state.history = []

        return
    }

    if (!samePath(snapshot.baseUrl, currentBaseUrl())) {
        stack.closeAll('back', { force: true, immediate: true })
    }

    reconcile(snapshot)
}

/**
 * Close the modals a history entry doesn't hold, then open the ones it holds that aren't open.
 */
function reconcile(snapshot: HistorySnapshot): void {
    const open = stack.modals.filter((modal) => modal.isOpen)
    let matching = 0

    while (matching < open.length && matching < snapshot.modals.length && open[matching].id === snapshot.modals[matching].id) {
        matching++
    }

    stack.baseUrl = state.baseUrl = snapshot.baseUrl
    state.history = snapshot.modals.map(({ id, pushed }) => ({ id, pushed }))
    state.historyDirty = false

    open[matching]?.close('back', { force: true })

    snapshot.modals
        .slice(matching)
        .reduce<Promise<unknown>>(
            (previous, modal) => previous.then(() => openPage(modal.page, { id: modal.id, config: modal.config, navigate: true, pushHistory: false })),
            Promise.resolve(),
        )
}

/**
 * Handle Back and Forward between history entries of the same page beneath
 * the modals, so the page keeps its state and its current props instead of
 * the router rendering the props the entry holds from earlier.
 */
function onPopstate(event: PopStateEvent): void {
    const target = event.state?.page as PageResponse | ArrayBuffer | undefined
    const current = state.page
    const expectingBack = state.expectingBack

    if (!target || target instanceof ArrayBuffer || typeof target.component !== 'string' || !current || isModalPage(current)) {
        // An encrypted entry or another page: the router restores it and onNavigate follows
        return
    }

    const snapshot = snapshotOf(target)
    const baseUrl = snapshot?.baseUrl ?? target.url
    const samePage = target.component === current.component && sameUrl(baseUrl, currentBaseUrl() ?? current.url)

    if (!samePage || (!expectingBack && !stack.hasOpenModals() && !snapshot)) {
        return
    }

    event.stopImmediatePropagation()
    state.expectingBack = false

    inertia.router.replace({
        url: target.url,
        preserveScroll: true,
        preserveState: true,
        rememberedState: target.rememberedState ?? {},
    } as Parameters<typeof inertia.router.replace>[0])

    if (snapshot) {
        reconcile(snapshot)
    } else {
        stack.closeAll('back', { force: true })
        state.history = []
    }
}

function scheduleHistorySync(): void {
    if (!state.historySyncScheduled) {
        state.historySyncScheduled = true
        queueMicrotask(syncHistory)
    }
}

/**
 * Bring the history in step with the open navigate modals: go back over the
 * entries of closed modals, replace the current entry when it can't go back,
 * and push an entry for each new modal.
 */
function syncHistory(): void {
    state.historySyncScheduled = false

    if (!state.page) {
        return
    }

    const desired = stack.modals.filter((modal) => modal.isOpen && modal.navigate && modal.page)
    const links = state.history
    let matching = 0

    while (matching < desired.length && matching < links.length && desired[matching].id === links[matching].id) {
        matching++
    }

    const dropped = links.slice(matching)
    const added = desired.slice(matching)

    if (dropped.length > 0 && added.length === 0 && dropped.every((link) => link.pushed)) {
        state.history = links.slice(0, matching)
        state.historyDirty = false
        state.expectingBack = true
        window.history.go(-dropped.length)

        return
    }

    let next = links.slice(0, matching)

    if (dropped.length > 0 || state.historyDirty) {
        writeHistory(next, 'replace')
    }

    added.forEach((modal) => {
        next = [...next, { id: modal.id, pushed: true }]
        writeHistory(next, 'push')
    })

    state.history = next
    state.historyDirty = false
}

function writeHistory(links: HistoryLink[], method: 'push' | 'replace'): void {
    const top = links.length ? stack.find(links[links.length - 1].id) : null
    const url = top?.url ?? currentBaseUrl() ?? state.page!.url

    if (!top && isModalPage(state.page!)) {
        // The last modal of a direct visit without a base URL closed
        inertia.router.visit(url === state.page!.url ? '/' : url, { replace: true })

        return
    }

    inertia.router[method]({
        url,
        preserveScroll: true,
        preserveState: true,
        rememberedState: rememberedStateWith(links),
    } as Parameters<typeof inertia.router.push>[0])

    if (!top) {
        state.baseUrl = stack.baseUrl
    }
}

function rememberedStateWith(links: HistoryLink[]): Record<string, unknown> {
    const { [HISTORY_KEY]: _snapshot, ...remembered } = (state.page?.rememberedState ?? {}) as Record<string, unknown>
    const modals = links
        .map((link) => ({ link, modal: stack.find(link.id) }))
        .filter(({ modal }) => modal?.page)
        .map(({ link, modal }) => ({ id: link.id, pushed: link.pushed, page: modal!.page!, config: storableConfig(modal!.config) }))

    return modals.length ? { ...remembered, [HISTORY_KEY]: { baseUrl: currentBaseUrl(), modals } satisfies HistorySnapshot } : remembered
}

/**
 * The config of a modal without the elements it may hold, such as a portal or a focus target, which the history can't store.
 */
function storableConfig(config: ModalProps): ModalProps {
    return Object.fromEntries(Object.entries(config).filter(([, value]) => !(value instanceof Element)))
}

function snapshotOf(page: PageResponse): HistorySnapshot | null {
    const snapshot = (page.rememberedState as Record<string, unknown> | undefined)?.[HISTORY_KEY] as HistorySnapshot | undefined

    return snapshot?.modals?.length ? snapshot : null
}
