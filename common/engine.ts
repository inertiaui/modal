import { ResponseCache } from './cache'
import { getConfig } from './config'
import { generateId, getHeader, isBrowser, samePath, sameUrl, toPath, toUrl } from './helpers'
import { inertia } from './inertia'
import {
    CLOSE_FLASH,
    HEADER_BASE_URL,
    HEADER_MODAL,
    MODAL_PROP,
    isModalPage,
    prefetchCache,
    prepareRequest,
    requestPage,
    takeLocationVisitBaseUrl,
} from './request'
import { mainPage } from './setup'
import { Modal, stack, stackHooks, type ModalOptions } from './stack'
import type { CloseReason, ModalPageMeta, ModalProps, PageResponse, PrefetchOptions, ReloadAllOptions, ReloadOnCloseOptions, VisitOptions } from './types'

/**
 * The key under the main page's remembered state that holds the navigate
 * modals of a history entry, so Back and Forward can restore them.
 */
const HISTORY_KEY = '_inertiaui_modal'

/**
 * How many modal routes may open beneath each other on a direct visit.
 */
const MAX_NESTED_BASES = 5

/**
 * The ways the user closes a modal, after which its reloadOnClose option reloads what's beneath it.
 */
const USER_CLOSES: CloseReason[] = ['escape', 'outside', 'close-button', 'swipe', 'back', 'programmatic']

type ReloadOnCloseOption = ModalProps['reloadOnClose']

/**
 * How the component that renders each modal resolves its reloadOnClose option, see trackReloadOnClose().
 */
const reloadOptions = new WeakMap<Modal, () => ReloadOnCloseOption>()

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

/**
 * What the server's closeModal() flashes: 'top' or 'all', or how many modals
 * to close, or all of them, with the result the lowest of them closes with.
 */
type CloseInstruction = 'top' | 'all' | { levels?: number; all?: boolean; result?: unknown }

/**
 * A visit as the router's before event passes it, with the options it was made with.
 */
interface RouterVisit {
    id: string
    url: URL
    method: string
    async: boolean
    prefetch?: boolean
    replace: boolean
    preserveUrl: boolean
    [option: string]: unknown
}

const state = {
    installed: false,
    /** Whether an instant modal has a loading panel to show, which the ModalRoot decides. */
    hasLoadingPanel: (): boolean => true,
    /** The main page, as the router last rendered it. */
    page: null as PageResponse | null,
    /** The last main page that wasn't a modal page. */
    previousPage: null as PageResponse | null,
    /** The base page's identity, kept across prop reloads and modal history updates, until the user leaves it. */
    basePage: null as Pick<PageResponse, 'component' | 'url'> | null,
    /** The URL of the page beneath the modals, kept until the history is in step after they close. */
    baseUrl: null as string | null,
    /** The navigate modals the current history entry holds. */
    history: [] as HistoryLink[],
    historyDirty: false,
    historySyncScheduled: false,
    /** The pushes and replaces that writeHistory() asked the router for, until they finished. */
    pendingWrites: 0,
    /** A step back over the entries of closed modals that waits for those, see syncHistory(). */
    historySyncHeld: false,
    /** The step back over the entries of closed modals that the browser hasn't taken yet, and the page it leaves. */
    expectingBack: null as { page: PageResponse | null; steps: number } | null,
    /** Reloads of the page beneath that started before the history was in step with the modals that closed, see holdUntilHistoryInStep(). */
    heldVisits: [] as RouterVisit[],
    /** The reloads of the modals the user just closed, with the modals that were open beneath each, see reloadBeneath(). */
    reloadsOnClose: [] as { beneath: Modal[]; options: ReloadOnCloseOptions }[],
    /** Router visits made by the engine itself, such as loading the page beneath a direct visit. */
    ownVisits: new WeakSet<URL>(),
    pushedVisits: new Set<string>(),
    /** The main page when each visit started, to tell whether the visit rendered a page. */
    visitPages: new Map<string, PageResponse | null>(),
    /** The form submission in flight, and the modal page it landed on while the page it was submitted from kept rendering, see keepPageBeneath(). */
    submission: null as Submission | null,
    /** A visit the user confirmed to leave guarded modals for, made again after an async confirm. */
    approvedVisit: false,
    /** Going forward again after the user chose to stay on Back, so the popstate it causes is skipped. */
    restoringEntry: false,
    /** The popstate whose history entry restoreEntry() restores, until the router shows it. Until then, it shows the modal's. */
    restoring: null as PopStateEvent | null,
    /** The replacement of the entry of modals that closed, with the base URL their held reloads use. */
    replacing: null as { baseUrl: string | null } | null,
    /** A popstate the user confirmed after an async confirm, dispatched again for the router. */
    replayingPopstate: false,
    /** The history entries the engine wrote for navigate modals, with the URL of the page beneath them. */
    modalEntries: [] as { url: string; baseUrl: string }[],
    /** The popstate whose encrypted entry the router decrypts, until the next popstate. */
    decrypting: null as PopStateEvent | null,
}

interface Submission {
    id: string
    /** The modal page the submission landed on, while the page it was submitted from renders in its place. */
    landed: PageResponse | null
    /** The component of that page. */
    component: string | null
}

export interface InstallOptions {
    initialPage: PageResponse
    /** Whether an instant modal has a loading panel to show while its page loads. Without one, it opens once its page arrives. */
    hasLoadingPanel?: () => boolean
}

/**
 * Connect the modal stack to the router: follow the main page, keep history
 * in step with navigate modals, open modals from modal pages, and close them
 * when the user leaves the page beneath them. Runs once, in the browser,
 * before the router initializes, so it sees the initial navigate event and
 * handles popstate before the router does.
 */
