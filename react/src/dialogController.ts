import {
    createDialogController as createVanillaDialogController,
    createFocusTrap,
    lockScroll,
    markInert,
    onEscapeKey,
    type CleanupFunction,
    type DialogController,
    type DialogControllerOptions as VanillaDialogControllerOptions,
} from '@inertiaui/vanilla'

export interface DialogControllerOptions extends Omit<VanillaDialogControllerOptions, 'onMount'> {
    /** False renders the div fallback even where <dialog> is supported. */
    native?: boolean
    /** False leaves the page interactive: no scroll lock, inert, or focus trap, and a native dialog opens with show(). */
    modal?: boolean
}

const supportsDialog = typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function'

/**
 * createDialogController() of @inertiaui/vanilla, with the native and modal
 * options of its next release. The default, a native modal dialog, already
 * uses vanilla's controller. Until the release, the div fallback and
 * non-modal dialogs use the copy below, which leaves initial focus to the
 * component. Delete this file and import vanilla's controller once it ships.
 */
export function createDialogController(options: DialogControllerOptions): DialogController {
    if (options.native !== false && options.modal !== false && supportsDialog) {
        return createVanillaDialogController(options)
    }

    return createFallbackDialogController(options)
}

const dialogs: object[] = []

function createFallbackDialogController(options: DialogControllerOptions): DialogController {
    const native = options.native !== false && supportsDialog
    const modal = options.modal !== false
    const entry = {}
    let open = false
    let closing = false
    let revision = 0
    let mounted: HTMLElement | null = null
    let previousFocus: HTMLElement | null = null
    let cleanups: CleanupFunction[] = []

    function cleanup() {
        revision++
        closing = false
        const top = dialogs[dialogs.length - 1] === entry
        const index = dialogs.indexOf(entry)

        if (index !== -1) {
            dialogs.splice(index, 1)
        }

        cleanups.forEach((callback) => callback())
        cleanups = []

        if (native && (mounted as HTMLDialogElement | null)?.open) {
            ;(mounted as HTMLDialogElement).close()
        }

        if (!native && modal && top && previousFocus?.isConnected) {
            previousFocus.focus({ preventScroll: true })
        }

        previousFocus = null
        mounted = null
    }

    function show() {
        revision++

        if (closing) {
            closing = false
            void options.transition?.(true)
        }

        if (open) {
            return
        }

        open = true
        options.onOpenChange?.(true)
    }

    async function close() {
        if (!open || closing) {
            return
        }

        closing = true
        const current = ++revision
        await options.transition?.(false)

        if (current !== revision) {
            return
        }

        open = false
        cleanup()
        options.onOpenChange?.(false)
    }

    function mount() {
        const dialog = options.dialog()
        const panel = options.panel()

        if (!open || !dialog || !panel) {
            return
        }

        cleanup()
        mounted = dialog
        previousFocus = dialog.ownerDocument.activeElement as HTMLElement | null

        if (modal) {
            dialogs.push(entry)
            cleanups.push(lockScroll())
        }

        if (native) {
            if (modal) {
                const cancel = (event: Event) => {
                    event.preventDefault()
                    options.onCancel?.()
                }

                dialog.addEventListener('cancel', cancel)
                cleanups.push(() => dialog.removeEventListener('cancel', cancel))
                ;(dialog as HTMLDialogElement).showModal()
            } else {
                ;(dialog as HTMLDialogElement).show()
            }
        } else if (modal) {
            // Inert only siblings along the ancestry, never an ancestor containing the dialog.
            for (let current: HTMLElement | null = dialog; current?.parentElement; current = current.parentElement) {
                for (const sibling of Array.from(current.parentElement.children)) {
                    if (sibling !== current && sibling instanceof HTMLElement) {
                        cleanups.push(markInert(sibling))
                    }
                }

                if (current.parentElement === dialog.ownerDocument.body) {
                    break
                }
            }

            cleanups.push(createFocusTrap(panel, { initialFocus: false, returnFocus: false }))
        }

        if (!native || !modal) {
            cleanups.push(
                onEscapeKey((event) => {
                    if (event.defaultPrevented) {
                        return
                    }

                    // A non-modal dialog closes only while it has focus, and never blocks the dialogs beneath
                    if (modal ? dialogs[dialogs.length - 1] !== entry : !dialog.contains(dialog.ownerDocument.activeElement)) {
                        return
                    }

                    event.preventDefault()
                    event.stopPropagation()
                    options.onCancel?.()
                }),
            )
        }

        void options.transition?.(true)
    }

    return {
        native,
        get isOpen() {
            return open
        },
        open: show,
        close,
        mount,
        cleanup,
    }
}
