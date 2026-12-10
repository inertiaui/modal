import { http, progress, router } from '@inertiajs/vue3'
import { defineComponent, h, markRaw, type App } from 'vue'

import { configureInertia } from '../../common'
import { defineModalRoot, wrapApp } from './root'

// Work with the router the Vue adapter initializes, even when the app resolves another copy of @inertiajs/core
configureInertia({ router, http, progress })

/**
 * The default page beneath a modal opened by a direct visit, while the page
 * beneath it loads: an empty element, without the styles of the theme.
 */
const ModalSkeleton = /* @__PURE__ */ markRaw(
    defineComponent({
        name: 'ModalSkeleton',
        render: () => h('div', { class: 'im-skeleton' }),
    }),
)

/**
 * Wraps the Inertia App: connects the modal stack to the router, renders the
 * skeleton for a modal page that is the main page, and renders the modals.
 * Without the styled components, confirm() and alert() ask with the browser's
 * own dialog until the alertDialog config sets one, an instant modal opens
 * once its page arrives until the loading config sets a loading panel, and
 * the loading slot is the loading panel itself.
 */
export const ModalRoot = /* @__PURE__ */ defineModalRoot({
    alertDialog: null,
    loading: null,
    loadingSlot: (content) => markRaw(defineComponent({ name: 'ModalLoadingSlot', render: content })),
    skeleton: ModalSkeleton,
    backdrop: null,
})

/**
 * Set up Inertia Modal from the withApp option of createInertiaApp(), as
 * withApp: withModal, or by calling it from your own withApp callback.
 */
export function withModal(app: App, _options?: { ssr?: boolean; page?: unknown }): void {
    wrapApp(app, ModalRoot)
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
export type { HeadlessModalSlotProps, ModalContext, ModalRef, ModalStack, ResolvedModalConfig } from './context'
