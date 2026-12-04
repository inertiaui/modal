export type CacheForOption = number | string;
/**
 * Convert a duration such as 500, '30s', or '1m' to milliseconds, as Inertia's prefetching does.
 */
export declare function toMilliseconds(time: CacheForOption): number;
/**
 * Cached responses by key. A response is fresh until its stale time and may
 * still be used, while it revalidates, until it expires.
 */
export declare class ResponseCache<T> {
    private cache;
    private inFlight;
    static key(method: string, url: string, data: unknown): string;
    get(key: string): {
        response: T;
        stale: boolean;
    } | null;
    /**
     * Cache a response for the given duration, or for a [stale, expire] pair.
     */
    set(key: string, response: T, cacheFor: CacheForOption | [CacheForOption, CacheForOption], tags?: string | string[]): void;
    delete(key: string): void;
    /**
     * Remove the responses cached with any of the given tags, or all of them without tags.
     */
    flush(tags?: string | string[]): void;
    getInFlight(key: string): Promise<T> | undefined;
    setInFlight(key: string, promise: Promise<T>): void;
    deleteInFlight(key: string): void;
}
