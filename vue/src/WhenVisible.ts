import { WhenVisible as InertiaWhenVisible } from '@inertiajs/vue3'
import { observeVisibility, type VisibilityObserver } from '@inertiaui/vanilla'
import { computed, defineComponent, h, nextTick, onUnmounted, ref, watch, type Component, type PropType } from 'vue'

import type { ReloadOptions } from '../../common'
import { getPath } from '../../common/helpers'
import { useModal } from './context'

/**
 * Loads the given props once the element scrolls into view. Inside a modal
 * it reloads the modal, and outside one it renders Inertia's WhenVisible component.
 */
export default defineComponent({
    name: 'WhenVisible',
    props: {
        data: { type: [String, Array] as PropType<string | string[]>, default: undefined },
        params: { type: Object as PropType<ReloadOptions>, default: undefined },
        buffer: { type: Number, default: 0 },
        as: { type: String, default: 'div' },
        always: { type: Boolean, default: false },
    },
    setup(props, { slots, attrs }) {
        const modal = useModal()

        if (!modal) {
            return () => h(InertiaWhenVisible as Component, { ...attrs, ...props }, slots)
        }

        const loaded = ref(false)
        const fetching = ref(false)
        const element = ref<HTMLElement | null>(null)
        let visibility: VisibilityObserver | null = null

        const keys = computed(() => (props.data ? (Array.isArray(props.data) ? props.data : [props.data]) : []))

        function reloadOptions(): ReloadOptions {
            if (props.data) {
                return { ...props.params, only: keys.value }
            }

            if (!props.params) {
                throw new Error('You must provide either a `data` or `params` prop.')
            }

            return props.params
        }

        function observe(): void {
            visibility?.cleanup()

            if (!element.value) {
                return
            }

            visibility = observeVisibility(
                element.value,
                (visible) => {
                    if (!visible || fetching.value || (!props.always && loaded.value)) {
                        return
                    }

                    const options = reloadOptions()

                    fetching.value = true
                    modal!.reload({
                        preserveErrors: true,
                        ...options,
                        onStart: () => {
                            fetching.value = true
                            options.onStart?.()
                        },
                        onFinish: () => {
                            loaded.value = true
                            fetching.value = false
                            options.onFinish?.()

                            if (!props.always) {
                                visibility?.cleanup()
                            }
                        },
                    })
                },
                { rootMargin: `${props.buffer}px` },
            )
        }

        watch(
            () => keys.value.map((key) => getPath(modal.props.value, key)),
            () => {
                const exists = keys.value.length > 0 && keys.value.every((key) => getPath(modal.props.value, key) !== undefined)

                loaded.value = exists

                if (!exists || props.always) {
                    nextTick(observe)
                }
            },
            { immediate: true },
        )

        onUnmounted(() => visibility?.cleanup())

        return () => [
            props.always || !loaded.value ? h(props.as, { ref: element }) : null,
            loaded.value ? slots.default?.({ fetching: fetching.value }) : slots.fallback?.({}),
        ]
    },
})
