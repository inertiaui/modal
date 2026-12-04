/**
 * The router, HTTP client, and progress bar the modal stack works with:
 * those of @inertiajs/core, which the Vue and React packages re-export.
 */
export declare const inertia: {
    router: import('@inertiajs/core').Router;
    http: {
        getClient(): import('@inertiajs/core').HttpClient;
        setClient(clientOrOptions: import('@inertiajs/core').HttpClient | import('@inertiajs/core').HttpClientOptions): void;
        onRequest: (handler: import('@inertiajs/core').HttpRequestHandler) => () => void;
        onResponse: (handler: import('@inertiajs/core').HttpResponseHandler) => () => void;
        onError: (handler: import('@inertiajs/core').HttpErrorHandler) => () => void;
        processRequest: (config: import('@inertiajs/core').HttpRequestConfig) => Promise<import('@inertiajs/core').HttpRequestConfig>;
        processResponse: (response: import('@inertiajs/core').HttpResponse) => Promise<import('@inertiajs/core').HttpResponse>;
        processError: (error: import('@inertiajs/core').HttpResponseError | import('@inertiajs/core').HttpNetworkError | import('@inertiajs/core').HttpCancelledError) => Promise<void>;
    };
    progress: {
        hideCount: number;
        start(): void;
        reveal(force?: boolean): void;
        hide(): void;
        set(status: number): void;
        finish(): void;
        reset(): void;
        remove(): void;
        isStarted(): boolean;
        getStatus(): number | null;
    };
};
/**
 * Point the modal stack to another router, HTTP client, or progress bar, such as fakes in tests.
 */
export declare function configureInertia(implementation: Partial<typeof inertia>): void;
