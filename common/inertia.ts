import type { http as coreHttp, progress as coreProgress, Router } from '@inertiajs/core'

/**
 * The router, HTTP client, and progress bar of the app's Inertia instance. The
 * adapters pass the ones their framework package exports, so the core always
 * talks to the same router as the app, even if more than one copy of
 * @inertiajs/core is installed.
 */
export const inertia = {
    router: null as unknown as Router,
    http: null as unknown as typeof coreHttp,
    progress: null as unknown as typeof coreProgress,
}

export function configureInertia(implementation: typeof inertia): void {
    Object.assign(inertia, implementation)
}
