import { Modal } from './stack';
import { ModalProps, PageResponse, PrefetchOptions, ReloadAllOptions, VisitOptions } from './types';
type ReloadOnCloseOption = ModalProps['reloadOnClose'];
export interface InstallOptions {
    initialPage: PageResponse;
    /** Whether an instant modal has a loading panel to show while its page loads. Without one, it opens once its page arrives. */
    hasLoadingPanel?: () => boolean;
}
/**
 * Connect the modal stack to the router: follow the main page, keep history
 * in step with navigate modals, open modals from modal pages, and close them
 * when the user leaves the page beneath them. Runs once, in the browser,
 * before the router initializes, so it sees the initial navigate event and
 * handles popstate before the router does.
 */
export declare function install({ initialPage, hasLoadingPanel }: InstallOptions): void;
/**
 * Open a modal from a URL, a local modal from #name, or a component with a
 * Modal or HeadlessModal at its root.
 */
export declare function visitModal(href: string | object, options?: VisitOptions): Promise<Modal>;
/**
 * Fetch a modal ahead of time, so opening it doesn't wait for the server.
 */
export declare function prefetch(href: string, options?: PrefetchOptions): Promise<void>;
/**
 * Remove prefetched modals cached with any of the given tags, or all of them.
 */
export declare function flushPrefetchedModals(cacheTags?: string | string[]): void;
/**
 * Reload the page beneath and every open URL-backed modal, without leaving the stack.
 */
export declare function reloadAll(options?: ReloadAllOptions): void;
/**
 * Reload what's beneath the modal once the user closes it, as its reloadOnClose option asks. The component that
 * renders the modal resolves the option from the visit, its own props, and the config, at the moment the modal
 * closes. Until a component renders it, the visit and the config decide.
 */
export declare function trackReloadOnClose(modal: Modal, resolve: () => ReloadOnCloseOption): void;
export {};
