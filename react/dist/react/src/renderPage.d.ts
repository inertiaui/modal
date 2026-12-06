import { Page } from '@inertiajs/core';
import { ComponentType, ReactNode } from 'react';
export interface PageRenderOptions {
    Component: ComponentType<any> & {
        layout?: unknown;
    };
    props: Record<string, unknown>;
    key: number | null;
}
export type DefaultLayout = (name: string, page: Page) => unknown;
/**
 * Render a page with its layouts, the way Inertia's App does when it gets no
 * children callback: the component's own layout, a layout callback, or the
 * default layout of createInertiaApp. Layout props set with setLayoutProps()
 * don't reach the layouts, as @inertiajs/react keeps them to itself.
 */
export declare function renderPage({ Component, props, key }: PageRenderOptions, page: Page, defaultLayout?: DefaultLayout): ReactNode;
