import { PageResponse } from './types';
/**
 * Fill in the once props a response left out because the request said the
 * given page already has them.
 */
export declare function fillOnceProps(response: PageResponse, from: Pick<PageResponse, 'props' | 'onceProps'> | null): PageResponse;
/**
 * Merge the response of a reload into the page it reloads, the way Inertia
 * merges a reload of the main page. On a partial reload, props the server
 * marks as merge, prepend, or deep merge are combined with their current
 * values, and every prop the response leaves out keeps its current value.
 */
export declare function mergePage(current: PageResponse, response: PageResponse, { partial, only, except, preserveErrors, }?: {
    partial?: boolean;
    only?: string[];
    except?: string[];
    preserveErrors?: boolean;
}): PageResponse;
