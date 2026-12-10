import { InfiniteScrollActionSlotProps, InfiniteScrollRef, InfiniteScrollSlotProps } from '@inertiajs/core';
import { ElementType, HTMLAttributes, ReactNode, RefObject } from 'react';
import { ReloadOptions } from '../../common';
type Slot<Props> = ReactNode | ((props: Props) => ReactNode);
export interface InfiniteScrollProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
    /** The name of the scroll prop, such as one from Inertia::scroll(). */
    data: string;
    /** How many pixels before the start or end of the list the next page loads. */
    buffer?: number;
    as?: ElementType;
    /** Load pages with a button only. */
    manual?: boolean;
    /** Switch to loading with a button after this many pages. */
    manualAfter?: number;
    /** Keep the URL as it is. Inside a modal, the URL never changes. */
    preserveUrl?: boolean;
    /** The list grows upward, such as a chat. */
    reverse?: boolean;
    /** Scroll to the bottom when the list mounts. Defaults to reverse. */
    autoScroll?: boolean;
    onlyNext?: boolean;
    onlyPrevious?: boolean;
    params?: ReloadOptions;
    startElement?: string | RefObject<HTMLElement | null>;
    endElement?: string | RefObject<HTMLElement | null>;
    itemsElement?: string | RefObject<HTMLElement | null>;
    children?: Slot<InfiniteScrollSlotProps>;
    previous?: Slot<InfiniteScrollActionSlotProps>;
    next?: Slot<InfiniteScrollActionSlotProps>;
    loading?: Slot<InfiniteScrollActionSlotProps>;
}
/**
 * Inertia's InfiniteScroll, loading the pages of a scroll prop of the modal it
 * renders in. Outside a modal, it is Inertia's own.
 */
declare const InfiniteScroll: import('react').ForwardRefExoticComponent<InfiniteScrollProps & import('react').RefAttributes<InfiniteScrollRef>> & {
    displayName: string;
};
export default InfiniteScroll;
