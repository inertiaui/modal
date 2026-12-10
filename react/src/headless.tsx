import type { ReactElement } from 'react'

import { renderModalRoot, type ModalRootDefaults, type ModalRootProps } from './root'

/**
 * The default page beneath a modal opened by a direct visit, while the page
 * beneath it loads: an empty element, without the styles of the theme.
 */
function ModalSkeleton() {
    return <div className="im-skeleton" />
}

const defaults: ModalRootDefaults = { alertDialog: null, loading: null, skeleton: ModalSkeleton, backdrop: null }

/**
 * Set up modals for Inertia's App: render the modal stack inside it, and the
 * skeleton for a modal page that renders as the main page. Without the styled
 * components, confirm() and alert() ask with the browser's own dialog until
 * the alertDialog config sets one, and an instant modal opens once its page
 * arrives until the loading config sets a loading panel.
 */
export function ModalRoot(props: ModalRootProps): ReactElement {
    return renderModalRoot(props, defaults)
}

/**
 * Set up modals for the App element of createInertiaApp(), as its withApp option.
 */
export function withModal(app: ReactElement): ReactElement {
    return <ModalRoot>{app}</ModalRoot>
}

export { alert, confirm, flushPrefetchedModals, getConfig, prefetch, putConfig, resetConfig, visitModal } from '../../common'
export { useModal, useModalStack } from './context'
export { default as Deferred } from './Deferred'
export { default as HeadlessModal } from './HeadlessModal'
export { default as InfiniteScroll } from './InfiniteScroll'
export { default as ModalLink } from './ModalLink'
export { default as WhenVisible } from './WhenVisible'

export type * from '../../common/types'
export type { CloseOptions, Modal as ModalInstance, ModalConfig, ModalTypeConfig } from '../../common'
export type { ModalStack } from './context'
export type { DeferredProps } from './Deferred'
export type { InfiniteScrollProps } from './InfiniteScroll'
export type { ModalLinkProps } from './ModalLink'
export type { ModalRootProps } from './root'
export type { HeadlessModalProps, HeadlessModalRenderProps, ModalContext, ModalRef, ResolvedModalConfig } from './types'
export type { WhenVisibleProps } from './WhenVisible'
