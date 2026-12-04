import { defineComponent, h, shallowRef, type Component, type SlotsType, type VNodeChild } from 'vue'

import { exposeFor, type HeadlessModalSlotProps, type InternalModalContext } from './context'
import HeadlessModal from './HeadlessModal'
import ModalDialog from './ModalDialog.vue'
import { modalOptionProps, modalOptions } from './props'

/**
 * The styled modal: a dialog in the look of the shadcn/ui Dialog, or of the
 * Sheet when it's a slideover. Its slot receives the props of HeadlessModal.
 */
export default defineComponent({
    name: 'Modal',
    inheritAttrs: false,
    props: {
        /** Declares a local modal, opened with visitModal('#name') or a ModalLink to #name. */
        name: String,
        ...modalOptionProps,
    },
    slots: Object as SlotsType<{ default?: (props: HeadlessModalSlotProps) => VNodeChild }>,
    setup(props, { slots, attrs, expose }) {
        const headless = shallowRef<{ modalContext: InternalModalContext | null } | null>(null)

        expose(exposeFor(() => headless.value?.modalContext ?? null))

        return () =>
            h(
                HeadlessModal as Component,
                { ...attrs, ...modalOptions(props), name: props.name, ref: headless },
                {
                    default: (slotProps: HeadlessModalSlotProps) =>
                        h(ModalDialog, { key: slotProps.id, context: slotProps.modalContext as InternalModalContext }, () => slots.default?.(slotProps)),
                },
            )
    },
})
