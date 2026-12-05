import { defineComponent, h, shallowRef, type Component, type SlotsType, type VNodeChild } from 'vue'

import { exposeFor, type HeadlessModalSlotProps, type InternalModalContext } from './context'
import HeadlessModal from './HeadlessModal'
import ModalDialog from './ModalDialog.vue'
import { modalOptionProps, modalOptions } from './props'

type ModalSlot = (props: HeadlessModalSlotProps) => VNodeChild

/**
 * The styled modal: a dialog in the look of the shadcn/ui Dialog, or of the
 * Sheet when it's a slideover. Its slots receive the props of HeadlessModal.
 */
export default defineComponent({
    name: 'Modal',
    inheritAttrs: false,
    props: {
        /** Declares a local modal, opened with visitModal('#name') or a ModalLink to #name. */
        name: String,
        /** The title in the header, which names the dialog. */
        title: String,
        /** The description beneath the title, which describes the dialog. */
        description: String,
        /** Keeps the content of a local modal mounted, and hidden, while it's closed. */
        keepMounted: { type: Boolean, default: false },
        ...modalOptionProps,
    },
    slots: Object as SlotsType<{ default?: ModalSlot; header?: ModalSlot; footer?: ModalSlot }>,
    setup(props, { slots, attrs, expose }) {
        const headless = shallowRef<{ modalContext: InternalModalContext | null } | null>(null)

        expose(exposeFor(() => headless.value?.modalContext ?? null))

        return () =>
            h(
                HeadlessModal as Component,
                { ...attrs, ...modalOptions(props), name: props.name, keepMounted: props.keepMounted, ref: headless },
                {
                    default: (slotProps: HeadlessModalSlotProps) =>
                        h(
                            ModalDialog,
                            { key: slotProps.id, context: slotProps.modalContext as InternalModalContext, title: props.title, description: props.description },
                            {
                                ...(slots.default && { default: () => slots.default!(slotProps) }),
                                ...(slots.header && { header: () => slots.header!(slotProps) }),
                                ...(slots.footer && { footer: () => slots.footer!(slotProps) }),
                            },
                        ),
                },
            )
    },
})
