import { configHooks, getConfig } from './config'
import { visitModal } from './engine'
import type { AlertDialogProps, AlertOptions, ConfirmOptions, DialogVariant, ModalCloseEvent } from './types'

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

let dialog: object | null = null

/**
 * Set the component that confirm() and alert() open unless the alertDialog
 * config says otherwise, and let guards ask with confirm() unless the confirm
 * config says otherwise. The adapter's ModalRoot calls it.
 *
 * @internal
 */
export function registerAlertDialog(component: object): void {
    dialog = component
    configHooks.confirm = (message) => confirm(message)
}

/**
 * Ask the user in an alert dialog. Resolves to true once they confirm, and to
 * false once they cancel, press Escape, or click outside the dialog.
 */
export async function confirm(options: string | ConfirmOptions): Promise<boolean> {
    const { title, description, confirmText, cancelText, variant } = typeof options === 'string' ? ({ title: options } as ConfirmOptions) : options

    const { result } = await openAlertDialog({
        title,
        description,
        actionText: confirmText ?? (getConfig('confirmText') as string),
        cancelText: cancelText ?? (getConfig('cancelText') as string),
        variant: variant ?? 'default',
    })

    return result === true
}

/**
 * Tell the user something in an alert dialog. Resolves once they dismiss it.
 */
export async function alert(options: string | AlertOptions): Promise<void> {
    const { title, description, okText, variant } = typeof options === 'string' ? ({ title: options } as AlertOptions) : options

    await openAlertDialog({ title, description, actionText: okText ?? (getConfig('okText') as string), variant: variant ?? 'default' })
}

/**
 * Open the alert dialog as a component modal, and wait for it to close. Its action button resolves the modal with true.
 */
async function openAlertDialog(props: AlertDialogProps): Promise<ModalCloseEvent> {
    if (!dialog) {
        throw new Error('Inertia Modal is not set up. Pass withModal to the withApp option of createInertiaApp(), or render ModalRoot in your setup.')
    }

    // Without the options that weren't passed, such as the cancel text of an alert
    const modal = await visitModal((getConfig('alertDialog') as object | null) ?? dialog, {
        props: Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined)),
    })

    return modal.closed
}
