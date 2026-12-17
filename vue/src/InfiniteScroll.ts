import { getScrollableParent, type ReloadOptions as InertiaReloadOptions, type RequestPayload } from '@inertiajs/core'
import { InfiniteScroll as InertiaInfiniteScroll } from '@inertiajs/vue3'
import { observeVisibility } from '@inertiaui/vanilla'
import { computed, defineComponent, Fragment, h, nextTick, onMounted, ref, watch, watchEffect, type Component, type PropType, type Slots } from 'vue'

import type { ReloadOptions } from '../../common'
import { useModal, type ModalContext } from './context'

type Side = 'previous' | 'next'
type ElementOption = string | (() => HTMLElement | null) | HTMLElement | null

const MERGE_INTENT_HEADER = 'X-Inertia-Infinite-Scroll-Merge-Intent'

function resolveElement(value: ElementOption | undefined, fallback: HTMLElement | null): HTMLElement | null {
    if (!value) {
        return fallback
    }

    if (typeof value === 'string') {
        return document.querySelector<HTMLElement>(value)
    }

    return typeof value === 'function' ? value() : value
}

const props = {
    /** The name of the scroll prop, such as one from Inertia::scroll(). */
    data: { type: String, required: true },
    /** How many pixels before the start or end of the list the next page loads. */
    buffer: { type: Number, default: 0 },
    as: { type: String, default: 'div' },
    /** Load pages with a button only. */
    manual: { type: Boolean, default: false },
    /** Switch to loading with a button after this many pages. */
    manualAfter: { type: Number, default: 0 },
    /** Keep the URL as it is. Inside a modal, the URL never changes. */
    preserveUrl: { type: Boolean, default: false },
    /** The list grows upward, such as a chat. */
    reverse: { type: Boolean, default: false },
    /** Scroll to the bottom when the list mounts. Defaults to reverse. */
    autoScroll: { type: Boolean, default: undefined },
    onlyNext: { type: Boolean, default: false },
    onlyPrevious: { type: Boolean, default: false },
    params: { type: Object as PropType<ReloadOptions>, default: () => ({}) },
    itemsElement: { type: [String, Function, Object] as PropType<ElementOption>, default: null },
    startElement: { type: [String, Function, Object] as PropType<ElementOption>, default: null },
    endElement: { type: [String, Function, Object] as PropType<ElementOption>, default: null },
} as const

/**
 * Inertia's InfiniteScroll, loading the pages of a scroll prop of the modal it
 * renders in. Outside a modal, it is Inertia's own.
 */
export default defineComponent({
    name: 'InfiniteScroll',
    inheritAttrs: false,
    props,
    setup(componentProps, { slots, attrs, expose }) {
        const modal = useModal()

        if (!modal) {
            const inertia = ref<Record<string, unknown> | null>(null)

            expose({
                fetchNext: (options?: InertiaReloadOptions) => (inertia.value?.fetchNext as (options?: InertiaReloadOptions) => void)?.(options),
                fetchPrevious: (options?: InertiaReloadOptions) => (inertia.value?.fetchPrevious as (options?: InertiaReloadOptions) => void)?.(options),
                hasPrevious: () => (inertia.value?.hasPrevious as () => boolean)?.() ?? false,
                hasNext: () => (inertia.value?.hasNext as () => boolean)?.() ?? false,
            })

            return () => h(InertiaInfiniteScroll as Component, { ...attrs, ...componentProps, ref: inertia }, slots)
        }

        return useModalInfiniteScroll(modal, componentProps, { slots, attrs, expose })
    },
})

