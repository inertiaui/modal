import { cloneVNode, defineComponent, h, isVNode, markRaw, onMounted, ref, type App, type Component, type PropType, type Slots, type VNode } from 'vue'

import { getConfig, initialComponentFor, install, registerAlertDialog, resolveWithSkeleton, stack, type Modal, type PageResponse } from '../../common'
import AlertDialog from './AlertDialog'
import { renderBackdrop } from './backdrop'
import { useStackVersion } from './context'
import ModalLoading, { loadingWith } from './ModalLoading'
import ModalScope from './ModalScope'

type Resolver = (name: string, page?: PageResponse) => Component | Promise<Component>

/**
 * The default page beneath a modal opened by a direct visit, while the page
 * beneath it loads: an empty screen, which the backdrop covers.
 */
export const ModalSkeleton = markRaw(
    defineComponent({
        name: 'ModalSkeleton',
        render: () => h('div', { class: 'im-skeleton min-h-screen' }),
    }),
)

/**
 * The props a page modal's or component modal's component receives: the props it declares.
 */
function componentProps(modal: Modal): Record<string, unknown> {
    const declared = (modal.component as { props?: string[] | Record<string, unknown> }).props
    const keys = Array.isArray(declared) ? declared : Object.keys(declared ?? {})

    return Object.fromEntries(keys.filter((key) => key in modal.props).map((key) => [key, modal.props[key]]))
}

/**
 * Renders the backdrop, the modals opened from the server or from a component,
 * and the loading panel of instant modals, as a flat list. Local modals render
 * where they're declared.
 */
const ModalRenderer = defineComponent({
    name: 'ModalRenderer',
    props: {
        loading: { type: Function as PropType<() => Component>, required: true },
    },
    setup(props) {
        const version = useStackVersion()
        // Render nothing until mounted, so server-side rendering and hydration match
        const mounted = ref(false)

        onMounted(() => (mounted.value = true))

        return () => {
            version.value

            if (!mounted.value) {
                return null
            }

            return [
                renderBackdrop(),
                ...stack.modals
                    .filter((modal) => (modal.loading || (modal.component && !modal.name)) && modal.shouldRender)
                    .map((modal) =>
                        h(ModalScope, { key: modal.id, modal }, () =>
                            modal.loading ? h(props.loading()) : h(modal.component as Component, componentProps(modal)),
                        ),
                    ),
            ]
        }
    },
})

/**
 * Wraps the Inertia App: connects the modal stack to the router, renders the
 * skeleton for a modal page that is the main page, and renders the modals.
 */
export const ModalRoot = defineComponent({
    name: 'ModalRoot',
    props: {
        /** The component to render beneath a modal on a direct visit. Defaults to the skeleton config. */
        skeleton: { type: [Object, Function] as PropType<Component>, default: undefined },
        /** The component an instant modal renders while it loads, with a Modal at its root. Defaults to the loading config. */
        loading: { type: [Object, Function] as PropType<Component>, default: undefined },
    },
    setup(props, { slots }) {
        const slotSkeleton = markRaw(defineComponent({ name: 'ModalSkeletonSlot', render: () => slots.skeleton?.() }))
        const skeleton = (): Component =>
            props.skeleton ?? (slots.skeleton ? slotSkeleton : null) ?? (getConfig('skeleton') as Component | null) ?? ModalSkeleton
        // The loading slot renders inside the styled modal of the built-in loading component
        const slotLoading = loadingWith(() => slots.loading?.())
        const loading = (): Component => props.loading ?? (slots.loading ? slotLoading : null) ?? (getConfig('loading') as Component | null) ?? ModalLoading
        const resolvers = new WeakMap<Resolver, Resolver>()
        let installed = false

        const withSkeleton = (vnode: VNode): VNode => {
            const { initialPage, initialComponent, resolveComponent } = (vnode.props ?? {}) as {
                initialPage?: PageResponse
                initialComponent?: Component
                resolveComponent?: Resolver
            }

            if (!initialPage) {
                return insideOf(vnode)
            }

            if (!installed && typeof window !== 'undefined') {
                // Before the App mounts, so the stack sees the router's initial navigate event
                installed = true
                registerAlertDialog(AlertDialog)
                install({ initialPage })
            }

            if (resolveComponent && !resolvers.has(resolveComponent)) {
                resolvers.set(resolveComponent, resolveWithSkeleton(resolveComponent, skeleton))
            }

            return cloneVNode(vnode, {
                initialComponent: initialComponentFor(initialPage, initialComponent, skeleton),
                resolveComponent: resolveComponent && resolvers.get(resolveComponent),
            })
        }

        // A custom setup may wrap the App in elements and in the default slot of providers
        const insideOf = (vnode: VNode): VNode => {
            const children = vnode.children as unknown
            const slot = children && typeof children === 'object' ? (children as Partial<Slots>).default : undefined

            if (!Array.isArray(children) && !slot) {
                return vnode
            }

            const clone = cloneVNode(vnode)

            if (Array.isArray(children)) {
                clone.children = children.map(findApp) as VNode[]
            } else {
                // Without the flag of a compiled slot, so Vue normalizes what the new slot returns
                const { _: _compiled, ...rest } = children as Record<string, unknown>
                clone.children = { ...rest, default: (...args: unknown[]) => findApp(slot!(...args)) } as Slots
            }

            return clone
        }

        const findApp = (node: unknown): unknown => (Array.isArray(node) ? node.map(findApp) : isVNode(node) ? withSkeleton(node) : node)

        onMounted(() => {
            if (!installed) {
                throw new Error("Inertia Modal's ModalRoot didn't find Inertia's App among its children.")
            }
        })

        return () => [findApp(slots.default?.() ?? []) as VNode[], h(ModalRenderer, { loading })]
    },
})

/**
 * Set up Inertia Modal from the withApp option of createInertiaApp(), as
 * withApp: withModal, or by calling it from your own withApp callback.
 */
export function withModal(app: App, _options?: { ssr?: boolean; page?: unknown }): void {
    const root = app._component as { render?: (...args: unknown[]) => VNode; __inertiauiModal?: boolean }
    const render = root.render

    if (!render || root.__inertiauiModal) {
        return
    }

    root.__inertiauiModal = true
    root.render = (...args: unknown[]) => h(ModalRoot, null, { default: () => render(...args) })
}
