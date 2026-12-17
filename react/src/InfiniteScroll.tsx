import {
    getScrollableParent,
    type InfiniteScrollActionSlotProps,
    type InfiniteScrollRef,
    type InfiniteScrollSlotProps,
    type ReloadOptions as InertiaReloadOptions,
    type RequestPayload,
} from '@inertiajs/core'
import { InfiniteScroll as InertiaInfiniteScroll } from '@inertiajs/react'
import { observeVisibility } from '@inertiaui/vanilla'
import {
    createElement,
    forwardRef,
    useContext,
    useEffect,
    useImperativeHandle,
    useLayoutEffect,
    useRef,
    useState,
    type ComponentProps,
    type ElementType,
    type ForwardedRef,
    type HTMLAttributes,
    type ReactNode,
    type RefObject,
} from 'react'

import type { Modal, ReloadOptions } from '../../common'
import { ModalContext, useModalView } from './context'

type Slot<Props> = ReactNode | ((props: Props) => ReactNode)

export interface InfiniteScrollProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
    /** The name of the scroll prop, such as one from Inertia::scroll(). */
    data: string
    /** How many pixels before the start or end of the list the next page loads. */
    buffer?: number
    as?: ElementType
    /** Load pages with a button only. */
    manual?: boolean
    /** Switch to loading with a button after this many pages. */
    manualAfter?: number
    /** Keep the URL as it is. Inside a modal, the URL never changes. */
    preserveUrl?: boolean
    /** The list grows upward, such as a chat. */
    reverse?: boolean
    /** Scroll to the bottom when the list mounts. Defaults to reverse. */
    autoScroll?: boolean
    onlyNext?: boolean
    onlyPrevious?: boolean
    params?: ReloadOptions
    startElement?: string | RefObject<HTMLElement | null>
    endElement?: string | RefObject<HTMLElement | null>
    itemsElement?: string | RefObject<HTMLElement | null>
    children?: Slot<InfiniteScrollSlotProps>
    previous?: Slot<InfiniteScrollActionSlotProps>
    next?: Slot<InfiniteScrollActionSlotProps>
    loading?: Slot<InfiniteScrollActionSlotProps>
}

type Side = 'previous' | 'next'

const MERGE_INTENT_HEADER = 'X-Inertia-Infinite-Scroll-Merge-Intent'

/**
 * Inertia's InfiniteScroll, loading the pages of a scroll prop of the modal it
 * renders in. Outside a modal, it is Inertia's own.
 */
// With its display name in the same expression, so a bundler drops it from apps that don't render it
const InfiniteScroll = /* @__PURE__ */ Object.assign(
    /* @__PURE__ */ forwardRef<InfiniteScrollRef, InfiniteScrollProps>(function InfiniteScroll(props, ref) {
        const modal = useContext(ModalContext)

        return modal ? (
            <ModalInfiniteScroll {...props} modal={modal} forwardedRef={ref} />
        ) : (
            <InertiaInfiniteScroll {...(props as unknown as ComponentProps<typeof InertiaInfiniteScroll>)} ref={ref} />
        )
    }),
    { displayName: 'InertiaModalInfiniteScroll' },
)

export default InfiniteScroll

function resolveElement(value: string | RefObject<HTMLElement | null> | undefined, fallback: HTMLElement | null): HTMLElement | null {
    if (typeof value === 'string') {
        return document.querySelector<HTMLElement>(value)
    }

    return value ? value.current : fallback
}

function renderSlot<Props>(slot: Slot<Props> | undefined, props: Props, fallback: ReactNode = null): ReactNode {
    if (!slot) {
        return fallback
    }

    return typeof slot === 'function' ? slot(props) : slot
}

