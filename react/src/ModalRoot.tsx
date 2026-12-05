import type { Page } from '@inertiajs/core'
import { App, usePage } from '@inertiajs/react'
import { animate, cancelAnimations, prefersReducedMotion } from '@inertiaui/vanilla'
import {
    cloneElement,
    isValidElement,
    memo,
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
    type ComponentProps,
    type ComponentType,
    type ReactElement,
    type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'

import {
    backdropMotion,
    getConfig,
    initialComponentFor,
    install,
    registerAlertDialog,
    resolveWithSkeleton,
    stack,
    type Modal,
    type PageResponse,
} from '../../common'
import AlertDialog from './AlertDialog'
import { ModalContext, useStackModals } from './context'
import { blockingModals, portalTarget } from './ModalDialog'
import ModalLoading from './ModalLoading'
import { renderPage, type DefaultLayout, type PageRenderOptions } from './renderPage'
import Skeleton from './Skeleton'

type InertiaAppProps = ComponentProps<typeof App>

type ChildrenOptions = PageRenderOptions & {
    /** The page as Inertia renders it by default, with the layout props of setLayoutProps(), where the children callback receives it. */
    renderPage?: () => ReactNode
}

export interface ModalRootProps {
    /** What renders beneath a modal opened by a direct visit, while the page beneath it loads. */
    skeleton?: ComponentType<any>
    /** What an instant modal renders while it loads, with a Modal at its root. Defaults to the loading config. */
    loading?: ComponentType<any>
    /** The element with Inertia's App, such as <App {...props} /> in a custom setup. */
    children: ReactElement
}

let installed = false

/**
 * Set up modals for Inertia's App: render the modal stack inside it, and the
 * skeleton for a modal page that renders as the main page. Wrap the App
 * element of a custom setup in it, or pass withModal to createInertiaApp's
 * withApp option.
 */
export function ModalRoot({ skeleton, loading, children }: ModalRootProps): ReactElement {
    const app = mapInertiaApp(children, (element) => {
        const { initialPage, initialComponent, resolveComponent, defaultLayout, children: renderChildren } = element.props
        const resolveSkeleton = () => (skeleton ?? (getConfig('skeleton') as ComponentType | null) ?? Skeleton) as InertiaAppProps['initialComponent']

        if (!installed && typeof window !== 'undefined') {
            // Before the router initializes, so the modal stack sees the initial page
            installed = true
            registerAlertDialog(AlertDialog)
            install({ initialPage: initialPage as unknown as PageResponse })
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
                    <ModalStack loading={loading ?? (getConfig('loading') as ComponentType | null) ?? ModalLoading} />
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
 * Set up modals for the App element of createInertiaApp(), as its withApp option.
 */
export function withModal(app: ReactElement): ReactElement {
    return <ModalRoot>{app}</ModalRoot>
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
function ModalStack({ loading }: { loading: ComponentType }): ReactNode {
    const modals = useStackModals()

    return (
        <>
            {modals.map((modal) =>
                modal.loading ? (
                    <PageModal key={modal.id} modal={modal} component={loading} props={noProps} />
                ) : modal.component && !modal.name ? (
                    <PageModal key={modal.id} modal={modal} component={modal.component as ComponentType<Record<string, unknown>>} props={modal.props} />
                ) : null,
            )}
            <Backdrop />
        </>
    )
}

const PageModal = memo(function PageModal({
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

function backdropVisible(): boolean {
    return stack.modals.some((modal) => modal.isOpen && blockingModals.has(modal))
}

/**
 * One backdrop for the whole stack, shown while a modal that blocks the page is open.
 */
function Backdrop(): ReactNode {
    const visible = useSyncExternalStore(stack.subscribe, backdropVisible, () => false)
    const [mounted, setMounted] = useState(false)
    const [shown, setShown] = useState(false)
    const ref = useRef<HTMLDivElement>(null)

    if (visible && !shown) {
        setShown(true)
    }

    useEffect(() => setMounted(true), [])

    useLayoutEffect(() => {
        const element = ref.current

        if (!element || !shown) {
            return
        }

        // Read before the running animations go, so it fades out from where they left it, such as from a swipe
        const { keyframes, duration, easing } = backdropMotion(element, visible)

        cancelAnimations(element)

        if (prefersReducedMotion()) {
            setShown(visible)

            return
        }

        animate(element, keyframes, { duration, easing, fill: visible ? 'none' : 'forwards' }).then(() => {
            if (!backdropVisible()) {
                setShown(false)
            }
        })
    }, [visible, shown, mounted])

    return mounted
        ? createPortal(
              <div
                  ref={ref}
                  className="im-backdrop bg-iui-modal-backdrop fixed inset-0 z-50"
                  hidden={!shown}
                  aria-hidden="true"
                  data-state={visible ? 'open' : 'closed'}
              />,
              portalTarget(getConfig('portal') as string | HTMLElement),
          )
        : null
}
