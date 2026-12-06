import { PageResponse } from './types';
type Resolver<T> = (name: string, page?: PageResponse) => T | Promise<T>;
/**
 * Whether the router renders a modal page as the main page, with the skeleton.
 * The modal on top loads the deferred props of that page itself.
 */
export declare const mainPage: {
    isModal: boolean;
};
/**
 * Wrap the app's page resolver so a modal page rendered as the main page,
 * on a direct visit to a modal URL, renders the skeleton while the modal
 * opens on top and the page beneath it loads. Resolving a modal component
 * without a page, as the modal stack does, still returns the component.
 */
export declare function resolveWithSkeleton<T>(resolve: Resolver<T>, skeleton: () => T): Resolver<T>;
/**
 * The component to render first: the skeleton when the initial page is a modal page.
 */
export declare function initialComponentFor<T>(page: PageResponse, initialComponent: T | undefined, skeleton: () => T): T | undefined;
export {};
