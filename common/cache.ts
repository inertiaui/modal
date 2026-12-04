export type CacheForOption = number | string

interface CacheEntry<T> {
    response: T
    staleAt: number
    expiresAt: number
    tags: string[]
}

const units: Record<string, number> = { ms: 1, s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }

/**
 * Convert a duration such as 500, '30s', or '1m' to milliseconds, as Inertia's prefetching does.
 */
export function toMilliseconds(time: CacheForOption): number {
    if (typeof time === 'number') {
        return time
    }

    const unit = Object.keys(units).find((suffix) => time.endsWith(suffix))

    return unit ? parseFloat(time) * units[unit] : parseInt(time, 10)
}

/**
 * Cached responses by key. A response is fresh until its stale time and may
 * still be used, while it revalidates, until it expires.
 */
export class ResponseCache<T> {
    private cache = new Map<string, CacheEntry<T>>()
    private inFlight = new Map<string, Promise<T>>()

    static key(method: string, url: string, data: unknown): string {
        return `${method}:${url}:${JSON.stringify(data)}`
    }

    get(key: string): { response: T; stale: boolean } | null {
        const cached = this.cache.get(key)

        if (!cached) {
            return null
        }

        if (Date.now() > cached.expiresAt) {
            this.delete(key)

            return null
        }

        return { response: cached.response, stale: Date.now() > cached.staleAt }
    }

    /**
     * Cache a response for the given duration, or for a [stale, expire] pair.
     */
    set(key: string, response: T, cacheFor: CacheForOption | [CacheForOption, CacheForOption], tags: string | string[] = []): void {
        const [stale, expire] = Array.isArray(cacheFor) ? cacheFor.map(toMilliseconds) : [toMilliseconds(cacheFor), toMilliseconds(cacheFor)]

        this.cache.set(key, {
            response,
            staleAt: Date.now() + stale,
            expiresAt: Date.now() + expire,
            tags: Array.isArray(tags) ? tags : [tags],
        })
    }

    delete(key: string): void {
        this.cache.delete(key)
    }

    /**
     * Remove the responses cached with any of the given tags, or all of them without tags.
     */
    flush(tags?: string | string[]): void {
        if (tags === undefined) {
            this.cache.clear()

            return
        }

        const flushed = Array.isArray(tags) ? tags : [tags]

        this.cache.forEach((entry, key) => {
            if (entry.tags.some((tag) => flushed.includes(tag))) {
                this.cache.delete(key)
            }
        })
    }

    getInFlight(key: string): Promise<T> | undefined {
        return this.inFlight.get(key)
    }

    setInFlight(key: string, promise: Promise<T>): void {
        this.inFlight.set(key, promise)
    }

    deleteInFlight(key: string): void {
        this.inFlight.delete(key)
    }
}
