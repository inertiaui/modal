import { useContext, useLayoutEffect, type ComponentProps } from 'react'

import { stack, type Modal } from '../../common'
import { cn } from '../../common/classes'
import { ModalConfigContext, ModalContext } from './context'

/**
 * Point the aria-labelledby or aria-describedby of the dialog to the element while it's mounted.
 */
function useReference(modal: Modal | null, key: 'labelledBy' | 'describedBy', id: string | undefined): void {
    useLayoutEffect(() => {
        if (!modal || !id) {
            return
        }

        modal[key] = id
        stack.notify()

        return () => {
            if (modal[key] === id) {
                modal[key] = null
                stack.notify()
            }
        }
    }, [modal, id])
}

/**
 * The title of the modal, in the look of the DialogTitle, AlertDialogTitle, or SheetTitle, which names the dialog.
 */
export function ModalTitle({ className, ...props }: ComponentProps<'h2'>) {
    const modal = useContext(ModalContext)
    const config = useContext(ModalConfigContext)
    const id = modal?.titleId

    useReference(modal, 'labelledBy', id)

    return (
        <h2
            {...props}
            id={id ?? props.id}
            className={cn(
                config?.slideover
                    ? 'im-slideover-title font-semibold'
                    : config?.role === 'alertdialog'
                      ? 'im-modal-title text-lg font-semibold'
                      : 'im-modal-title text-lg leading-none font-semibold',
                config?.partClasses.title,
                className,
            )}
        />
    )
}

/**
 * The description of the modal, in the look of the DialogDescription or SheetDescription, which describes the dialog.
 */
export function ModalDescription({ className, ...props }: ComponentProps<'p'>) {
    const modal = useContext(ModalContext)
    const config = useContext(ModalConfigContext)
    const id = modal?.descriptionId

    useReference(modal, 'describedBy', id)

    return (
        <p
            {...props}
            id={id ?? props.id}
            className={cn(
                config?.slideover
                    ? 'im-slideover-description text-iui-modal-muted-foreground text-sm'
                    : 'im-modal-description text-iui-modal-muted-foreground text-sm',
                config?.partClasses.description,
                className,
            )}
        />
    )
}

/**
 * The header of the modal, in the look of the DialogHeader or SheetHeader.
 */
export function ModalHeader({ className, ...props }: ComponentProps<'div'>) {
    const config = useContext(ModalConfigContext)

    return (
        <div
            {...props}
            className={cn(
                config?.slideover ? 'im-slideover-header flex flex-col gap-1.5' : 'im-modal-header flex flex-col gap-2 text-center sm:text-left',
                config?.partClasses.header,
                className,
            )}
        />
    )
}

/**
 * The footer of the modal, in the look of the DialogFooter or SheetFooter.
 */
export function ModalFooter({ className, ...props }: ComponentProps<'div'>) {
    const config = useContext(ModalConfigContext)

    return (
        <div
            {...props}
            className={cn(
                config?.slideover
                    ? 'im-slideover-footer mt-auto flex flex-col gap-2'
                    : 'im-modal-footer flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
                config?.partClasses.footer,
                className,
            )}
        />
    )
}
