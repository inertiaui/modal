import { Deferred as InertiaDeferred } from '@inertiajs/react'
import type { ReactNode } from 'react'

import { useModal } from './context'
import type { ModalContext } from './types'

export interface DeferredProps {
    data: string | string[]
    children: ReactNode | ((props: { reloading: boolean }) => ReactNode)
    fallback?: ReactNode | (() => ReactNode)
    rescue?: ReactNode | ((props: { reloading: boolean }) => ReactNode)
}

/**
 * Read a prop with a dot notation path, such as 'user.address'.
 */
export function readProp(props: Record<string, unknown>, path: string): unknown {
    return path.split('.').reduce<unknown>((value, key) => (value === null || value === undefined ? undefined : (value as Record<string, unknown>)[key]), props)
}

/**
 * Inertia's Deferred, reading the props of the modal it renders in. Outside a
 * modal, it is Inertia's own.
 */
export default function Deferred(props: DeferredProps) {
    const modal = useModal()

    return modal ? <ModalDeferred modal={modal} {...props} /> : <InertiaDeferred {...props} fallback={props.fallback ?? (() => null)} />
}

function ModalDeferred({ modal, data, children, fallback }: DeferredProps & { modal: ModalContext }) {
    if (!data) {
        throw new Error('`<Deferred>` requires a `data` prop to be a string or array of strings')
    }

    const loaded = (Array.isArray(data) ? data : [data]).every((key) => readProp(modal.props, key) !== undefined)

    if (loaded) {
        return typeof children === 'function' ? children({ reloading: false }) : children
    }

    return typeof fallback === 'function' ? fallback() : (fallback ?? null)
}

Deferred.displayName = 'InertiaModalDeferred'
