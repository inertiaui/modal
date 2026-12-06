import { shouldIntercept } from '@inertiajs/core'
import { isStandardDomEvent } from '@inertiaui/vanilla'
import { createElement, useEffect, useRef, useState, useSyncExternalStore, type ElementType, type MouseEvent, type ReactNode } from 'react'

import {
    confirm,
    getConfig,
    prefetch as prefetchModal,
    rejectNullValues,
    stack,
    visitModal,
    type BeforeCloseCallback,
    type ClosePreventedEvent,
    type ConfirmOptions,
    type HttpMethod,
    type Modal,
    type ModalCloseEvent,
    type ModalEventListener,
    type ModalProps,
    type ModalRole,
    type PrefetchOption,
    type PrefetchOptions,
    type ProgressOption,
    type QueryStringArrayFormat,
} from '../../common'

const configProps = [
    'slideover',
    'closeButton',
    'closeExplicitly',
    'closeOnClickOutside',
    'closeOnEscape',
    'initialFocus',
    'finalFocus',
    'blocking',
    'maxWidth',
    'position',
    'portal',
    'paddingClasses',
    'panelClasses',
    'stack',
    'role',
    'scroll',
    'fullscreen',
    'fullscreenBelow',
    'swipeToClose',
    'sheetBelow',
] as const satisfies ReadonlyArray<keyof ModalProps>

/**
 * Whether the role is one of a dialog. Any other role, such as menuitem, belongs to the link itself.
 */
const isDialogRole = (role: unknown): role is ModalRole => role === 'dialog' || role === 'alertdialog'

export interface ModalLinkProps<T = unknown> extends Omit<ModalProps, 'role'> {
    /** The role of the modal's dialog, or any other role for the link itself. */
    role?: ModalRole | (string & {}) | null
    href: string
    method?: HttpMethod
    data?: PrefetchOptions['data']
    headers?: Record<string, string>
    queryStringArrayFormat?: QueryStringArrayFormat
    /** The element or component to render, an anchor by default. */
    as?: ElementType
    /** Show the modal's URL in the address bar and give it a history entry. */
    navigate?: boolean
    /** Replace the modal on top of the stack instead of stacking on it. */
    replace?: boolean
    /** Open the modal at once, with a loading panel, and show the page once the server responds. */
    instant?: boolean
    progress?: ProgressOption
    beforeClose?: BeforeCloseCallback
    /** Ask with confirm() first, as a title or the options, and leave the modal closed when the user cancels. */
    confirm?: string | ConfirmOptions
    prefetch?: PrefetchOption
    cacheFor?: PrefetchOptions['cacheFor']
    cacheTags?: PrefetchOptions['cacheTags']
    onStart?: () => void
    onSuccess?: () => void
    onError?: (error: unknown) => void
    /** The modal closed. Pass the type of its result to the link, such as <ModalLink<Role> onClose={({ result }) => ...}>. */
    onClose?: (event: ModalCloseEvent<T>) => void
    /** The modal finished its enter transition. */
    onAfterEnter?: () => void
    onAfterLeave?: () => void
    /** The modal is on top of the stack again. */
    onFocus?: () => void
    /** A modal opened on top of this one. */
    onBlur?: () => void
    /** Escape or a click outside didn't close the modal. */
    onClosePrevented?: (event: ClosePreventedEvent) => void
    onPrefetching?: () => void
    onPrefetched?: () => void
    children?: ReactNode | ((props: { loading: boolean }) => ReactNode)
    /** Listeners for events the modal emits, such as onUserUpdated, and attributes of the element. */
    [prop: string]: unknown
}

function prefetchModes(prefetch: PrefetchOption): Array<'hover' | 'click' | 'mount'> {
    if (prefetch === true) {
        return ['hover']
    }

    return prefetch === false ? [] : Array.isArray(prefetch) ? prefetch : [prefetch]
}

/**
 * A link that opens its URL, or a local modal with #name, in a modal. Clicks
 * with a modifier key or the middle button open the URL in a new tab.
 */