function ModalInfiniteScroll({
    modal,
    forwardedRef,
    data,
    buffer = 0,
    as = 'div',
    manual = false,
    manualAfter = 0,
    preserveUrl: _preserveUrl,
    reverse = false,
    autoScroll,
    onlyNext = false,
    onlyPrevious = false,
    params = {},
    startElement,
    endElement,
    itemsElement,
    children,
    previous,
    next,
    loading,
    ...attributes
}: InfiniteScrollProps & { modal: Modal; forwardedRef: ForwardedRef<InfiniteScrollRef> }) {
    const scrollProp = useModalView(modal)!.page?.scrollProps?.[data]

    if (!scrollProp) {
        throw new Error(`The modal's page does not contain a scroll prop named "${data}".`)
    }

    const [pages, setPages] = useState({ previous: scrollProp.previousPage, next: scrollProp.nextPage })
    const [loadingSide, setLoadingSide] = useState<Side | null>(null)
    const [failed, setFailed] = useState({ previous: false, next: false })
    const [requestCount, setRequestCount] = useState(0)
    const [elements, setElements] = useState<{ start: HTMLElement | null; end: HTMLElement | null; items: HTMLElement | null }>({
        start: null,
        end: null,
        items: null,
    })
    const startRef = useRef<HTMLDivElement>(null)
    const endRef = useRef<HTMLDivElement>(null)
    const itemsRef = useRef<HTMLElement>(null)
    const loadingRef = useRef(false)
    const preserveScroll = useRef<{ parent: HTMLElement; height: number } | null>(null)

    const scrollableParent = () => getScrollableParent(elements.items) ?? (document.scrollingElement as HTMLElement | null)

    // Refs and selectors resolve once the elements are in the DOM
    useEffect(() => {
        const start = resolveElement(startElement, startRef.current)
        const end = resolveElement(endElement, endRef.current)
        const items = resolveElement(itemsElement, itemsRef.current)

        if (start !== elements.start || end !== elements.end || items !== elements.items) {
            setElements({ start, end, items })
        }
    })

    // A reload of the list from page one, such as after changing a filter, starts over
    useEffect(() => {
        if (scrollProp.reset) {
            setPages({ previous: scrollProp.previousPage, next: scrollProp.nextPage })
            setFailed({ previous: false, next: false })
            setRequestCount(0)
        }
    }, [scrollProp])

    const fetchPage = (side: Side, reloadOptions: ReloadOptions = {}) => {
        const page = pages[side]

        if (loadingRef.current || page === null || page === undefined) {
            return
        }

        const options = { ...params, ...reloadOptions }
        const parent = scrollableParent()
        loadingRef.current = true
        setLoadingSide(side)
        setFailed((current) => ({ ...current, [side]: false }))

        // Content added above the visible items keeps them in place
        if (parent && (side === 'previous') !== reverse) {
            preserveScroll.current = { parent, height: parent.scrollHeight }
        }

        modal.reload({
            preserveErrors: true,
            ...options,
            data: { ...(options.data as Record<string, unknown>), [scrollProp.pageName]: page } as RequestPayload,
            only: [...(options.only ?? []), data],
            preserveUrl: true,
            headers: { [MERGE_INTENT_HEADER]: side === 'previous' ? 'prepend' : 'append', ...options.headers },
            onSuccess: (props) => {
                const loaded = modal.page?.scrollProps?.[data]

                if (loaded) {
                    setPages((current) => ({ ...current, [side]: side === 'next' ? loaded.nextPage : loaded.previousPage }))
                }

                setRequestCount((count) => count + 1)
                options.onSuccess?.(props)
            },
            onError: (error) => {
                setFailed((current) => ({ ...current, [side]: true }))
                options.onError?.(error)
            },
            onFinish: () => {
                loadingRef.current = false
                setLoadingSide(null)
                options.onFinish?.()
            },
        })
    }

    const latestFetch = useRef(fetchPage)
    latestFetch.current = fetchPage

    useLayoutEffect(() => {
        const preserved = preserveScroll.current

        if (preserved && loadingSide === null) {
            preserved.parent.scrollTop += preserved.parent.scrollHeight - preserved.height
            preserveScroll.current = null
        }
    }, [loadingSide])

    useEffect(() => {
        if (autoScroll ?? reverse) {
            const parent = scrollableParent()
            parent?.scrollTo({ top: parent.scrollHeight, behavior: 'instant' })
        }
    }, [elements.items])

    const autoLoad = !manual && !(manualAfter > 0 && requestCount >= manualAfter)
    const hasPrevious = Boolean(pages.previous)
    const hasNext = Boolean(pages.next)

    // Load the next page when a trigger comes into view, and again after a load while it still is
    useEffect(() => {
        if (!autoLoad || loadingSide) {
            return
        }

        const triggers = new Map<Element, Side>()

        if (hasPrevious && !failed.previous && !onlyNext && elements.start) {
            triggers.set(elements.start, 'previous')
        }

        if (hasNext && !failed.next && !onlyPrevious && elements.end) {
            triggers.set(elements.end, 'next')
        }

        if (triggers.size === 0) {
            return
        }

        const root = getScrollableParent(elements.items)
        const observers = [...triggers].map(([element, side]) =>
            observeVisibility(element, (visible) => visible && latestFetch.current(side), { root, rootMargin: `${buffer}px` }),
        )

        return () => observers.forEach((observer) => observer.cleanup())
    }, [autoLoad, loadingSide, failed, hasPrevious, hasNext, onlyNext, onlyPrevious, elements, buffer])

    useImperativeHandle(
        forwardedRef,
        () => ({
            fetchNext: (options?: InertiaReloadOptions) => latestFetch.current('next', options as ReloadOptions),
            fetchPrevious: (options?: InertiaReloadOptions) => latestFetch.current('previous', options as ReloadOptions),
            hasPrevious: () => hasPrevious,
            hasNext: () => hasNext,
        }),
        [hasPrevious, hasNext],
    )

    const loadingPrevious = loadingSide === 'previous'
    const loadingNext = loadingSide === 'next'
    const failedPrevious = failed.previous
    const failedNext = failed.next
    const shared = { loadingPrevious, loadingNext, failedPrevious, failedNext, hasPrevious, hasNext }
    const headerAutoMode = autoLoad && !onlyNext
    const footerAutoMode = autoLoad && !onlyPrevious

    const previousProps: InfiniteScrollActionSlotProps = {
        ...shared,
        loading: loadingPrevious,
        failed: failedPrevious,
        fetch: () => fetchPage('previous'),
        autoMode: headerAutoMode,
        manualMode: !headerAutoMode,
        hasMore: hasPrevious,
    }

    const nextProps: InfiniteScrollActionSlotProps = {
        ...shared,
        loading: loadingNext,
        failed: failedNext,
        fetch: () => fetchPage('next'),
        autoMode: footerAutoMode,
        manualMode: !footerAutoMode,
        hasMore: hasNext,
    }

    const rendered: ReactNode[] = []

    if (!startElement) {
        rendered.push(
            <div key="start" ref={startRef}>
                {renderSlot(previous, previousProps, loadingPrevious ? renderSlot(loading, previousProps) : null)}
            </div>,
        )
    }

    rendered.push(
        createElement(
            as,
            { ...attributes, key: 'items', ref: itemsRef },
            typeof children === 'function' ? children({ ...shared, loading: loadingPrevious || loadingNext, failed: failedPrevious || failedNext }) : children,
        ),
    )

    if (!endElement) {
        rendered.push(
            <div key="end" ref={endRef}>
                {renderSlot(next, nextProps, loadingNext ? renderSlot(loading, nextProps) : null)}
            </div>,
        )
    }

    return <>{reverse ? rendered.reverse() : rendered}</>
}
