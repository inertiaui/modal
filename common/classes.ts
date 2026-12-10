import { extendTailwindMerge } from 'tailwind-merge'

import type { DialogVariant } from './types'

// The theme tokens of the modal, so a class such as p-8 replaces p-iui-modal-padding
const twMerge = /* @__PURE__ */ extendTailwindMerge({
    extend: {
        theme: {
            radius: ['iui-modal'],
            shadow: ['iui-modal'],
            spacing: ['iui-modal-padding', 'iui-modal-slideover-padding'],
        },
    },
})

/**
 * Join the classes, where a later Tailwind utility replaces an earlier one it conflicts with.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
    return twMerge(classes.filter(Boolean).join(' '))
}

/**
 * The look of the panel of a modal and a slideover.
 */
export const panelClasses = {
    modal: 'rounded-iui-modal border border-iui-modal-border bg-iui-modal-surface p-iui-modal-padding text-iui-modal-foreground shadow-iui-modal',
    slideover:
        'min-h-full border-iui-modal-border bg-iui-modal-surface p-iui-modal-slideover-padding text-iui-modal-foreground shadow-iui-modal data-[position=left]:border-r data-[position=right]:border-l data-[position=top]:border-b data-[position=bottom]:border-t',
}

const button =
    'im-alert-dialog-button inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap shadow-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-iui-modal-ring focus-visible:ring-offset-2 focus-visible:ring-offset-iui-modal-ring-offset'

/**
 * The buttons of the alert dialog, in the look of the shadcn/ui Button: the
 * outline button cancels, and the default or destructive button confirms.
 */
export const alertDialogClasses: Record<'cancel' | DialogVariant, string> = {
    cancel: `im-alert-dialog-cancel ${button} border border-iui-modal-border bg-iui-modal-surface text-iui-modal-foreground hover:bg-iui-modal-foreground/5`,
    default: `im-alert-dialog-action ${button} bg-iui-modal-foreground text-iui-modal-surface hover:bg-iui-modal-foreground/90`,
    destructive: `im-alert-dialog-action ${button} bg-iui-modal-destructive text-white hover:bg-iui-modal-destructive/90`,
}
