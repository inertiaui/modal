import { isModalPage } from './request'
import type { PageResponse } from './types'

type Resolver<T> = (name: string, page?: PageResponse) => T | Promise<T>

/**
 * Wrap the app's page resolver so a modal page rendered as the main page,
 * on a direct visit to a modal URL, renders the skeleton while the modal
 * opens on top and the page beneath it loads. Resolving a modal component
 * without a page, as the modal stack does, still returns the component.
 */
export function resolveWithSkeleton<T>(resolve: Resolver<T>, skeleton: () => T): Resolver<T> {
    return (name, page) => (page && isModalPage(page) ? skeleton() : resolve(name, page))
}

/**
 * The component to render first: the skeleton when the initial page is a modal page.
 */
export function initialComponentFor<T>(page: PageResponse, initialComponent: T | undefined, skeleton: () => T): T | undefined {
    return isModalPage(page) ? skeleton() : initialComponent
}
