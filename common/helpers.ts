import { generateId as vanillaGenerateId } from '@inertiaui/vanilla'

export { except, kebabCase, only, rejectNullValues } from '@inertiaui/vanilla'

let generateIdUsingCallback: (() => string) | null = null

/**
 * Generate modal IDs with the given callback, or with the default generator when null.
 */
export function generateIdUsing(callback: (() => string) | null): void {
    generateIdUsingCallback = callback
}

export function generateId(): string {
    return generateIdUsingCallback ? generateIdUsingCallback() : vanillaGenerateId('inertiaui_modal_')
}

export const isBrowser = typeof window !== 'undefined'

/**
 * Resolve a URL against the current location.
 */
export function toUrl(url: string | URL): URL {
    return new URL(url.toString(), isBrowser ? window.location.href : 'http://localhost')
}

/**
 * The path, query string, and hash of a URL, as Inertia stores it in page.url.
 */
export function toPath(url: string | URL, { hash = true }: { hash?: boolean } = {}): string {
    const resolved = toUrl(url)

    return resolved.pathname + resolved.search + (hash ? resolved.hash : '')
}

/**
 * Determine if two URLs point to the same path and query string, ignoring the
 * hash and the order of the query parameters, which Laravel sorts in page.url.
 */
export function sameUrl(a: string | URL | null | undefined, b: string | URL | null | undefined): boolean {
    if (!a || !b) {
        return false
    }

    const [urlA, urlB] = [toUrl(a), toUrl(b)]

    urlA.searchParams.sort()
    urlB.searchParams.sort()

    return urlA.pathname + urlA.search === urlB.pathname + urlB.search
}

/**
 * Determine if two URLs point to the same path, ignoring the query string and the hash.
 */
export function samePath(a: string | URL | null | undefined, b: string | URL | null | undefined): boolean {
    if (!a || !b) {
        return false
    }

    return toUrl(a).pathname.replace(/\/+$/, '') === toUrl(b).pathname.replace(/\/+$/, '')
}

export function isSameOrigin(url: string | URL): boolean {
    return !isBrowser || toUrl(url).origin === window.location.origin
}

/**
 * Read a header from a header bag, in any casing.
 */
export function getHeader(headers: Record<string, unknown> | undefined, name: string): string | undefined {
    const lower = name.toLowerCase()
    const key = Object.keys(headers ?? {}).find((header) => header.toLowerCase() === lower)

    return key === undefined ? undefined : String(headers![key])
}

const bigIntMarker = '$bigint'

/**
 * Parse a page response the way Inertia does, reviving the BigInt markers of pages that opted in.
 */
export function parsePage<T = unknown>(data: unknown): T {
    if (typeof data !== 'string') {
        return data as T
    }

    const page = JSON.parse(data)

    if (page?.preserveBigIntegers === true && data.includes(`"${bigIntMarker}"`)) {
        reviveBigIntegers(page)
    }

    return page
}

function reviveBigIntegers(value: Record<string, unknown> | unknown[]): void {
    const revive = (item: unknown): unknown => {
        if (item === null || typeof item !== 'object') {
            return item
        }

        if (typeof (item as Record<string, unknown>)[bigIntMarker] === 'string') {
            return BigInt((item as Record<string, string>)[bigIntMarker])
        }

        reviveBigIntegers(item as Record<string, unknown>)

        return item
    }

    if (Array.isArray(value)) {
        value.forEach((item, index) => (value[index] = revive(item)))
    } else {
        Object.keys(value).forEach((key) => (value[key] = revive(value[key])))
    }
}

/**
 * Read a nested value with a dot notation path.
 */
export function getPath(target: unknown, path: string): unknown {
    return path
        .split('.')
        .reduce<unknown>((value, key) => (value === null || value === undefined ? undefined : (value as Record<string, unknown>)[key]), target)
}

/**
 * Write a nested value with a dot notation path, creating objects along the way.
 */
export function setPath(target: Record<string, unknown>, path: string, value: unknown): void {
    const keys = path.split('.')
    let current = target

    keys.slice(0, -1).forEach((key) => {
        if (current[key] === null || typeof current[key] !== 'object') {
            current[key] = {}
        }

        current = current[key] as Record<string, unknown>
    })

    current[keys[keys.length - 1]] = value
}
