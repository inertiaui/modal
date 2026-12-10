import { configHooks, getConfig } from './config'
import { visitModal } from './engine'
import type { AlertDialogProps, AlertOptions, ConfirmOptions, ModalCloseEvent } from './types'

let dialog: object | null = null
let registered = false

/**
 * Set the component that confirm() and alert() open unless the alertDialog
 * config says otherwise, or null to ask with the browser's own dialog, and
 * let guards ask with confirm() unless the confirm config says otherwise.
 * The adapter's ModalRoot calls it.
 *
 * @internal
 */
export function registerAlertDialog(component: object | null): void {
    dialog = component
    registered = true
    // Without a dialog component, the browser's own dialog answers at once, so a guard on Back needs no second step
    configHooks.confirm = (message) => (alertDialog() ? confirm(message) : window.confirm(message))
}

/**
 * The component confirm() and alert() open: the alertDialog config, or the one
 * the adapter registered. Null when there's neither.
 */
function alertDialog(): object | null {
    if (!registered) {
        throw new Error('Inertia Modal is not set up. Pass withModal to the withApp option of createInertiaApp(), or render ModalRoot in your setup.')
    }

    return (getConfig('alertDialog') as object | null) ?? dialog
}

/**
 * The text of the browser's own dialog, which has no description of its own.
 */
const browserMessage = (title: string, description?: string): string => (description ? `${title}\n\n${description}` : title)

/**
 * Ask the user in an alert dialog. Resolves to true once they confirm, and to
 * false once they cancel, press Escape, or click outside the dialog.
 */
export async function confirm(options: string | ConfirmOptions): Promise<boolean> {
    const { title, description, confirmText, cancelText, variant } = typeof options === 'string' ? ({ title: options } as ConfirmOptions) : options
    const component = alertDialog()

    if (!component) {
        return window.confirm(browserMessage(title, description))
    }

    const { result } = await openAlertDialog(component, {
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
    const component = alertDialog()

    if (!component) {
        window.alert(browserMessage(title, description))

        return
    }

    await openAlertDialog(component, { title, description, actionText: okText ?? (getConfig('okText') as string), variant: variant ?? 'default' })
}

/**
 * Open the alert dialog as a component modal, and wait for it to close. Its action button resolves the modal with true.
 */
async function openAlertDialog(component: object, props: AlertDialogProps): Promise<ModalCloseEvent> {
    // Without the options that weren't passed, such as the cancel text of an alert
    const modal = await visitModal(component, { props: Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined)) })

    return modal.closed
}
