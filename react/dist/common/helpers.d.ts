export { except, kebabCase, only, rejectNullValues } from '@inertiaui/vanilla';
/**
 * Generate modal IDs with the given callback, or with the default generator when null.
 */
export declare function generateIdUsing(callback: (() => string) | null): void;
export declare function generateId(): string;
export declare const isBrowser: boolean;
/**
 * Resolve a URL against the current location.
 */
export declare function toUrl(url: string | URL): URL;
/**
 * The path, query string, and hash of a URL, as Inertia stores it in page.url.
 */
export declare function toPath(url: string | URL, { hash }?: {
    hash?: boolean;
}): string;
/**
 * Determine if two URLs point to the same path and query string, ignoring the
 * hash and the order of the query parameters, which Laravel sorts in page.url.
 */
export declare function sameUrl(a: string | URL | null | undefined, b: string | URL | null | undefined): boolean;
/**
 * Determine if two URLs point to the same path, ignoring the query string and the hash.
 */
export declare function samePath(a: string | URL | null | undefined, b: string | URL | null | undefined): boolean;
export declare function isSameOrigin(url: string | URL): boolean;
/**
 * Read a header from a header bag, in any casing.
 */
export declare function getHeader(headers: Record<string, unknown> | undefined, name: string): string | undefined;
/**
 * Parse a page response the way Inertia does, reviving the BigInt markers of pages that opted in.
 */
export declare function parsePage<T = unknown>(data: unknown): T;
/**
 * Read a nested value with a dot notation path.
 */
export declare function getPath(target: unknown, path: string): unknown;
/**
 * Write a nested value with a dot notation path, creating objects along the way.
 */
export declare function setPath(target: Record<string, unknown>, path: string, value: unknown): void;
