import { http, progress, router } from '@inertiajs/core'

/**
 * The router, HTTP client, and progress bar the modal stack works with:
 * those of @inertiajs/core, which the Vue and React packages re-export.
 */
export const inertia = { router, http, progress }

/**
 * Point the modal stack to another router, HTTP client, or progress bar, such as fakes in tests.
 */
export function configureInertia(implementation: Partial<typeof inertia>): void {
    Object.assign(inertia, implementation)
}
