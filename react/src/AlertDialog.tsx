import type { AlertDialogProps } from '../../common'
import { alertDialogClasses } from '../../common/classes'
import Modal from './Modal'

/**
 * The dialog of confirm() and alert(), in the look of the shadcn/ui
 * AlertDialog: a title, a description, and a cancel and an action button.
 * The action resolves the modal with true. Cancel, Escape, and a click
 * outside close it without a result. Without cancelText, the dialog is an
 * alert, with the action button alone.
 */
export default function AlertDialog({ title, description, actionText, cancelText, variant = 'default' }: AlertDialogProps) {
    return (
        <Modal
            role="alertdialog"
            slideover={false}
            maxWidth="lg"
            fullscreen={false}
            fullscreenBelow={false}
            sheetBelow={false}
            closeButton={false}
            closeExplicitly={false}
            closeOnEscape
            closeOnClickOutside
            reloadOnClose={false}
            // Cancel is the safe choice of a confirm, and an alert has its action button alone
            initialFocus={cancelText === undefined ? '.im-alert-dialog-action' : '.im-alert-dialog-cancel'}
            title={title}
            description={description}
            footer={({ close, resolve }) => (
                <>
                    {cancelText !== undefined && (
                        <button type="button" className={alertDialogClasses.cancel} onClick={() => close()}>
                            {cancelText}
                        </button>
                    )}
                    <button type="button" className={alertDialogClasses[variant] ?? alertDialogClasses.default} onClick={() => resolve(true)}>
                        {actionText}
                    </button>
                </>
            )}
        />
    )
}
