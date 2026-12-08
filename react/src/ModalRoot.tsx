import { isPropsObject, isPropsObjectOrCallback, normalizeLayouts, type Page } from '@inertiajs/core'
import { App } from '@inertiajs/react'
import { animate, cancelAnimations, prefersReducedMotion } from '@inertiaui/vanilla'
import {
    cloneElement,
    createContext,
    createElement,
    isValidElement,
    memo,
    useContext,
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
import Skeleton from './Skeleton'

type InertiaAppProps = ComponentProps<typeof App>

type Resolver = (name: string, page?: PageResponse) => unknown

type DefaultLayout = (name: string, page: Page) => unknown

/**
 * The loading prop of the ModalRoot around the app.
 */
const LoadingContext = createContext<ComponentType | undefined>(undefined)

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

        const initial = initialComponentFor(initialPage as unknown as PageResponse, initialComponent, resolveSkeleton)
        const resolve = resolveComponent && resolveWithSkeleton(resolveComponent as Resolver, resolveSkeleton)

        // Inertia renders the page and its layouts itself, with the layout props of setLayoutProps(),
        // and the modal layer as the outermost layout. A children callback of the app renders the page instead.
        const props = renderChildren
            ? {
                  initialComponent: initial,
                  resolveComponent: resolve,
                  children: (options: Parameters<typeof renderChildren>[0]) => (
                      <>
                          {renderChildren(options)}
                          <ModalStack />
                      </>
                  ),
              }
            : {
                  initialComponent: withModalLayer(initial),
                  // The modal stack resolves its components without a page, and renders them without layouts
                  resolveComponent:
                      resolve && ((name: string, page?: PageResponse) => (page ? Promise.resolve(resolve(name, page)).then(withModalLayer) : resolve(name))),
                  defaultLayout: (name: string, page: Page) => layoutsWithLayer((defaultLayout as DefaultLayout | undefined)?.(name, page)),
              }

        return <LoadingContext value={loading}>{cloneElement(element, props as Partial<InertiaAppProps>)}</LoadingContext>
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

const LAYER = 'inertiaui-modal'

/**
 * The outermost layout of every page: the page, then the modal stack. Every
 * page has it at the root, so the modals stay mounted while the pages
 * beneath them change.
 */
function ModalLayer({ children }: { children?: ReactNode }): ReactNode {
    return (
        <>
            {children}
            <ModalStack />
        </>
    )
}

function isComponent(value: unknown): value is ComponentType {
    return typeof value === 'function' || (typeof value === 'object' && value !== null && '$$typeof' in value)
}

// Inertia's checks for a layout that renders the page itself, such as (page) => <Layout>{page}</Layout>
function isRenderFunction(value: unknown): boolean {
    return typeof value === 'function' && value.length === 1 && typeof value.prototype === 'undefined'
}

function isLayoutResolver(value: unknown): value is (value: unknown) => unknown {
    return typeof value === 'function' && value.length <= 1 && typeof value.prototype === 'undefined'
}

/**
 * The layouts of a layout definition inside the modal layer. They're named
 * layouts, so the named layouts of the page keep their names for
 * setLayoutProps(), and tuples, so Inertia doesn't take them for layout props.
 */
function layoutsWithLayer(layout: unknown, renderFunction?: (value: unknown) => boolean): Record<string, [ComponentType, Record<string, unknown>]> {
    const layouts = normalizeLayouts(layout, isComponent, renderFunction)

    return Object.fromEntries([
        [LAYER, [ModalLayer, {}]],
        ...layouts.map(({ component, props, name }, index) => [name ?? `${LAYER}-${index}`, [component, props]]),
    ])
}

const layeredPages = new WeakMap<object, ComponentType>()

/**
 * The page component with its own layouts inside the modal layer. A page
 * without layouts of its own gets the layer from the default layout.
 */
function withModalLayer<T>(component: T): T {
    const page = component as (ComponentType<object> & { layout?: unknown }) | undefined

    if (!page || page.layout == null || isPropsObject(page.layout, isComponent)) {
        return component
    }

    if (!layeredPages.has(page)) {
        const layout = page.layout

        layeredPages.set(
            page,
            Object.assign((props: object) => createElement(page, props), {
                displayName: page.displayName ?? page.name,
                // Inertia calls it like the layout of the page, with the props of the page, then the page when it renders it
                layout: (value: unknown) => {
                    if (!isLayoutResolver(layout)) {
                        return layoutsWithLayer(layout, isRenderFunction)
                    }

                    const result = layout(value)

                    if (isValidElement(result)) {
                        return <ModalLayer>{result}</ModalLayer>
                    }

                    return isPropsObjectOrCallback(result, isComponent) ? result : layoutsWithLayer(result, isRenderFunction)
                },
            }),
        )
    }

    return layeredPages.get(page) as T
}

const noProps = {}

/**
 * The page modals and component modals of the stack, and the loading panel of
 * instant modals, as a flat list, and the backdrop they share. Local modals
 * render where their component declares them.
 */
function ModalStack(): ReactNode {
    const modals = useStackModals()
    const loading = useContext(LoadingContext) ?? (getConfig('loading') as ComponentType | null) ?? ModalLoading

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
