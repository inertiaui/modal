import { RequestPayload } from '@inertiajs/core';
import { ResponseCache } from './cache';
import { HttpMethod, PageResponse, ProgressOption, QueryStringArrayFormat } from './types';
/**
 * The header with the ID of the modal a request is for.
 */
export declare const HEADER_MODAL = "X-InertiaUI-Modal";
/**
 * The header with the URL of the page beneath the open modals.
 */
export declare const HEADER_BASE_URL = "X-InertiaUI-Modal-Base-Url";
/**
 * The prop that marks a page as a modal.
 */
export declare const MODAL_PROP = "_inertiaui_modal";
/**
 * The flash key that tells the frontend to close the top modal, or all of them.
 */
export declare const CLOSE_FLASH = "_inertiaui_modal_close";
export interface PageRequest {
    url: string;
    method?: HttpMethod;
    data?: RequestPayload;
    headers?: Record<string, string>;
    queryStringArrayFormat?: QueryStringArrayFormat;
    /** The page whose asset version and once props the request carries. */
    page?: Pick<PageResponse, 'version' | 'props' | 'onceProps'> | null;
    /** Reload some props of this component instead of rendering the whole page. */
    partial?: {
        component: string;
        only?: string[];
        except?: string[];
        reset?: string[];
    };
    progress?: ProgressOption;
    /** Leave error pages, redirects, and asset version changes alone, as a prefetch does. */
    silent?: boolean;
    /** Tells that the response is no longer wanted, such as for a modal that closed meanwhile, which makes it silent. */
    cancelled?: () => boolean;
    /** Return true to handle an HTTP error before Inertia's error event or error page. */
    onHttpException?: (status: number) => boolean | Promise<boolean>;
}
export type PageResult = 
/**
 * The server answered with an Inertia page. It is a modal when Inertia::modal()
 * marked it, or when it was rendered for the URL it was requested at, such as
 * Inertia::render() from a modal route. An error page, or the page a redirect
 * led to, such as the login page after the session expired, isn't one.
 */
{
    type: 'page';
    page: PageResponse;
    modal: boolean;
}
/**
 * The server answered with an error page, a redirect, or something else the router took over.
 * Without an error, the browser leaves the page for a full page visit, such as after the asset version changed,
 * unless a listener of Inertia's location event canceled it.
 */
 | {
    type: 'handled';
    error?: unknown;
};
/**
 * Prepare a request: merge GET data into the query string, the way the router does.
 */
export declare function prepareRequest(url: string, method?: HttpMethod, data?: RequestPayload, queryStringArrayFormat?: QueryStringArrayFormat): [string, RequestPayload];
/**
 * The headers the Inertia router sends with a visit, for the given page.
 */
export declare function inertiaHeaders(page: PageRequest['page'], partial?: PageRequest['partial']): Record<string, string>;
/**
 * Show the progress bar once a request takes longer than the delay.
 */
export declare function startProgress(option: ProgressOption | undefined): () => void;
/**
 * Request a page outside the router, so the main page stays as it is. Responses
 * the router knows how to handle, such as an asset version change or an error
 * page, are handled the way the router handles them.
 */
export declare function requestPage(request: PageRequest): Promise<PageResult>;
/**
 * The URL of the page that was beneath the modals before the full page visit to this URL. It's read once.
 */
export declare function takeLocationVisitBaseUrl(url: string): string | null;
export declare function isPageResponse(data: unknown): data is PageResponse;
export declare function isModalPage(page: unknown): boolean;
/**
 * Pages fetched ahead of time by prefetch(), by method, URL, and data.
 */
export declare const prefetchCache: ResponseCache<PageResponse>;