export function install({ initialPage, hasLoadingPanel }: InstallOptions): void {
    trackPage(initialPage)

    if (hasLoadingPanel) {
        // From the ModalRoot that set up last
        state.hasLoadingPanel = hasLoadingPanel
    }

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

        scheduleReloadOnClose(modal, reason)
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

    router.on('before', (event) => onBeforeVisit(event.detail.visit as unknown as RouterVisit))
    router.on('start', (event) => onStartVisit(event.detail.visit as unknown as RouterVisit))
    router.on('navigate', (event) => onNavigate(event.detail.page as unknown as PageResponse, event.detail.type))
    router.on('success', (event) => trackPage(event.detail.page as unknown as PageResponse))
    router.on('error', (event) => event.detail.page && trackPage(event.detail.page as unknown as PageResponse))
    router.on('clientVisit', (event) => trackPage(event.detail.page as unknown as PageResponse))
    router.on('finish', (event) => onFinishVisit(event.detail.visit))
    router.on('flash', (event) => handleCloseFlash(event.detail.flash))
}

/**
 * Open a modal from a URL, a local modal from #name, or a component with a
 * Modal or HeadlessModal at its root.
 */
export async function visitModal(href: string | object, options: VisitOptions = {}): Promise<Modal> {
    if (!isBrowser) {
        throw new Error("Modals open in the browser only, so visitModal() can't run during server-side rendering.")
    }

    if (!state.installed) {
        throw new Error('Inertia Modal is not set up. Pass withModal to the withApp option of createInertiaApp(), or render ModalRoot in your setup.')
    }

    if (typeof href !== 'string') {
        return openComponentModal(href, options)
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
    // An instant modal opens at once, and shows its page once the server responds
    const loading = !page && options.instant && state.hasLoadingPanel() ? openLoadingModal(id, options) : null

    if (!page) {
        const request = requestPage({
            url,
            method,
            data,
            headers: { ...options.headers, [HEADER_MODAL]: id, ...baseUrlHeader() },
            page: state.page,
            // The loading panel of an instant modal already shows the request
            progress: options.progress ?? (loading ? false : (getConfig('progress') as VisitOptions['progress'])),
        }).catch((error) => ({ type: 'handled' as const, error }))

        const result = loading ? await Promise.race([request, loading.closed.then(() => null)]) : await request

        if (!result) {
            // The user closed the instant modal before its page arrived
            return loading!
        }

        if (result.type === 'handled' && result.error === undefined) {
            // The browser leaves the page for a full page visit, so the visit neither opens a modal nor fails. It still
            // settles, with a closed modal like an instant modal the user closed, in case the page stays, such as when
            // a listener of Inertia's location event cancels the visit, or the user cancels leaving the page.
            const modal = loading ?? new Modal({ id, config: options.config })
            modal.closeSelf('navigation', { force: true })

            return modal
        }

        if (result.type === 'handled') {
            loading?.close('error', { force: true })
            options.onError?.(result.error)

            throw result.error
        }

        page = result.page
        isModal = result.modal
    }

    handleCloseFlash(page.flash, loading)

    if (!isModal) {
        handOff(page)

        const error = new Error(`The response of ${url} is not a modal, so it was rendered as a page.`)
        options.onError?.(error)

        throw error
    }

    options.onSuccess?.()

    const modal = loading ? await showLoadedPage(loading, page, options) : await openPage(page, { ...options, id })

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

/**
 * Reload the page beneath and every open URL-backed modal, without leaving the stack.
 */
export function reloadAll(options: ReloadAllOptions = {}): void {
    reloadBase(
        options,
        openModals().map((modal) => modal.reload(options)),
    )
}

/**
 * Reload what's beneath the modal once the user closes it, as its reloadOnClose option asks. The component that
 * renders the modal resolves the option from the visit, its own props, and the config, at the moment the modal
 * closes. Until a component renders it, the visit and the config decide.
 */
export function trackReloadOnClose(modal: Modal, resolve: () => ReloadOnCloseOption): void {
    reloadOptions.set(modal, resolve)
}

function scheduleReloadOnClose(modal: Modal, reason: CloseReason): void {
    if (!USER_CLOSES.includes(reason)) {
        return
    }

    const resolve = reloadOptions.get(modal)
    const option = resolve ? resolve() : (modal.config.reloadOnClose ?? (getConfig('reloadOnClose') as ReloadOnCloseOption))

    if (!option) {
        return
    }

    if (state.reloadsOnClose.length === 0) {
        // The modals that close together, such as on Back, reload what stays beneath them once
        queueMicrotask(reloadBeneath)
    }

    state.reloadsOnClose.push({
        beneath: stack.modals.slice(0, Math.max(modal.index, 0)).filter((other) => other.isOpen),
        options: option === true ? {} : option === 'all' ? { all: true } : option,
    })
}

/**
 * Reload the modal that stays open beneath the modals the user closed, or the page when none does. A reload of the
 * page goes to the page beneath the modals once the history is in step, see holdUntilHistoryInStep().
 */
function reloadBeneath(): void {
    // A modal beneath may close as part of the same close, once its async beforeClose callback lets it
    const deciding = state.reloadsOnClose.flatMap(({ beneath }) => beneath).find((modal) => modal.pendingClose)

    if (deciding) {
        deciding.pendingClose!.then(reloadBeneath, reloadBeneath)

        return
    }

    const reloads = new Map<Modal | null, ReloadAllOptions>()

    state.reloadsOnClose.splice(0).forEach(({ beneath, options }) => {
        const { all, ...props } = options
        const targets = all ? [...openModals().filter((modal) => modal.page), null] : [beneath.filter((modal) => modal.isOpen).at(-1) ?? null]

        targets.forEach((target) => {
            const other = reloads.get(target)

            reloads.set(target, other ? mergeReloads(other, props) : props)
        })
    })

    const pending = [...reloads].flatMap(([target, options]) => (target ? [target.reload(options)] : []))
    const base = reloads.get(null)

    if (base) {
        reloadBase(base, pending)
    }
}

/**
 * Wait for modals that may close on an error to settle the URL, without reloading another page the user visited meanwhile.
 */
function reloadBase(options: ReloadAllOptions, pending: Promise<void>[]): void {
    const { closeOnError: _closeOnError, ...props } = options
    const page = state.basePage

    if (!pending.length) {
        inertia.router.reload(props)

        return
    }

    Promise.all(pending).then(() => {
        if (page && page === state.basePage) {
            inertia.router.reload(props)
        }
    })
}

/**
 * The props that two closes reload together: the props each of them reloads, or all of them.
 */
function mergeReloads(first: ReloadAllOptions, second: ReloadAllOptions): ReloadAllOptions {
    const errors =
        first.closeOnError || second.closeOnError ? { closeOnError: [...new Set([...(first.closeOnError ?? []), ...(second.closeOnError ?? [])])] } : {}

    if (first.only?.length && second.only?.length) {
        const only = ({ only = [], except = [] }: ReloadAllOptions) => only.filter((prop) => !except.includes(prop))

        return { ...errors, only: [...new Set([...only(first), ...only(second)])] }
    }

    if (first.except?.length && second.except?.length) {
        return { ...errors, except: first.except.filter((prop) => second.except!.includes(prop)) }
    }

    return errors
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

    const modal = new Modal({ ...visitCallbacks(options), id: options.id, page, component, config: options.config, navigate })
    const replaced = options.index === undefined && (options.replace ?? meta.replace) ? stack.top() : null

    if (replaced) {
        replaceWith(replaced, modal)
        replaced.close('replace', { force: true })
    }

    stack.add(modal, options.index)
    modal.loadDeferredProps()

    if (navigate && options.pushHistory !== false) {
        scheduleHistorySync()
    }

    return modal
}

/**
 * The callbacks and listeners of a visit, which the modal it opens calls.
 */
function visitCallbacks(
    options: VisitOptions,
): Pick<ModalOptions, 'beforeClose' | 'onClose' | 'onClosePrevented' | 'onAfterEnter' | 'onAfterLeave' | 'listeners'> {
    return {
        beforeClose: options.beforeClose,
        onClose: options.onClose,
        onClosePrevented: options.onClosePrevented,
        onAfterEnter: options.onAfterEnter,
        onAfterLeave: options.onAfterLeave,
        listeners: options.listeners,
    }
}

/**
 * Let a navigate modal take over the history entry of the navigate modal it replaces.
 */
function replaceWith(replaced: Modal, modal: Modal): void {
    if (modal.navigate && replaced.navigate) {
        state.history = state.history.map((link) => (link.id === replaced.id ? { ...link, id: modal.id } : link))
        state.historyDirty = true
    }
}

/**
 * Put an instant modal on the stack, in its loading state, until its page arrives.
 */
function openLoadingModal(id: string, options: VisitOptions): Modal {
    rememberBaseUrl(null)

    return stack.add(
        new Modal({
            ...visitCallbacks(options),
            id,
            loading: true,
            config: options.config,
            navigate: options.navigate ?? (getConfig('navigate') as boolean),
        }),
    )
}

/**
 * Show the page of an instant modal in place of its loading panel. A modal
 * that replaces the top one does so now, as the modal it replaces stayed
 * open beneath the loading panel.
 */
async function showLoadedPage(modal: Modal, page: PageResponse, options: VisitOptions): Promise<Modal> {
    const component = await inertia.router.resolveComponent(page.component)

    if (!modal.isOpen) {
        return modal
    }

    const meta = (page.props[MODAL_PROP] as ModalPageMeta | undefined) ?? { baseUrl: null, replace: false }
    const replaced = (options.replace ?? meta.replace) ? modal.getParentModal() : null

    rememberBaseUrl(meta.baseUrl)

    if (replaced) {
        replaceWith(replaced, modal)
        // On its own, as closing it would close the modal stacked on it
        replaced.closeSelf('replace', { force: true })
    }

    modal.component = component
    modal.loading = false
    modal.updatePage(page)
    modal.loadDeferredProps()

    if (modal.navigate) {
        scheduleHistorySync()
    }

    return modal
}

function openLocalModal(name: string, options: VisitOptions): Promise<Modal> {
    if (!stack.hasLocalModal(name)) {
        return Promise.reject(new Error(`The local modal "${name}" has not been registered.`))
    }

    const kept = stack.keepsMounted(name) ? stack.keptModal(name) : null

    if (kept?.isOpen) {
        return Promise.resolve(kept)
    }

    rememberBaseUrl(null)

    const modal =
        kept ?? new Modal({ ...visitCallbacks(options), name, props: options.props ?? {}, config: options.config, keepMounted: stack.keepsMounted(name) })

    // A kept modal opens again as the same modal, so its mounted components keep their state
    kept?.reopen({ ...visitCallbacks(options), props: options.props, config: options.config })

    if (options.replace) {
        stack.top()?.close('replace', { force: true })
    }

    return Promise.resolve(stack.add(modal))
}

/**
 * Open a component, with a Modal or HeadlessModal at its root, as a modal without a URL.
 */
function openComponentModal(component: object, options: VisitOptions): Promise<Modal> {
    rememberBaseUrl(null)

    const modal = new Modal({ ...visitCallbacks(options), component, props: options.props ?? {}, config: options.config })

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

    const pageUrl = state.expectingBack ? state.baseUrl : state.page && !isModalPage(state.page) ? state.page.url : null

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

    const submission = state.submission

    if (submission?.landed && (isModalPage(page) || page.component !== submission.component || !sameUrl(page.url, submission.landed.url))) {
        // A client visit left the page a form submission kept in place of the
        // modal page it landed on, such as in its onSuccess callback
        submission.landed = null
    }

    if (isModalPage(page)) {
        if (!samePath((page.props[MODAL_PROP] as ModalPageMeta).baseUrl, state.basePage?.url)) {
            state.basePage = null
        }
    } else {
        // While a modal URL shows in the address bar, the page beneath it lives at the base URL,
        // also while a form submission waits to open the modal page it landed on over that page
        const landed = submission?.landed
        const baseUrl = landed ? (landed.props[MODAL_PROP] as ModalPageMeta).baseUrl : stack.hasOpenModals() ? currentBaseUrl() : null
        const url = landed ? baseUrl : (snapshotOf(page)?.baseUrl ?? page.url)

        if (page.component !== state.basePage?.component || !sameUrl(url, state.basePage?.url)) {
            state.basePage = { component: page.component, url: url ?? page.url }
        }

        state.previousPage = baseUrl ? { ...page, url: baseUrl } : page
    }
}

/**
 * Close modals as the server asked with closeModal(): the top modals, top
 * first, with the result for the lowest of them, whose opener continues.
 * An instant modal that the response is for stays open.
 */
function handleCloseFlash(flash: Record<string, unknown> | undefined, keep: Modal | null = null): void {
    const instruction = flash?.[CLOSE_FLASH] as CloseInstruction | undefined
    const close = instruction === 'top' ? { levels: 1 } : instruction === 'all' ? { all: true } : instruction

    if (!close || typeof close !== 'object') {
        return
    }

    const open = stack.modals.filter((modal) => modal.isOpen && modal !== keep)
    const closing = close.all ? open : open.slice(-Math.max(close.levels ?? 1, 1))

    closing.reverse().forEach((modal, index) => modal.closeSelf('server', { force: true, result: index === closing.length - 1 ? close.result : undefined }))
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

function onBeforeVisit(visit: RouterVisit): boolean | void {
    if (state.ownVisits.has(visit.url)) {
        return
    }

    if (visit.deferredProps && mainPage.isModal) {
        // The modal on top of the skeleton loads the deferred props of its page itself
        return false
    }

    if (leavesModals(visit)) {
        // The before-close callbacks, such as guards, may keep the modals open, which cancels the visit
        const allowed = stack.allowClose(openModals(), 'navigation')

        if (allowed instanceof Promise) {
            allowed.then((confirmed) => confirmed && replayVisit(visit))

            return false
        }

        if (!allowed) {
            return false
        }
    }

    if (holdUntilHistoryInStep(visit)) {
        return false
    }

    state.visitPages.set(visit.id, state.page)

    if (visit.async) {
        // While a modal URL shows in the address bar, reloads of the page
        // beneath it, such as deferred props and polls, go to that page's URL.
        // The router reloads deferred props from the URL of a navigate modal
        // before it announces that URL, so the open modals' URLs count too.
        // Once the modals closed and the history is in step, a reload is the page's own.
        const baseUrl = stack.hasOpenModals() || state.expectingBack ? currentBaseUrl() : null
        const modalUrls = [state.page?.url, ...openModals().map((modal) => modal.url)]

        if (baseUrl && !sameUrl(visit.url, baseUrl) && modalUrls.some((url) => sameUrl(visit.url, url))) {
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
 * A form submission keeps the state of the page it's made from, so that page
 * also stays beneath a modal page the submission lands on. Its own
 * onBeforeUpdate callback gets the page the router is about to render, once
 * the request is under way. A GET visit renders that page anew, and its
 * response may come from the prefetch cache, which must stay as it is.
 */
function onStartVisit(visit: RouterVisit): void {
    if (visit.async || visit.prefetch || visit.preserveState !== true || ['get', 'query'].includes(visit.method) || state.ownVisits.has(visit.url)) {
        return
    }

    const submission: Submission = { id: visit.id, landed: null, component: null }
    const onBeforeUpdate = visit.onBeforeUpdate as (page: PageResponse) => void

    state.submission = submission
    visit.onBeforeUpdate = (page: PageResponse) => {
        onBeforeUpdate(page)

        // The router passes the callbacks of a submission on to the visit that
        // follows a redirect the server sent as a 409 response, which isn't one
        if (state.submission === submission) {
            keepPageBeneath(page, submission)
        }
    }
}

/**
 * Whether a visit leaves the page beneath the modals, so they close once it
 * lands. A visit that submits data may redirect back, so the server decides,
 * as it does for a visit to the URL of an open modal or the page beneath.
 */
function leavesModals(visit: RouterVisit): boolean {
    if (state.approvedVisit || visit.async || visit.prefetch || visit.method !== 'get' || !stack.hasOpenModals()) {
        return false
    }

    return !samePath(visit.url, currentBaseUrl()) && !openModals().some((modal) => samePath(modal.url, visit.url))
}

/**
 * Make a visit again, once the user confirmed to leave the guarded modals with an async confirm.
 */
function replayVisit(visit: RouterVisit): void {
    const { id: _id, cancelled: _cancelled, completed: _completed, interrupted: _interrupted, url, ...options } = visit

    state.approvedVisit = true

    try {
        inertia.router.visit(url, options as Parameters<typeof inertia.router.visit>[1])
    } finally {
        state.approvedVisit = false
    }
}

/**
 * Hold a reload of the history entry of a navigate modal that closed, such as router.reload() from its close
 * event, until the browser went back over that entry and the router shows the entry it went to. The reload
 * then goes to the page beneath the modals instead of the modal URL, and its response can't land on the
 * entry of the modal. After Back, the reload goes to the URL the browser went to, while the router still
 * shows the modal's entry. When the engine can't go back over the entry, such as the entry of a modal that a
 * direct visit or a form submission landed on, it replaces the entry, and the reload waits for that.
 */
function holdUntilHistoryInStep(visit: RouterVisit): boolean {
    const replacing = state.replacing !== null
    const baseUrl = state.replacing?.baseUrl ?? currentBaseUrl()
    const closed = state.history.filter((link) => !stack.find(link.id)?.isOpen)
    const steppingBack = replacing || state.expectingBack !== null || state.restoring !== null || closed.length > 0

    if (!visit.async || !['get', 'query'].includes(visit.method) || !baseUrl || !steppingBack || !state.page) {
        return false
    }

    if (
        !(samePath(visit.url, state.page.url) || samePath(visit.url, window.location.href)) ||
        !(replacing || state.pendingWrites > 0 || closed.some((link) => !link.pushed) || wroteModalEntry(state.page.url, baseUrl))
    ) {
        return false
    }

    const location = toUrl(window.location.href)
    const source = samePath(visit.url, location) ? location : toUrl(state.page.url)
    const url = sameUrl(source, baseUrl) ? toUrl(visit.url) : toUrl(baseUrl)

    if (visit.method === 'get' && !sameUrl(source, baseUrl)) {
        // Inertia already merged GET data into the URL. Carry its changed fields onto the base query,
        // leaving the modal's own query behind. A nested object or array replaces the whole field.
        const fields = new Set([...source.searchParams.keys(), ...visit.url.searchParams.keys()].map((key) => key.split('[')[0]))

        fields.forEach((field) => {
            const entries = (params: URLSearchParams) => {
                const values = new Map<string, string>()
                const indices = new Map<string, number>()

                ;[...params]
                    .filter(([key]) => key.split('[')[0] === field)
                    .forEach(([key, value]) => {
                        // Inertia may index bracketed arrays and collapse repeated scalar keys while merging GET data.
                        const indexed = key.replace(/\[\]/g, (_match, offset: number) => {
                            const prefix = key.slice(0, offset)
                            const index = indices.get(prefix) ?? 0
                            indices.set(prefix, index + 1)

                            return `[${index}]`
                        })

                        values.set(indexed, value)
                    })

                return [...values].sort(([a], [b]) => a.localeCompare(b))
            }

            if (JSON.stringify(entries(source.searchParams)) === JSON.stringify(entries(visit.url.searchParams))) {
                return
            }

            ;[...url.searchParams.keys()].filter((key) => key.split('[')[0] === field).forEach((key) => url.searchParams.delete(key))
            ;[...visit.url.searchParams].filter(([key]) => key.split('[')[0] === field).forEach(([key, value]) => url.searchParams.append(key, value))
        })
    }

    // The visit's onBefore callback already approved this reload before the router's before event.
    state.heldVisits.push({ ...visit, url, onBefore: undefined })

    return true
}

/**
 * Make the held reloads once the router shows the history entry the engine went back to or wrote. Inertia drops the
 * response of a reload when the page's URL changed after the reload started.
 */
function replayHeldVisits(): void {
    const replacing = state.replacing
    state.replacing = null

    if (replacing) {
        // A modal may have opened while the base page loaded. Write its entry before replaying the reloads.
        syncHistory()

        return
    }

    const preserveUrl = openModals().some((modal) => modal.navigate)
    state.heldVisits.splice(0).forEach((visit) => {
        if (!visit.url.hash && state.page && sameUrl(visit.url, state.page.url)) {
            visit.url.hash = toUrl(state.page.url).hash
        }

        replayVisit({ ...visit, preserveUrl: visit.preserveUrl || preserveUrl })
    })
}

/**
 * Drop the held reloads when the browser went to another page instead of the page beneath the modals.
 */
function dropHeldVisits(): void {
    state.replacing = null
    state.heldVisits = []
    state.reloadsOnClose = []
}

function openModals(): Modal[] {
    return stack.modals.filter((modal) => modal.isOpen)
}

/**
 * After a visit by the router: open the modal it landed on, keep the modals
 * when it landed back on the page beneath them, or close them when it left.
 */
function onFinishVisit(visit: { id: string; url: URL; async: boolean; completed: boolean; invalidateCacheTags?: string | string[] }): void {
    const own = state.ownVisits.delete(visit.url)
    const pushed = state.pushedVisits.delete(visit.id)
    const pageAtStart = state.visitPages.get(visit.id)
    const submission = state.submission?.id === visit.id ? state.submission : null
    state.visitPages.delete(visit.id)

    if (submission) {
        state.submission = null
    }

    if (visit.completed && visit.invalidateCacheTags?.length) {
        prefetchCache.flush(visit.invalidateCacheTags)
    }

    // Inertia also completes a visit the server answered with an error page, which renders no page
    if (own || visit.async || !visit.completed || !state.page || state.page === pageAtStart) {
        return
    }

    // The modal page the visit landed on, also when the page it was submitted from kept rendering in its place
    const page = submission?.landed ?? state.page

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

    if (type === 'initial') {
        // A modal that loaded with a full page visit, such as after the asset version changed,
        // opens over the page that was beneath the modals instead of its base URL
        const baseUrl = takeLocationVisitBaseUrl(page.url)

        if (isModalPage(page)) {
            const meta = page.props[MODAL_PROP] as ModalPageMeta

            landOnModalPage(baseUrl ? { ...page, props: { ...page.props, [MODAL_PROP]: { ...meta, baseUrl } } } : page, { pushed: false })
        }
    } else if (type === 'history') {
        restoreFromHistory(page)
    }
}

/**
 * A form submission landed on a modal page over the page it was submitted
 * from, such as a login form that redirects to a two-factor modal. Render
 * that page in place of the modal page, instead of the skeleton, so it keeps
 * its state, as on a submission that redirects back to it. It takes the URL,
 * the shared props, and the flash data of the response. The modal opens on
 * top of it once the visit finishes.
 */
function keepPageBeneath(page: PageResponse, submission: Submission): void {
    // While the skeleton renders, there's no page to keep
    const beneath = state.page && !isModalPage(state.page) ? state.previousPage : null
    const meta = isModalPage(page) ? (page.props[MODAL_PROP] as ModalPageMeta) : null

    if (!beneath || !meta?.baseUrl || !samePath(meta.baseUrl, beneath.url)) {
        return
    }

    const landed = { ...page }
    const { [HISTORY_KEY]: _snapshot, ...remembered } = (beneath.rememberedState ?? {}) as Record<string, unknown>

    // The router renders the very page it passes to the onBeforeUpdate callback.
    // The response of a form submission is never cached, so rewriting it is safe.
    Object.keys(page).forEach((key) => delete page[key])
    Object.assign(page, beneath, {
        url: landed.url,
        props: { ...beneath.props, ...sharedPropsOf(landed) },
        flash: landed.flash,
        clearHistory: landed.clearHistory,
        encryptHistory: landed.encryptHistory,
        deferredProps: undefined,
        // The latest values, as the router reads them from the history entry it's about to leave
        rememberedState: Object.fromEntries(Object.keys(remembered).map((key) => [key, inertia.router.restore(key)])),
    })

    submission.landed = landed
    submission.component = beneath.component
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
        top.loadDeferredProps()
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

    state.historyDirty = false

    inertia.router.replace({
        ...page,
        props: { ...page.props, ...sharedPropsOf(landed) },
        url: landed.url,
        deferredProps: undefined,
        preserveScroll: true,
        // A page that kept rendering beneath the modal keeps its state, while the skeleton makes way for a page that mounts anew
        preserveState: !!state.page && !isModalPage(state.page),
        rememberedState: rememberedStateWith(state.history),
    } as Parameters<typeof inertia.router.replace>[0])
}

/**
 * The props of a page that every page shares, such as the user and flash messages.
 */
function sharedPropsOf(page: PageResponse): Record<string, unknown> {
    return Object.fromEntries((page.sharedProps ?? []).filter((key) => key in page.props).map((key) => [key, page.props[key]]))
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
            state.ownVisits.add(visit.url)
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
    state.expectingBack = null
    dropHeldVisits()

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
    state.decrypting = null

    if (state.restoringEntry) {
        // The entry the user stayed on, which the router still shows
        state.restoringEntry = false
        event.stopImmediatePropagation()

        return
    }

    const back = state.expectingBack

    if (back?.page && state.page && (state.page.component !== back.page.component || !sameUrl(state.page.url, back.page.url))) {
        // A busy browser took the step back only after another visit pushed its page, so it went back over that page
        event.stopImmediatePropagation()
        state.expectingBack = null
        state.restoringEntry = true
        dropHeldVisits()
        window.history.go(back.steps)

        return
    }

    const target = event.state?.page as PageResponse | ArrayBuffer | undefined
    const closedByModalEntry = target instanceof ArrayBuffer && !state.expectingBack ? modalsClosedByStepTo(toPath(window.location.href)) : null

    if (!state.expectingBack && !state.replayingPopstate && !allowsHistoryNavigation(event, closedByModalEntry ?? modalsClosedBy(target))) {
        event.stopImmediatePropagation()

        return
    }

    if (closedByModalEntry !== null) {
        // The engine can't read the encrypted entry of a navigate modal. Once the modals it closes
        // may close, the router decrypts it, which also makes it the router's current entry,
        // and the engine restores it like a readable entry.
        event.stopImmediatePropagation()
        state.decrypting = event

        inertia.router
            .decryptHistory()
            .catch(() => null)
            .then((page) => {
                if (state.decrypting !== event) {
                    // The user already went on to another entry
                    return
                }

                state.decrypting = null

                if (!page || !restoreEntry(event, page as unknown as PageResponse)) {
                    // Such as an entry the router can't decrypt after clearHistory(), which Inertia loads again as well
                    inertia.router.visit(window.location.href, { preserveState: true, preserveScroll: true, replace: true })
                }
            })

        return
    }

    restoreEntry(event, target)
}

/**
 * The open modals that a step to the encrypted history entry at the URL
 * closes, when it's the entry of a navigate modal over the page beneath, as
 * the engine tells without reading the entry: Back to an open modal closes
 * the modals above it, and Forward to an entry the engine wrote closes the
 * modals the current entry doesn't hold. Null for any other entry.
 */
function modalsClosedByStepTo(url: string): Modal[] | null {
    const current = state.page
    const baseUrl = stack.hasOpenModals() ? currentBaseUrl() : current?.url

    if (!current || isModalPage(current) || sameUrl(url, baseUrl)) {
        return null
    }

    const open = openModals()
    const index = open.findIndex((modal) => modal.navigate && sameUrl(modal.url, url))

    if (index !== -1) {
        return open.slice(index + 1)
    }

    if (!wroteModalEntry(url, baseUrl)) {
        return null
    }

    return open.filter((modal) => !state.history.some((link) => link.id === modal.id))
}

/**
 * Whether the engine wrote a history entry at the URL for navigate modals over the page beneath at the base URL.
 */
function wroteModalEntry(url: string, baseUrl: string | null | undefined): boolean {
    return state.modalEntries.some((entry) => sameUrl(entry.url, url) && sameUrl(entry.baseUrl, baseUrl))
}

/**
 * Restore the history entry the browser went to when it holds the page
 * beneath the modals. Returns false when the router restores it instead.
 */
function restoreEntry(event: PopStateEvent, target: PageResponse | ArrayBuffer | undefined): boolean {
    const current = state.page
    const expectingBack = state.expectingBack

    if (!target || !current || isModalPage(current)) {
        return false
    }

    let url: string
    let rememberedState: Record<string, unknown>
    let snapshot: HistorySnapshot | null = null

    if (target instanceof ArrayBuffer) {
        // The engine can't read an encrypted entry, but its own step back and Back to the page
        // beneath the modals lead to the page it holds, at the URL the browser shows now
        url = toPath(window.location.href)

        if (!expectingBack && !(stack.hasOpenModals() && sameUrl(url, currentBaseUrl()))) {
            // Another modal or another page: the router restores it and onNavigate follows
            return false
        }

        rememberedState = rememberedStateWith(expectingBack ? state.history : [])
    } else {
        if (typeof target.component !== 'string') {
            return false
        }

        snapshot = snapshotOf(target)
        const baseUrl = snapshot?.baseUrl ?? target.url
        const samePage = target.component === current.component && sameUrl(baseUrl, currentBaseUrl() ?? current.url)

        if (!samePage || (!expectingBack && !stack.hasOpenModals() && !snapshot)) {
            // Another page: the router restores it and onNavigate follows
            return false
        }

        url = target.url
        rememberedState = target.rememberedState ?? {}
    }

    event.stopImmediatePropagation()
    state.expectingBack = null
    state.restoring = event

    inertia.router.replace({
        url,
        preserveScroll: true,
        preserveState: true,
        rememberedState,
        onFinish: () => {
            // After Back twice in a row, the router shows the entry of the first Back before it shows the last one
            if (state.restoring === event) {
                state.restoring = null

                if (expectingBack) {
                    // A modal may have opened while the closed modals' entries were still being written or stepped over.
                    scheduleHistorySync()
                } else {
                    replayHeldVisits()
                }
            }
        },
    } as Parameters<typeof inertia.router.replace>[0])

    if (expectingBack) {
        // The engine went back over the entries of modals that already closed, so the modals
        // still open stay, such as a modal without an entry that replaced a navigate modal
        return true
    }

    if (snapshot) {
        reconcile(snapshot)
    } else {
        stack.closeAll('back', { force: true })
        state.history = []
    }

    return true
}

/**
 * Ask the before-close callbacks, such as guards, of the modals a history
 * entry closes. When they keep a modal open, go forward to the entry the
 * user left again. After an async confirm, dispatch the popstate again once
 * the user confirmed.
 */
function allowsHistoryNavigation(event: PopStateEvent, closing: Modal[]): boolean {
    const allowed = closing.length > 0 ? stack.allowClose(closing, 'back') : true

    if (allowed === true) {
        return true
    }

    const stay = () => {
        state.restoringEntry = true
        window.history.go(1)
    }

    if (allowed === false) {
        stay()
    } else {
        allowed.then((confirmed) => {
            if (!confirmed) {
                stay()

                return
            }

            state.replayingPopstate = true

            try {
                window.dispatchEvent(new PopStateEvent('popstate', { state: event.state }))
            } finally {
                state.replayingPopstate = false
            }
        })
    }

    return false
}

/**
 * The open modals that restoring a history entry closes.
 */
function modalsClosedBy(target: unknown): Modal[] {
    const open = openModals()

    if (open.length === 0 || target === undefined || target === null) {
        // Without a page, such as a hash change, the router keeps the current page
        return []
    }

    if (target instanceof ArrayBuffer || typeof (target as PageResponse).component !== 'string') {
        // An encrypted entry, which another page may hold
        return open
    }

    const page = target as PageResponse

    if (isModalPage(page)) {
        const meta = page.props[MODAL_PROP] as ModalPageMeta

        return meta.baseUrl !== null && samePath(meta.baseUrl, currentBaseUrl()) ? [] : open
    }

    const snapshot = snapshotOf(page)

    if (!snapshot || page.component !== state.page?.component || !samePath(snapshot.baseUrl, currentBaseUrl())) {
        return open
    }

    let matching = 0

    while (matching < open.length && matching < snapshot.modals.length && open[matching].id === snapshot.modals[matching].id) {
        matching++
    }

    return open.slice(matching)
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

    if (!state.page || state.replacing || state.expectingBack) {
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

    if (dropped.length > 0 && dropped.every((link) => link.pushed)) {
        if (state.pendingWrites > 0) {
            // The router writes an entry only once it resolved the page component again and, with history encryption,
            // encrypted the page, while the browser steps back at once. Stepping back over the entry of a modal that
            // closes before it's there, such as with the second click of a double click, would leave the entry beneath
            // instead, so the step waits for the router.
            state.historySyncHeld = true

            return
        }

        state.history = links.slice(0, matching)
        state.historyDirty = false

        if (!snapshotOf(state.page) && !sameUrl(state.page.url, currentBaseUrl())) {
            // A visit from the modal, such as its form, replaced the entry of the modal with another page, where the user stays
            dropHeldVisits()

            return
        }

        state.expectingBack = { page: state.page, steps: dropped.length }
        window.history.go(-dropped.length)

        return
    }

    let next = links.slice(0, matching)
    const replaces = dropped.length > 0 || state.historyDirty

    // The reloads held for the modals that closed go once the router shows the last entry it writes
    if (replaces) {
        if (dropped.length > 0 && added.length === 0) {
            state.replacing = { baseUrl: currentBaseUrl() }
        }

        writeHistory(next, 'replace', added.length === 0 ? replayHeldVisits : undefined)
    }

    added.forEach((modal, index) => {
        next = [...next, { id: modal.id, pushed: true }]
        writeHistory(next, 'push', index === added.length - 1 ? replayHeldVisits : undefined)
    })

    if (!replaces && added.length === 0) {
        replayHeldVisits()
    }

    state.history = next
    state.historyDirty = false
}

function writeHistory(links: HistoryLink[], method: 'push' | 'replace', onFinish?: () => void): void {
    const top = links.length ? stack.find(links[links.length - 1].id) : null
    const url = top?.url ?? currentBaseUrl() ?? state.page!.url
    const replacing = state.replacing

    if (!top && isModalPage(state.page!)) {
        // The last modal closed before its base page loaded, or without a base URL
        const target = url === state.page!.url ? '/' : url
        let current = { url: toUrl(target), started: false }
        const drop = () => {
            if (state.replacing === replacing) {
                dropHeldVisits()
            }
        }
        const finish = () => {
            if (state.replacing !== replacing) {
                return
            }

            if (sameUrl(state.page?.url, target)) {
                onFinish?.()
            } else {
                dropHeldVisits()
            }
        }

        inertia.router.visit(target, {
            replace: true,
            onBefore: (visit) => {
                state.ownVisits.add(visit.url)
                // A 409 redirect reuses its visit ID, but starts with a new URL object before canceling the original request.
                const leg = (current = { url: visit.url, started: false })
                let before: Event | null = null
                const remove = inertia.router.on('before', (event) => {
                    if (event.detail.visit.url === leg.url) {
                        before = event
                    }
                })

                queueMicrotask(() => {
                    remove()

                    if (current === leg && before?.defaultPrevented) {
                        drop()
                    }
                })
            },
            onStart: (visit) => {
                const leg = current
                leg.started = true

                if (visit.url === leg.url) {
                    return
                }

                // Cached responses replay their prefetch callbacks, then announce terminal responses synchronously.
                // Observe only that replay, since a location event carries no visit identity.
                let location = false
                let exception: Event | null = null
                const removeLocation = inertia.router.on('location', () => {
                    location = true
                })
                const removeException = inertia.router.on('httpException', (event) => {
                    exception = event
                    location = getHeader(event.detail.response.headers, 'X-Inertia') === undefined
                })

                queueMicrotask(() => {
                    removeLocation()
                    removeException()

                    if (current === leg && (location || exception?.defaultPrevented)) {
                        drop()
                    }
                })
            },
            onCancel: () => {
                if (current.started) {
                    drop()
                }
            },
            onSuccess: finish,
            onError: finish,
            onFinish: (visit) => {
                // Ignore the prefetch's replayed finish and the finish of an earlier redirect request.
                if (visit.url === current.url) {
                    drop()
                }
            },
        })

        return
    }

    state.pendingWrites++
    let written = false
    const markWritten = () => {
        written = true
    }

    try {
        inertia.router[method]({
            url,
            preserveScroll: true,
            preserveState: true,
            rememberedState: rememberedStateWith(links),
            onSuccess: markWritten,
            onError: markWritten,
            onFinish: () => {
                state.pendingWrites--

                if (!written && method === 'push') {
                    // A failed resolution wrote no entry for this modal, so closing it must not step over one.
                    state.history = state.history.filter((link) => link.id !== top?.id)
                }

                if (state.replacing === replacing) {
                    onFinish?.()
                }

                if (state.pendingWrites === 0 && state.historySyncHeld) {
                    state.historySyncHeld = false
                    scheduleHistorySync()
                }
            },
        } as Parameters<typeof inertia.router.push>[0])
    } catch (error) {
        // A synchronous resolver failure happens before the router attaches its onFinish callback.
        state.pendingWrites--
        throw error
    }

    const baseUrl = currentBaseUrl()

    if (!top) {
        state.baseUrl = stack.baseUrl
    } else if (baseUrl && !wroteModalEntry(url, baseUrl)) {
        state.modalEntries.push({ url, baseUrl })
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

/**
 * The navigate modals a history entry holds. The entry of a navigate modal
 * shows the URL of its top modal. An entry with another URL is one that a
 * visit from the modal replaced, such as the form it submitted, and the
 * router carried the modals over to it, so it holds none.
 */
function snapshotOf(page: PageResponse): HistorySnapshot | null {
    const snapshot = (page.rememberedState as Record<string, unknown> | undefined)?.[HISTORY_KEY] as HistorySnapshot | undefined
    const top = snapshot?.modals?.[snapshot.modals.length - 1]

    return snapshot && top && sameUrl(page.url, top.page.url) ? snapshot : null
}
