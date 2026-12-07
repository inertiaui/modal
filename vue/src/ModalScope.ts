import { defineComponent, provide, type PropType } from 'vue'

import type { Modal } from '../../common'
import { contextFor, modalKey } from './context'

/**
 * Provides a modal to the components it renders, so useModal(), Modal, and
 * HeadlessModal find it.
 */
export default defineComponent({
    name: 'ModalScope',
    props: {
        modal: { type: Object as PropType<Modal>, required: true },
    },
    setup(props, { slots }) {
        provide(modalKey, contextFor(props.modal))

        return () => slots.default?.()
    },
})