export default function ModalLink<T = unknown>({
    href,
    method = 'get',
    data = {},
    headers = {},
    queryStringArrayFormat = 'brackets',
    as = 'a',
    navigate,
    replace,
    instant = false,
    progress,
    beforeClose,
    confirm: confirmation,
    prefetch = false,
    cacheFor,
    cacheTags,
    onStart,
    onSuccess,
    onError,
    onClose,
    onAfterEnter,
    onAfterLeave,
    onFocus,
    onBlur,
    onPrefetching,
    onPrefetched,
    children,
    ...rest
}: ModalLinkProps<T>) {
    const [loading, setLoading] = useState(false)
    const [modal, setModal] = useState<Modal | null>(null)
    const hoverTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
    const modes = prefetchModes(prefetch)

    const config: Record<string, unknown> = {}
    const listeners: Record<string, ModalEventListener> = {}
    const attributes: Record<string, unknown> = {}

    Object.entries(rest).forEach(([key, value]) => {
        if ((configProps as readonly string[]).includes(key) && (key !== 'role' || isDialogRole(value))) {
            config[key] = value
        } else if (/^on[A-Z]/.test(key) && typeof value === 'function' && !isStandardDomEvent(key)) {
            listeners[key.substring(2)] = value as ModalEventListener
        } else {
            attributes[key] = value
        }
    })

    const latest = useRef({ onClose, onAfterEnter, onAfterLeave, onFocus, onBlur, listeners })
    latest.current = { onClose, onAfterEnter, onAfterLeave, onFocus, onBlur, listeners }

    const doPrefetch = () => prefetchModal(href, { method, data, headers, queryStringArrayFormat, cacheFor, cacheTags, onPrefetching, onPrefetched })

    useEffect(() => {
        if (modes.includes('mount')) {
            doPrefetch()
        }

        return () => {
            if (hoverTimeout.current) {
                clearTimeout(hoverTimeout.current)
            }
        }
    }, [])

    useOnTopOfStack(modal, (onTop) => (onTop ? latest.current.onFocus : latest.current.onBlur)?.())

    const open = async () => {
        if (confirmation && !(await confirm(confirmation))) {
            return
        }

        const local = href.startsWith('#')

        if (!local) {
            setLoading(true)
        }

        // A modal without animations enters before the visit resolves, and its success comes first
        let resolved = false
        let entered = false

        visitModal(href, {
            method,
            data,
            headers,
            queryStringArrayFormat,
            navigate: navigate ?? (getConfig('navigate') as boolean),
            replace,
            instant,
            progress,
            beforeClose,
            config: rejectNullValues(config) as ModalProps,
            // Read when the event fires, so a re-rendered link calls its current listeners
            listeners: Object.fromEntries(Object.keys(listeners).map((event) => [event, (...args: unknown[]) => latest.current.listeners[event]?.(...args)])),
            onStart,
            onClose: (event) => latest.current.onClose?.(event as ModalCloseEvent<T>),
            onAfterEnter: () => {
                entered = true

                if (resolved) {
                    latest.current.onAfterEnter?.()
                }
            },
            onAfterLeave: () => {
                setModal(null)
                latest.current.onAfterLeave?.()
            },
        })
            .then((opened) => {
                // Unless it's an instant modal the user closed before its page arrived
                if (opened.isOpen) {
                    setModal(opened)
                    onSuccess?.()
                    resolved = true

                    if (entered) {
                        latest.current.onAfterEnter?.()
                    }
                }
            })
            .catch((error) => onError?.(error))
            .finally(() => setLoading(false))
    }

    const elementProps: Record<string, unknown> = {
        ...attributes,
        onClick: (event: MouseEvent<HTMLElement>) => {
            ;(attributes.onClick as ((event: MouseEvent<HTMLElement>) => void) | undefined)?.(event)

            // Such as a Cmd, Ctrl, or Shift click, which opens the URL in a new tab or window (#209). A local modal or a non-GET link has no URL to open.
            if (event.defaultPrevented || (!href.startsWith('#') && method === 'get' && !shouldIntercept(event))) {
                return
            }

            event.preventDefault()

            if (!loading) {
                open()
            }
        },
        onMouseEnter: (event: MouseEvent<HTMLElement>) => {
            ;(attributes.onMouseEnter as ((event: MouseEvent<HTMLElement>) => void) | undefined)?.(event)

            if (modes.includes('hover')) {
                // A short delay, so moving the pointer across the link doesn't prefetch
                hoverTimeout.current = setTimeout(doPrefetch, 75)
            }
        },
        onMouseLeave: (event: MouseEvent<HTMLElement>) => {
            ;(attributes.onMouseLeave as ((event: MouseEvent<HTMLElement>) => void) | undefined)?.(event)

            if (hoverTimeout.current) {
                clearTimeout(hoverTimeout.current)
                hoverTimeout.current = null
            }
        },
        onMouseDown: (event: MouseEvent<HTMLElement>) => {
            ;(attributes.onMouseDown as ((event: MouseEvent<HTMLElement>) => void) | undefined)?.(event)

            if (modes.includes('click') && event.button === 0) {
                doPrefetch()
            }
        },
    }

    if (typeof as !== 'string' || as === 'a') {
        elementProps.href = href
    } else if (as === 'button') {
        elementProps.type ??= 'button'
    }

    return createElement(as, elementProps, typeof children === 'function' ? children({ loading }) : children)
}

/**
 * Call back when the modal comes back on top of the stack, or another modal opens on it.
 */
function useOnTopOfStack(modal: Modal | null, callback: (onTop: boolean) => void): void {
    const onTop = useSyncExternalStore(
        stack.subscribe,
        () => (modal?.isOpen ? modal.onTopOfStack : null),
        () => null,
    )
    const previous = useRef(onTop)

    useEffect(() => {
        if (onTop !== null && previous.current !== null && onTop !== previous.current) {
            callback(onTop)
        }

        previous.current = onTop
    }, [onTop])
}
