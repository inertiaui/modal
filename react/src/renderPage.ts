import { isPropsObject, isPropsObjectOrCallback, normalizeLayouts, type Page } from '@inertiajs/core'
import { createElement, isValidElement, type ComponentType, type ReactNode } from 'react'

export interface PageRenderOptions {
    Component: ComponentType<any> & { layout?: unknown }
    props: Record<string, unknown>
    key: number | null
}

export type DefaultLayout = (name: string, page: Page) => unknown

function isComponent(value: unknown): value is ComponentType {
    return typeof value === 'function' || (typeof value === 'object' && value !== null && '$$typeof' in value)
}

function isRenderFunction(value: unknown): boolean {
    return typeof value === 'function' && value.length === 1 && typeof value.prototype === 'undefined'
}

function isLayoutResolver(value: unknown): value is (props: unknown) => unknown {
    return typeof value === 'function' && value.length <= 1 && typeof value.prototype === 'undefined'
}

/**
 * Render a page with its layouts, the way Inertia's App does when it gets no
 * children callback: the component's own layout, a layout callback, or the
 * default layout of createInertiaApp. Layout props set with setLayoutProps()
 * don't reach the layouts, as @inertiajs/react keeps them to itself.
 */
export function renderPage({ Component, props, key }: PageRenderOptions, page: Page, defaultLayout?: DefaultLayout): ReactNode {
    const child = createElement(Component, { key, ...props })
    const layoutValue = Component.layout
    let effectiveLayout: unknown
    let callbackProps: Record<string, unknown> | null = null

    if (isLayoutResolver(layoutValue)) {
        const result = layoutValue(props)

        if (isValidElement(result)) {
            return layoutValue(child) as ReactNode
        }

        if (isPropsObjectOrCallback(result, isComponent)) {
            effectiveLayout = defaultLayout?.(page.component, page)
            callbackProps = result as Record<string, unknown>
        } else {
            effectiveLayout = result
        }
    } else if (isPropsObject(layoutValue, isComponent)) {
        effectiveLayout = defaultLayout?.(page.component, page)
        callbackProps = layoutValue as Record<string, unknown>
    } else {
        effectiveLayout = layoutValue ?? defaultLayout?.(page.component, page)
    }

    let layouts = normalizeLayouts(effectiveLayout, isComponent, layoutValue && !callbackProps ? isRenderFunction : undefined)

    if (callbackProps) {
        layouts = layouts.map((layout) => ({ ...layout, props: { ...layout.props, ...callbackProps } }))
    }

    return layouts.reduceRight<ReactNode>((node, layout) => createElement(layout.component, { ...props, ...layout.props }, node), child)
}
