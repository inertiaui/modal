import { http, progress, router } from '@inertiajs/vue3'

import { configureInertia } from '../../common'

// Work with the router the Vue adapter initializes, even when the app resolves another copy of @inertiajs/core
configureInertia({ router, http, progress })

export { alert, confirm, flushPrefetchedModals, getConfig, prefetch, putConfig, resetConfig, visitModal } from '../../common'
export { useModal, useModalStack } from './context'
export { default as Deferred } from './Deferred'
export { default as HeadlessModal } from './HeadlessModal'
export { default as InfiniteScroll } from './InfiniteScroll'
export { default as Modal } from './Modal'
export { default as ModalLink } from './ModalLink'
export { ModalDescription, ModalFooter, ModalHeader, ModalTitle } from './ModalParts'
export { ModalRoot, withModal } from './ModalRoot'
export { default as WhenVisible } from './WhenVisible'

export type * from '../../common/types'
export type { CloseOptions, Modal as ModalInstance, ModalConfig, ModalTypeConfig } from '../../common'
export type { HeadlessModalSlotProps, ModalContext, ModalRef, ModalStack, ResolvedModalConfig } from './context'
