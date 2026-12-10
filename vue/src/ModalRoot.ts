import { defineComponent, h, markRaw, type App } from 'vue'

import AlertDialog from './AlertDialog'
import { renderBackdrop } from './backdrop'
import ModalLoading, { loadingWith } from './ModalLoading'
import { defineModalRoot, wrapApp } from './root'

/**
 * The default page beneath a modal opened by a direct visit, while the page
 * beneath it loads: an empty screen, which the backdrop covers.
 */
export const ModalSkeleton = /* @__PURE__ */ markRaw(
    defineComponent({
        name: 'ModalSkeleton',
        render: () => h('div', { class: 'im-skeleton min-h-screen' }),
    }),
)

/**
 * Wraps the Inertia App: connects the modal stack to the router, renders the
 * skeleton for a modal page that is the main page, and renders the modals,
 * with the styled alert dialog and loading panel. The loading slot renders
 * inside the styled modal.
 */
export const ModalRoot = /* @__PURE__ */ defineModalRoot({
    alertDialog: AlertDialog,
    loading: ModalLoading,
    loadingSlot: loadingWith,
    skeleton: ModalSkeleton,
    backdrop: renderBackdrop,
})

/**
 * Set up Inertia Modal from the withApp option of createInertiaApp(), as
 * withApp: withModal, or by calling it from your own withApp callback.
 */
export function withModal(app: App, _options?: { ssr?: boolean; page?: unknown }): void {
    wrapApp(app, ModalRoot)
}
