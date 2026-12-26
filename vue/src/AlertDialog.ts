import { defineComponent, h, markRaw, type Component, type PropType } from 'vue'

import type { DialogVariant } from '../../common'
import { alertDialogClasses } from '../../common/classes'
import type { HeadlessModalSlotProps } from './context'
import Modal from './Modal'

/**
 * The dialog of confirm() and alert(), in the look of the shadcn/ui
 * AlertDialog: a title, a description, and a cancel and an action button.
 * The action resolves the modal with true. Cancel, Escape, and a click
 * outside close it without a result.
 */
export default /* @__PURE__ */ markRaw(
    defineComponent({
        name: 'AlertDialog',
        props: {
            title: { type: String, required: true },
            description: { type: String, default: undefined },
            actionText: { type: String, required: true },
            /** Without it, the dialog is an alert, with the action button alone. */
            cancelText: { type: String, default: undefined },
            variant: { type: String as PropType<DialogVariant>, default: 'default' },
        },
        setup(props) {
            return () =>
                h(
                    Modal as Component,
                    {
                        role: 'alertdialog',
                        slideover: false,
                        maxWidth: 'lg',
                        fullscreen: false,
                        fullscreenBelow: false,
                        sheetBelow: false,
                        closeButton: false,
                        closeExplicitly: false,
                        closeOnEscape: true,
                        closeOnClickOutside: true,
                        reloadOnClose: false,
                        // Cancel is the safe choice of a confirm, and an alert has its action button alone
                        initialFocus: props.cancelText === undefined ? '.im-alert-dialog-action' : '.im-alert-dialog-cancel',
                        title: props.title,
                        description: props.description,
                    },
                    {
                        footer: ({ close, resolve }: HeadlessModalSlotProps) => [
                            props.cancelText !== undefined &&
                                h('button', { type: 'button', class: alertDialogClasses.cancel, onClick: () => close() }, props.cancelText),
                            h(
                                'button',
                                { type: 'button', class: alertDialogClasses[props.variant] ?? alertDialogClasses.default, onClick: () => resolve(true) },
                                props.actionText,
                            ),
                        ],
                    },
                )
        },
    }),
)
