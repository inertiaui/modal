import { Deferred as InertiaDeferred } from '@inertiajs/vue3'
import { computed, defineComponent, Fragment, h, type PropType } from 'vue'

import { getPath } from '../../common/helpers'
import { useModal } from './context'

/**
 * Renders the fallback slot until the given props have loaded. Inside a modal
 * it waits for the modal's deferred props, and outside one it renders
 * Inertia's Deferred component.
 */
export default defineComponent({
    name: 'Deferred',
    props: {
        data: { type: [String, Array] as PropType<string | string[]>, required: true },
    },
    setup(props, { slots, attrs }) {
        const modal = useModal()

        if (!modal) {
            return () => h(InertiaDeferred, { ...attrs, data: props.data }, slots)
        }

        const loaded = computed(() => (Array.isArray(props.data) ? props.data : [props.data]).every((key) => getPath(modal.props.value, key) !== undefined))

        return () =>
            loaded.value
                ? h(Fragment, { key: 'default' }, slots.default?.({ reloading: false }) ?? [])
                : h(Fragment, { key: 'fallback' }, slots.fallback?.({}) ?? [])
    },
})
