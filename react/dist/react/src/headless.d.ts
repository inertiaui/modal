import { ReactElement } from 'react';
import { ModalRootProps } from './root';
/**
 * Set up modals for Inertia's App: render the modal stack inside it, and the
 * skeleton for a modal page that renders as the main page. Without the styled
 * components, confirm() and alert() ask with the browser's own dialog until
 * the alertDialog config sets one, and an instant modal opens once its page
 * arrives until the loading config sets a loading panel.
 */
export declare function ModalRoot(props: ModalRootProps): ReactElement;
/**
 * Set up modals for the App element of createInertiaApp(), as its withApp option.
 */
export declare function withModal(app: ReactElement): ReactElement;
export { alert, confirm, flushPrefetchedModals, getConfig, prefetch, putConfig, resetConfig, visitModal } from '../../common';
export { useModal, useModalStack } from './context';
export { default as Deferred } from './Deferred';
export { default as HeadlessModal } from './HeadlessModal';
export { default as InfiniteScroll } from './InfiniteScroll';
export { default as ModalLink } from './ModalLink';
export { default as WhenVisible } from './WhenVisible';
export type * from '../../common/types';
export type { CloseOptions, Modal as ModalInstance, ModalConfig, ModalTypeConfig } from '../../common';
export type { ModalStack } from './context';
export type { DeferredProps } from './Deferred';
export type { InfiniteScrollProps } from './InfiniteScroll';
export type { ModalLinkProps } from './ModalLink';
export type { ModalRootProps } from './root';
export type { HeadlessModalProps, HeadlessModalRenderProps, ModalContext, ModalRef, ResolvedModalConfig } from './types';
export type { WhenVisibleProps } from './WhenVisible';
