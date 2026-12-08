import { WhenVisible as InertiaWhenVisible } from '@inertiajs/react'
import { observeVisibility } from '@inertiaui/vanilla'
import { createElement, useContext, useEffect, useRef, useState, type ElementType, type ReactNode } from 'react'

import type { Modal, ReloadOptions } from '../../common'
import { ModalContext, useModalView } from './context'
import { readProp } from './Deferred'

export interface WhenVisibleProps {
    children: ReactNode | ((props: { fetching: boolean }) => ReactNode)
    fallback?: ReactNode | (() => ReactNode)
    data?: string | string[]
    params?: ReloadOptions
    buffer?: number
    as?: ElementType
    always?: boolean
}

/**
 * Inertia's WhenVisible, reloading the props of the modal it renders in. Outside
 * a modal, it is Inertia's own.
 */
export default function WhenVisible(props: WhenVisibleProps) {
    const modal = useContext(ModalContext)

    return modal ? (
        <ModalWhenVisible modal={modal} {...props} />
    ) : (
        <InertiaWhenVisible {...(props as Parameters<typeof InertiaWhenVisible>[0])} fallback={props.fallback ?? null} />
    )
}

function ModalWhenVisible({ modal, children, data, params, buffer, as = 'div', always = false, fallback = null }: WhenVisibleProps & { modal: Modal }) {
    const view = useModalView(modal)!
    const keys = data ? (Array.isArray(data) ? data : [data]) : []
    const present = keys.length > 0 && keys.every((key) => readProp(view.props, key) !== undefined)
    const [loaded, setLoaded] = useState(present)
    const [fetching, setFetching] = useState(false)
    const fetchingRef = useRef(false)
    const ref = useRef<HTMLElement>(null)
    const reloadOptions = useRef<ReloadOptions>({})

    if (!data && !params) {
        throw new Error('You must provide either a `data` or `params` prop.')
    }

    reloadOptions.current = data ? { ...params, only: keys } : { ...params }

    useEffect(() => {
        if (keys.length > 0) {
            setLoaded(present)
        }
    }, [present])

    useEffect(() => {
        if (!ref.current || (loaded && !always)) {
            return
        }

        const visibility = observeVisibility(
            ref.current,
            (visible) => {
                if (!visible || fetchingRef.current) {
                    return
                }

                const options = reloadOptions.current
                fetchingRef.current = true
                setFetching(true)

                modal.reload({
                    preserveErrors: true,
                    ...options,
                    onFinish: () => {
                        fetchingRef.current = false
                        setFetching(false)
                        setLoaded(true)
                        options.onFinish?.()

                        if (!always) {
                            visibility.cleanup()
                        }
                    },
                })
            },
            { rootMargin: `${buffer || 0}px` },
        )

        return () => visibility.cleanup()
    }, [modal, always, loaded, buffer])

    const content = () => (typeof children === 'function' ? children({ fetching }) : children)

    if (always || !loaded) {
        return createElement(as, { ref }, loaded ? content() : typeof fallback === 'function' ? fallback() : fallback)
    }

    return content()
}

WhenVisible.displayName = 'InertiaModalWhenVisible'
