import type { Page } from '@inertiajs/core'
import { App, usePage } from '@inertiajs/react'
import { cloneElement, isValidElement, memo, type ComponentProps, type ComponentType, type ReactElement, type ReactNode } from 'react'

import {
    getConfig,
    initialComponentFor,
    install,
    registerAlertDialog,
    resolveWithSkeleton,
    type AlertDialogProps,
    type Modal,
    type PageResponse,
} from '../../common'
import { ModalContext, useStackModals } from './context'
import { renderPage, type DefaultLayout, type PageRenderOptions } from './renderPage'

type InertiaAppProps = ComponentProps<typeof App>

type ChildrenOptions = PageRenderOptions & {
    /** The page as Inertia renders it by default, with the layout props of setLayoutProps(), where the children callback receives it. */
    renderPage?: () => ReactNode
}

export interface ModalRootProps {
    /** What renders beneath a modal opened by a direct visit, while the page beneath it loads. */
    skeleton?: ComponentType<any>
    /** What an instant modal renders while it loads, with a Modal or HeadlessModal at its root. Defaults to the loading config. */
    loading?: ComponentType<any>
    /** The element with Inertia's App, such as <App {...props} /> in a custom setup. */
    children: ReactElement
}

/**
 * What a ModalRoot renders when the app doesn't say otherwise.
 */
export interface ModalRootDefaults {
    /** The dialog of confirm() and alert(), or null for the browser's own dialog. */
    alertDialog: ComponentType<AlertDialogProps> | null
    /** The loading panel of instant modals, or null to open them once their page arrives. */
    loading: ComponentType | null
    /** The page beneath a modal opened by a direct visit, while the page beneath it loads. */
    skeleton: ComponentType
    /** The backdrop of the modals, or null when their UI renders its own. */
    backdrop: ComponentType | null
}

let installed = false

/**
 * The loading panel of the ModalRoot that rendered last, which the engine asks for on each instant visit.
 */
let currentLoadingPanel: () => ComponentType | null = () => null

/**
 * Set up modals for Inertia's App with the given defaults: render the modal
 * stack inside it, and the skeleton for a modal page that renders as the
 * main page.
 */
export function renderModalRoot({ skeleton, loading, children }: ModalRootProps, defaults: ModalRootDefaults): ReactElement {
    const loadingPanel = () => loading ?? (getConfig('loading') as ComponentType | null) ?? defaults.loading
    currentLoadingPanel = loadingPanel

    const app = mapInertiaApp(children, (element) => {
        const { initialPage, initialComponent, resolveComponent, defaultLayout, children: renderChildren } = element.props
        const resolveSkeleton = () => (skeleton ?? (getConfig('skeleton') as ComponentType | null) ?? defaults.skeleton) as InertiaAppProps['initialComponent']

        if (!installed && typeof window !== 'undefined') {
            // Before the router initializes, so the modal stack sees the initial page
            installed = true
            registerAlertDialog(defaults.alertDialog)
            install({ initialPage: initialPage as unknown as PageResponse, hasLoadingPanel: () => currentLoadingPanel() !== null })
        }

        return cloneElement(element, {
            initialComponent: initialComponentFor(initialPage as unknown as PageResponse, initialComponent, resolveSkeleton),
            resolveComponent: resolveComponent && resolveWithSkeleton(resolveComponent as (name: string) => unknown, resolveSkeleton),
            children: (options: ChildrenOptions) => (
                <>
                    {renderChildren ? (
                        renderChildren(options as Parameters<typeof renderChildren>[0])
                    ) : options.renderPage ? (
                        options.renderPage()
                    ) : (
                        <InertiaPage options={options} defaultLayout={defaultLayout as DefaultLayout | undefined} />
                    )}
                    <ModalStack loading={loadingPanel} backdrop={defaults.backdrop} />
                </>
            ),
        } as Partial<InertiaAppProps>)
    })

    if (!app) {
        throw new Error(
            "ModalRoot didn't find Inertia's App in its children. Render it around <App {...props} />, or pass withModal to the withApp option of createInertiaApp().",
        )
    }

    return app
}

/**
 * Replace Inertia's App inside an element, such as one wrapped in StrictMode or a provider.
 */
function mapInertiaApp(node: ReactNode, map: (app: ReactElement<InertiaAppProps>) => ReactElement): ReactElement | null {
    if (!isValidElement<{ children?: ReactNode; initialPage?: unknown }>(node)) {
        return null
    }

    if (node.type === App || (typeof node.type !== 'string' && node.props.initialPage !== undefined)) {
        return map(node as ReactElement<InertiaAppProps>)
    }

    const children = node.props.children
    const mapped = Array.isArray(children) ? children.map((child) => mapInertiaApp(child, map)) : [mapInertiaApp(children, map)]

    if (mapped.every((child) => child === null)) {
        return null
    }

    return cloneElement(node, undefined, ...(Array.isArray(children) ? mapped.map((child, index) => child ?? children[index]) : mapped))
}

function InertiaPage({ options, defaultLayout }: { options: PageRenderOptions; defaultLayout?: DefaultLayout }): ReactNode {
    return renderPage(options, usePage() as Page, defaultLayout)
}

const noProps = {}

/**
 * The page modals and component modals of the stack, and the loading panel of
 * instant modals, as a flat list, and the backdrop they share. Local modals
 * render where their component declares them.
 */
function ModalStack({ loading: loadingPanel, backdrop: Backdrop }: { loading: () => ComponentType | null; backdrop: ComponentType | null }): ReactNode {
    const modals = useStackModals()
    // On each change of the stack, so a loading config set after the app rendered applies
    const loading = loadingPanel()

    return (
        <>
            {modals.map((modal) =>
                modal.loading ? (
                    loading && <PageModal key={modal.id} modal={modal} component={loading} props={noProps} />
                ) : modal.component && !modal.name ? (
                    <PageModal key={modal.id} modal={modal} component={modal.component as ComponentType<Record<string, unknown>>} props={modal.props} />
                ) : null,
            )}
            {Backdrop && <Backdrop />}
        </>
    )
}

const PageModal = /* @__PURE__ */ memo(function PageModal({
    modal,
    component: Component,
    props,
}: {
    modal: Modal
    component: ComponentType<Record<string, unknown>>
    props: Record<string, unknown>
}) {
    return (
        <ModalContext value={modal}>
            <Component {...props} />
        </ModalContext>
    )
})
