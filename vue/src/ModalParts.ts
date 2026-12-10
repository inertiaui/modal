import { defineComponent, h, normalizeClass, onBeforeUnmount, onMounted } from 'vue'

import { stack, type Modal } from '../../common'
import { cn } from '../../common/classes'
import { useModal } from './context'

/**
 * Point the aria-labelledby or aria-describedby of the dialog to the element while it's mounted.
 */
function useReference(modal: Modal | undefined, key: 'labelledBy' | 'describedBy', id: string | undefined): void {
    onMounted(() => {
        if (modal && id) {
            modal[key] = id
            stack.notify()
        }
    })

    onBeforeUnmount(() => {
        if (modal && modal[key] === id) {
            modal[key] = null
            stack.notify()
        }
    })
}

/**
 * The title of the modal, in the look of the DialogTitle, AlertDialogTitle, or SheetTitle, which names the dialog.
 */
export const ModalTitle = defineComponent({
    name: 'ModalTitle',
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
        const modal = useModal()
        const id = modal?.titleId

        useReference(modal?.instance, 'labelledBy', id)

        return () =>
            h(
                'h2',
                {
                    ...attrs,
                    class: cn(
                        modal?.config.value.slideover
                            ? 'im-slideover-title font-semibold'
                            : modal?.config.value.role === 'alertdialog'
                              ? 'im-modal-title text-lg font-semibold'
                              : 'im-modal-title text-lg leading-none font-semibold',
                        modal?.config.value.partClasses.title,
                        normalizeClass(attrs.class),
                    ),
                    id: id ?? attrs.id,
                },
                slots.default?.(),
            )
    },
})

/**
 * The description of the modal, in the look of the DialogDescription or SheetDescription, which describes the dialog.
 */
export const ModalDescription = defineComponent({
    name: 'ModalDescription',
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
        const modal = useModal()
        const id = modal?.descriptionId

        useReference(modal?.instance, 'describedBy', id)

        return () =>
            h(
                'p',
                {
                    ...attrs,
                    class: cn(
                        modal?.config.value.slideover
                            ? 'im-slideover-description text-iui-modal-muted-foreground text-sm'
                            : 'im-modal-description text-iui-modal-muted-foreground text-sm',
                        modal?.config.value.partClasses.description,
                        normalizeClass(attrs.class),
                    ),
                    id: id ?? attrs.id,
                },
                slots.default?.(),
            )
    },
})

/**
 * The header of the modal, in the look of the DialogHeader or SheetHeader.
 */
export const ModalHeader = defineComponent({
    name: 'ModalHeader',
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
        const modal = useModal()

        return () =>
            h(
                'div',
                {
                    ...attrs,
                    class: cn(
                        modal?.config.value.slideover
                            ? 'im-slideover-header flex flex-col gap-1.5'
                            : 'im-modal-header flex flex-col gap-2 text-center sm:text-left',
                        modal?.config.value.partClasses.header,
                        normalizeClass(attrs.class),
                    ),
                },
                slots.default?.(),
            )
    },
})

/**
 * The footer of the modal, in the look of the DialogFooter or SheetFooter.
 */
export const ModalFooter = defineComponent({
    name: 'ModalFooter',
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
        const modal = useModal()

        return () =>
            h(
                'div',
                {
                    ...attrs,
                    class: cn(
                        modal?.config.value.slideover
                            ? 'im-slideover-footer mt-auto flex flex-col gap-2'
                            : 'im-modal-footer flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
                        modal?.config.value.partClasses.footer,
                        normalizeClass(attrs.class),
                    ),
                },
                slots.default?.(),
            )
    },
})
