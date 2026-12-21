// The runtime that the headless entry shares with the styled one. The styled
// components import their classes, motion, sheets, and swipes from the modules
// themselves, so the headless entry's chunks don't carry them or tailwind-merge.
export { ResponseCache, toMilliseconds } from './cache'
export { getConfig, getConfigByType, putConfig, resetConfig } from './config'
export type { ModalConfig, ModalTypeConfig } from './config'
export { dismiss, focusAfterLeave, focusTarget, trackBlockingModal } from './dialog'
export { alert, confirm, registerAlertDialog } from './dialogs'
export { flushPrefetchedModals, install, prefetch, reloadAll, trackReloadOnClose, visitModal } from './engine'
export { except, generateIdUsing, kebabCase, only, rejectNullValues } from './helpers'
export { configureInertia } from './inertia'
export { fillOnceProps, mergePage } from './merge'
export { CLOSE_FLASH, HEADER_BASE_URL, HEADER_MODAL, MODAL_PROP, isModalPage, requestPage } from './request'
export { initialComponentFor, resolveWithSkeleton } from './setup'
export { Modal, stack } from './stack'
export type { CloseOptions } from './stack'
export type * from './types'
