import Modal from './Modal'

/**
 * The default content of the loading panel: a few lines that pulse while the page loads.
 */
export function LoadingSkeleton() {
    return (
        <div className="im-loading animate-pulse space-y-3" role="status" aria-live="polite">
            <div className="bg-iui-modal-foreground/10 h-5 w-1/3 rounded-sm" />
            <div className="bg-iui-modal-foreground/10 h-4 w-full rounded-sm" />
            <div className="bg-iui-modal-foreground/10 h-4 w-5/6 rounded-sm" />
            <div className="bg-iui-modal-foreground/10 h-4 w-2/3 rounded-sm" />
            <span className="sr-only">Loading</span>
        </div>
    )
}

/**
 * What an instant modal renders while it waits for its page: the styled
 * modal, with the config of the link or visit, around the skeleton.
 */
export default function ModalLoading() {
    return (
        <Modal>
            <LoadingSkeleton />
        </Modal>
    )
}
