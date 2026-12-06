import { ElementType, ReactNode } from 'react';
import { BeforeCloseCallback, ClosePreventedEvent, ConfirmOptions, HttpMethod, ModalCloseEvent, ModalProps, ModalRole, PrefetchOption, PrefetchOptions, ProgressOption, QueryStringArrayFormat } from '../../common';
export interface ModalLinkProps<T = unknown> extends Omit<ModalProps, 'role'> {
    /** The role of the modal's dialog, or any other role for the link itself. */
    role?: ModalRole | (string & {}) | null;
    href: string;
    method?: HttpMethod;
    data?: PrefetchOptions['data'];
    headers?: Record<string, string>;
    queryStringArrayFormat?: QueryStringArrayFormat;
    /** The element or component to render, an anchor by default. */
    as?: ElementType;
    /** Show the modal's URL in the address bar and give it a history entry. */
    navigate?: boolean;
    /** Replace the modal on top of the stack instead of stacking on it. */
    replace?: boolean;
    /** Open the modal at once, with a loading panel, and show the page once the server responds. */
    instant?: boolean;
    progress?: ProgressOption;
    beforeClose?: BeforeCloseCallback;
    /** Ask with confirm() first, as a title or the options, and leave the modal closed when the user cancels. */
    confirm?: string | ConfirmOptions;
    prefetch?: PrefetchOption;
    cacheFor?: PrefetchOptions['cacheFor'];
    cacheTags?: PrefetchOptions['cacheTags'];
    onStart?: () => void;
    onSuccess?: () => void;
    onError?: (error: unknown) => void;
    /** The modal closed. Pass the type of its result to the link, such as <ModalLink<Role> onClose={({ result }) => ...}>. */
    onClose?: (event: ModalCloseEvent<T>) => void;
    /** The modal finished its enter transition. */
    onAfterEnter?: () => void;
    onAfterLeave?: () => void;
    /** The modal is on top of the stack again. */
    onFocus?: () => void;
    /** A modal opened on top of this one. */
    onBlur?: () => void;
    /** Escape or a click outside didn't close the modal. */
    onClosePrevented?: (event: ClosePreventedEvent) => void;
    onPrefetching?: () => void;
    onPrefetched?: () => void;
    children?: ReactNode | ((props: {
        loading: boolean;
    }) => ReactNode);
    /** Listeners for events the modal emits, such as onUserUpdated, and attributes of the element. */
    [prop: string]: unknown;
}
/**
 * A link that opens its URL, or a local modal with #name, in a modal. Clicks
 * with a modifier key or the middle button open the URL in a new tab.
 */
export default function ModalLink<T = unknown>({ href, method, data, headers, queryStringArrayFormat, as, navigate, replace, instant, progress, beforeClose, confirm: confirmation, prefetch, cacheFor, cacheTags, onStart, onSuccess, onError, onClose, onAfterEnter, onAfterLeave, onFocus, onBlur, onPrefetching, onPrefetched, children, ...rest }: ModalLinkProps<T>): import('react').ReactElement<any, string | import('react').JSXElementConstructor<any>>;