function useModalInfiniteScroll(
    modal: ModalContext,
    props: {
        data: string
        buffer: number
        as: string
        manual: boolean
        manualAfter: number
        reverse: boolean
        autoScroll: boolean | undefined
        onlyNext: boolean
        onlyPrevious: boolean
        params: ReloadOptions
        itemsElement: ElementOption
        startElement: ElementOption
        endElement: ElementOption
    },
    { slots, attrs, expose }: { slots: Slots; attrs: Record<string, unknown>; expose: (exposed: Record<string, unknown>) => void },
) {
    // The props change with every update of the modal's page
    const scrollProp = computed(() => (modal.props.value, modal.instance.page?.scrollProps?.[props.data]))

    if (!scrollProp.value) {
        throw new Error(`The modal's page does not contain a scroll prop named "${props.data}".`)
    }

    const pages = ref({ previous: scrollProp.value.previousPage, next: scrollProp.value.nextPage })
    const loadingSide = ref<Side | null>(null)
    const failed = ref({ previous: false, next: false })
    const requestCount = ref(0)
    const startRef = ref<HTMLElement | null>(null)
    const endRef = ref<HTMLElement | null>(null)
    const itemsRef = ref<HTMLElement | null>(null)

    const startElement = computed(() => resolveElement(props.startElement, startRef.value))
    const endElement = computed(() => resolveElement(props.endElement, endRef.value))
    const itemsElement = computed(() => resolveElement(props.itemsElement, itemsRef.value))
    const scrollableParent = () => getScrollableParent(itemsElement.value) ?? (document.scrollingElement as HTMLElement | null)

    const hasPrevious = computed(() => Boolean(pages.value.previous))
    const hasNext = computed(() => Boolean(pages.value.next))
    const autoLoad = computed(() => !props.manual && !(props.manualAfter > 0 && requestCount.value >= props.manualAfter))

    // A reload of the list from page one, such as after changing a filter, starts over
    watch(scrollProp, (loaded) => {
        if (loaded?.reset) {
            pages.value = { previous: loaded.previousPage, next: loaded.nextPage }
            failed.value = { previous: false, next: false }
            requestCount.value = 0
        }
    })

    function fetchPage(side: Side, reloadOptions: ReloadOptions = {}): void {
        const page = pages.value[side]

        if (loadingSide.value || page === null || page === undefined) {
            return
        }

        const options = { ...props.params, ...reloadOptions }
        const parent = scrollableParent()
        // Content added above the visible items keeps them in place
        const preserved = parent && (side === 'previous') !== props.reverse ? { parent, height: parent.scrollHeight } : null

        loadingSide.value = side
        failed.value[side] = false

        modal.reload({
            preserveErrors: true,
            ...options,
            data: { ...(options.data as Record<string, unknown>), [scrollProp.value!.pageName]: page } as RequestPayload,
            only: [...(options.only ?? []), props.data],
            preserveUrl: true,
            headers: { [MERGE_INTENT_HEADER]: side === 'previous' ? 'prepend' : 'append', ...options.headers },
            onSuccess: (loadedProps) => {
                const loaded = modal.instance.page?.scrollProps?.[props.data]

                if (loaded) {
                    pages.value = { ...pages.value, [side]: side === 'next' ? loaded.nextPage : loaded.previousPage }
                }

                requestCount.value++
                options.onSuccess?.(loadedProps)
            },
            onError: (error) => {
                failed.value[side] = true
                options.onError?.(error)
            },
            onFinish: () => {
                loadingSide.value = null
                options.onFinish?.()

                if (preserved) {
                    nextTick(() => (preserved.parent.scrollTop += preserved.parent.scrollHeight - preserved.height))
                }
            },
        })
    }

    onMounted(() => {
        if (props.autoScroll ?? props.reverse) {
            const parent = scrollableParent()
            parent?.scrollTo({ top: parent.scrollHeight, behavior: 'instant' })
        }
    })

    // Load the next page when a trigger comes into view, and again after a load while it still is
    watchEffect((onCleanup) => {
        if (!autoLoad.value || loadingSide.value) {
            return
        }

        const triggers = new Map<Element, Side>()

        if (hasPrevious.value && !failed.value.previous && !props.onlyNext && startElement.value) {
            triggers.set(startElement.value, 'previous')
        }

        if (hasNext.value && !failed.value.next && !props.onlyPrevious && endElement.value) {
            triggers.set(endElement.value, 'next')
        }

        if (triggers.size === 0) {
            return
        }

        const root = getScrollableParent(itemsElement.value)
        const observers = [...triggers].map(([element, side]) =>
            observeVisibility(element, (visible) => visible && fetchPage(side), { root, rootMargin: `${props.buffer}px` }),
        )

        onCleanup(() => observers.forEach((observer) => observer.cleanup()))
    })

    expose({
        fetchNext: (options?: InertiaReloadOptions) => fetchPage('next', options as ReloadOptions),
        fetchPrevious: (options?: InertiaReloadOptions) => fetchPage('previous', options as ReloadOptions),
        hasPrevious: () => hasPrevious.value,
        hasNext: () => hasNext.value,
    })

    return () => {
        const loadingPrevious = loadingSide.value === 'previous'
        const loadingNext = loadingSide.value === 'next'
        const failedPrevious = failed.value.previous
        const failedNext = failed.value.next
        const shared = { loadingPrevious, loadingNext, failedPrevious, failedNext, hasPrevious: hasPrevious.value, hasNext: hasNext.value }
        const headerAutoMode = autoLoad.value && !props.onlyNext
        const footerAutoMode = autoLoad.value && !props.onlyPrevious
        const rendered = []

        if (!props.startElement) {
            const previous = {
                ...shared,
                loading: loadingPrevious,
                failed: failedPrevious,
                fetch: () => fetchPage('previous'),
                autoMode: headerAutoMode,
                manualMode: !headerAutoMode,
                hasMore: hasPrevious.value,
            }

            rendered.push(h('div', { ref: startRef }, slots.previous ? slots.previous(previous) : loadingPrevious ? slots.loading?.(previous) : undefined))
        }

        rendered.push(
            h(
                props.as,
                { ...attrs, ref: itemsRef },
                slots.default?.({ ...shared, loading: loadingPrevious || loadingNext, failed: failedPrevious || failedNext }),
            ),
        )

        if (!props.endElement) {
            const next = {
                ...shared,
                loading: loadingNext,
                failed: failedNext,
                fetch: () => fetchPage('next'),
                autoMode: footerAutoMode,
                manualMode: !footerAutoMode,
                hasMore: hasNext.value,
            }

            rendered.push(h('div', { ref: endRef }, slots.next ? slots.next(next) : loadingNext ? slots.loading?.(next) : undefined))
        }

        return h(Fragment, props.reverse ? rendered.reverse() : rendered)
    }
}
