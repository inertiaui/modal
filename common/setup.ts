import { isModalPage } from './request'
import type { PageResponse } from './types'

type Resolver<T> = (name: string, page?: PageResponse) => T | Promise<T>

/**
 * Whether the router renders a modal page as the main page, with the skeleton.
 * The modal on top loads the deferred props of that page itself.
 */
export const mainPage = { isModal: false }

/**
 * Wrap the app's page resolver so a modal page rendered as the main page,
 * on a direct visit to a modal URL, renders the skeleton while the modal
 * opens on top and the page beneath it loads. Resolving a modal component
 * without a page, as the modal stack does, still returns the component.
 */
export function resolveWithSkeleton<T>(resolve: Resolver<T>, skeleton: () => T): Resolver<T> {
    // Reject resolver errors so the router runs onFinish, including for queued client visits.
    return async (name, page) => {
        if (!page) {
            return resolve(name, page)
        }

        mainPage.isModal = isModalPage(page)

        return mainPage.isModal ? skeleton() : resolve(name, page)
    }
}

/**
 * The component to render first: the skeleton when the initial page is a modal page.
 */
export function initialComponentFor<T>(page: PageResponse, initialComponent: T | undefined, skeleton: () => T): T | undefined {
    mainPage.isModal = isModalPage(page)

    return mainPage.isModal ? skeleton() : initialComponent
}
