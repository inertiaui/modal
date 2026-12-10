import { shouldIntercept, type RequestPayload } from '@inertiajs/core'
import { defineComponent, h, mergeProps, onBeforeUnmount, onMounted, ref, type PropType } from 'vue'

import { confirm, prefetch, visitModal } from '../../common'
import type {
    BeforeCloseCallback,
    ClosePreventedEvent,
    ConfirmOptions,
    HttpMethod,
    Modal,
    ModalCloseEvent,
    ModalRole,
    PrefetchOption,
    PrefetchOptions,
    ProgressOption,
    QueryStringArrayFormat,
} from '../../common'
import { elementAttrs, modalListeners, watchModal } from './context'
import { modalOptionProps, modalOptions } from './props'

type PrefetchMode = 'hover' | 'click' | 'mount'

/**
 * Whether the role is one of a dialog. Any other role, such as menuitem, belongs to the link itself.
 */
const isDialogRole = (role: unknown): role is ModalRole => role === 'dialog' || role === 'alertdialog'

/**
 * A link that opens its URL in a modal, or a local modal when it starts with #.
 */
export default defineComponent({
    name: 'ModalLink',
    inheritAttrs: false,
    props: {
        href: { type: String, required: true },
        method: { type: String as PropType<HttpMethod>, default: 'get' },
        data: { type: Object as PropType<RequestPayload>, default: () => ({}) },
        as: { type: [String, Object, Function] as PropType<string | object>, default: 'a' },
        headers: { type: Object as PropType<Record<string, string>>, default: () => ({}) },
        queryStringArrayFormat: { type: String as PropType<QueryStringArrayFormat>, default: 'brackets' },
        /** Show the modal's URL in the address bar and give it a history entry. Defaults to the navigate config. */
        navigate: { type: Boolean, default: undefined },
        /** Replace the modal on top of the stack instead of stacking on it. */
        replace: { type: Boolean, default: undefined },
        /** Open the modal at once, with a loading panel, and show the page once the server responds. */
        instant: { type: Boolean, default: false },
        progress: { type: [Boolean, Object] as PropType<ProgressOption>, default: undefined },
        beforeClose: { type: Function as PropType<BeforeCloseCallback>, default: undefined },
        /** Ask with confirm() first, as a title or the options, and leave the modal closed when the user cancels. */
        confirm: { type: [String, Object] as PropType<string | ConfirmOptions>, default: undefined },
        prefetch: { type: [Boolean, String, Array] as PropType<PrefetchOption>, default: false },
        cacheFor: { type: [Number, String, Array] as PropType<PrefetchOptions['cacheFor']>, default: 30000 },
        cacheTags: { type: [String, Array] as PropType<string | string[]>, default: undefined },
        ...modalOptionProps,
        role: { type: String as PropType<ModalRole | (string & {})>, default: undefined },
    },
    emits: ['after-enter', 'after-leave', 'blur', 'close', 'close-prevented', 'error', 'focus', 'start', 'success', 'prefetching', 'prefetched'],
    setup(props, { slots, attrs, emit }) {
        const loading = ref(false)
        let hoverTimeout: ReturnType<typeof setTimeout> | undefined
        let unwatch: (() => void) | null = null

        const prefetchModes = (): PrefetchMode[] => {
            const option = props.prefetch

            return option === true ? ['hover'] : option === false ? [] : Array.isArray(option) ? option : [option]
        }

        const startPrefetch = () =>
            prefetch(props.href, {
                method: props.method,
                data: props.data,
                headers: props.headers,
                queryStringArrayFormat: props.queryStringArrayFormat,
                cacheFor: props.cacheFor,
                cacheTags: props.cacheTags,
                onPrefetching: () => emit('prefetching'),
                onPrefetched: () => emit('prefetched'),
            })

        async function open(): Promise<void> {
            if (loading.value || (props.confirm && !(await confirm(props.confirm)))) {
                return
            }

            const local = props.href.startsWith('#')

            if (!local) {
                loading.value = true
                emit('start')
            }

            const { role, ...options } = modalOptions(props)

            visitModal(props.href, {
                method: props.method,
                data: props.data,
                headers: props.headers,
                queryStringArrayFormat: props.queryStringArrayFormat,
                config: isDialogRole(role) ? { ...options, role } : options,
                navigate: props.navigate,
                replace: props.replace,
                instant: props.instant,
                progress: props.progress,
                beforeClose: props.beforeClose,
                listeners: modalListeners(attrs),
                // From the visit, so an instant modal closed while it loads emits them too
                onClose: (event: ModalCloseEvent) => emit('close', event),
                onAfterLeave: () => {
                    unwatch?.()
                    unwatch = null
                    emit('after-leave')
                },
                onClosePrevented: (event: ClosePreventedEvent) => emit('close-prevented', event),
            })
                .then((modal: Modal) => {
                    if (!modal.isOpen) {
                        // An instant modal the user closed before its page arrived
                        return
                    }

                    unwatch?.()
                    unwatch = watchModal(modal, {
                        focus: () => emit('focus'),
                        blur: () => emit('blur'),
                        afterEnter: () => emit('after-enter'),
                    })
                    emit('success')
                })
                .catch((error: unknown) => {
                    console.error(error)
                    emit('error', error)
                })
                .finally(() => (loading.value = false))
        }

        function onClick(event: MouseEvent): void {
            const href = props.href
            const browserHandles = event?.currentTarget instanceof Element && !href.startsWith('#') && props.method === 'get' && !shouldIntercept(event)

            if (browserHandles) {
                // Such as a Cmd, Ctrl, or Shift click, which opens the URL in a new tab or window (#209)
                return
            }

            event?.preventDefault?.()
            open()
        }

        function onMouseenter(): void {
            if (prefetchModes().includes('hover')) {
                // A short delay, so moving the pointer across the link doesn't prefetch
                hoverTimeout = setTimeout(startPrefetch, 75)
            }
        }

        function onMouseleave(): void {
            clearTimeout(hoverTimeout)
        }

        function onMousedown(event: MouseEvent): void {
            if (prefetchModes().includes('click') && event.button === 0) {
                startPrefetch()
            }
        }

        onMounted(() => {
            if (prefetchModes().includes('mount')) {
                startPrefetch()
            }
        })

        onBeforeUnmount(() => {
            clearTimeout(hoverTimeout)
            unwatch?.()
        })

        return () =>
            h(
                props.as,
                mergeProps(elementAttrs(attrs), {
                    ...(props.as === 'a' || typeof props.as !== 'string' ? { href: props.href } : {}),
                    ...(props.role && !isDialogRole(props.role) ? { role: props.role } : {}),
                    onClick,
                    onMouseenter,
                    onMouseleave,
                    onMousedown,
                }),
                // Each slot, with the slot props of the component it renders as and the loading state
                Object.fromEntries(
                    Object.entries(slots).map(([name, slot]) => [name, (slotProps?: object) => slot?.({ ...slotProps, loading: loading.value })]),
                ),
            )
    },
})
