import { getPath, setPath } from './helpers'
import type { PageResponse } from './types'

/**
 * Fill in the once props a response left out because the request said the
 * given page already has them.
 */
export function fillOnceProps(response: PageResponse, from: Pick<PageResponse, 'props' | 'onceProps'> | null): PageResponse {
    Object.entries(response.onceProps ?? {}).forEach(([key, onceProp]) => {
        const existing = from?.onceProps?.[key]

        if (existing && getPath(response.props, onceProp.prop) === undefined) {
            setPath(response.props, onceProp.prop, getPath(from!.props, existing.prop))
            onceProp.expiresAt = existing.expiresAt
        }
    })

    return response
}

/**
 * Merge the response of a reload into the page it reloads, the way Inertia
 * merges a reload of the main page. On a partial reload, props the server
 * marks as merge, prepend, or deep merge are combined with their current
 * values, and every prop the response leaves out keeps its current value.
 */
export function mergePage(
    current: PageResponse,
    response: PageResponse,
    {
        partial = false,
        only = [],
        except = [],
        preserveErrors = false,
    }: { partial?: boolean; only?: string[]; except?: string[]; preserveErrors?: boolean } = {},
): PageResponse {
    fillOnceProps(response, current)

    if (!partial || response.component !== current.component) {
        return response
    }

    const props = { ...response.props }
    const matchPropsOn = response.matchPropsOn ?? []

    const mergeProp = (prop: string, append: boolean) => {
        const incoming = getPath(props, prop)
        const existing = getPath(current.props, prop)

        if (Array.isArray(incoming)) {
            setPath(props, prop, mergeOrMatchItems((existing as unknown[]) ?? [], incoming, prop, matchPropsOn, append))
        } else if (isObject(incoming)) {
            setPath(props, prop, { ...((existing as object) ?? {}), ...incoming })
        }
    }

    ;(response.mergeProps ?? []).forEach((prop) => mergeProp(prop, true))
    ;(response.prependProps ?? []).forEach((prop) => mergeProp(prop, false))
    ;(response.deepMergeProps ?? []).forEach((prop) => setPath(props, prop, deepMerge(getPath(current.props, prop), getPath(props, prop), prop, matchPropsOn)))

    // A reload of a nested prop, such as only: ['user.address'], returns just that branch
    new Set([...only, ...except].filter((prop) => prop.includes('.')).map((prop) => prop.split('.')[0])).forEach((key) => {
        if (isObject(current.props[key]) && isObject(props[key])) {
            props[key] = deepMergeObjects(current.props[key] as Record<string, unknown>, props[key] as Record<string, unknown>)
        }
    })

    // The Laravel adapter sends the validation errors with every response, so a background reload would clear them
    if (preserveErrors && hasErrors(current.props.errors) && !hasErrors(props.errors)) {
        props.errors = current.props.errors
    }

    return {
        ...response,
        props: { ...current.props, ...props },
        deferredProps: current.deferredProps,
        scrollProps: { ...current.scrollProps, ...response.scrollProps },
        onceProps: { ...current.onceProps, ...response.onceProps },
    }
}

function isObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function hasErrors(errors: unknown): boolean {
    return isObject(errors) && Object.keys(errors).length > 0
}

function deepMergeObjects(target: Record<string, unknown>, source: Record<string, unknown>): Record<string, unknown> {
    const result = { ...target }

    Object.keys(source).forEach((key) => {
        result[key] =
            isObject(target[key]) && isObject(source[key])
                ? deepMergeObjects(target[key] as Record<string, unknown>, source[key] as Record<string, unknown>)
                : source[key]
    })

    return result
}

function deepMerge(target: unknown, source: unknown, path: string, matchPropsOn: string[]): unknown {
    if (Array.isArray(source)) {
        return mergeOrMatchItems(target as unknown[], source, path, matchPropsOn, true)
    }

    if (isObject(source)) {
        return Object.keys(source).reduce<Record<string, unknown>>(
            (result, key) => {
                result[key] = deepMerge(isObject(target) ? target[key] : undefined, source[key], `${path}.${key}`, matchPropsOn)

                return result
            },
            { ...(isObject(target) ? target : {}) },
        )
    }

    return source
}

/**
 * Append or prepend the incoming items, replacing existing items that share
 * the key the server asked to match on, such as matchOn: 'users.data.id'.
 */
function mergeOrMatchItems(existing: unknown[], incoming: unknown[], path: string, matchPropsOn: string[], append: boolean): unknown[] {
    const items = Array.isArray(existing) ? existing : []
    const matchOn = matchPropsOn.find((key) => key.split('.').slice(0, -1).join('.') === path)

    if (!matchOn) {
        return append ? [...items, ...incoming] : [...incoming, ...items]
    }

    const property = matchOn.split('.').pop()!
    const keyOf = (item: unknown): unknown => (isObject(item) && property in item ? item[property] : undefined)
    const incomingByKey = new Map<unknown, unknown>(incoming.filter((item) => keyOf(item) !== undefined).map((item) => [keyOf(item), item]))

    if (append) {
        const existingKeys = new Set<unknown>(items.map(keyOf).filter((key) => key !== undefined))

        return [
            ...items.map((item) => (incomingByKey.has(keyOf(item)) ? incomingByKey.get(keyOf(item)) : item)),
            ...incoming.filter((item) => keyOf(item) === undefined || !existingKeys.has(keyOf(item))),
        ]
    }

    return [...incoming, ...items.filter((item) => keyOf(item) === undefined || !incomingByKey.has(keyOf(item)))]
}
