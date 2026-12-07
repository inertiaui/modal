import { forwardRef, useContext, useEffect, useImperativeHandle, useLayoutEffect, useRef, type ReactNode } from 'react'

import {
    getConfig,
    getConfigByType,
    kebabCase,
    rejectNullValues,
    stack,
    trackBlockingModal,
    type Modal,
    type ModalPartClasses,
    type ModalProps,
    type ModalRole,
    type ModalTypeConfig,
    type StackStyle,
} from '../../common'
import { ModalConfigContext, ModalContext, useModalView, useStackModals } from './context'
import type { HeadlessModalProps, HeadlessModalRenderProps, ModalRef, ResolvedModalConfig } from './types'

const lifecycleProps = new Set(['onSuccess', 'onClose', 'onFocus', 'onBlur', 'onAfterEnter', 'onAfterLeave'])

/**
 * Props such as onUserUpdated, which listen to events the modal emits.
 */
function listenerProps(props: Record<string, unknown>): string[] {
    return Object.keys(props).filter((key) => /^on[A-Z]/.test(key) && !lifecycleProps.has(key) && typeof props[key] === 'function')
}

/**
 * The visit's config wins over the component's props, which win over the config defaults of the type.
 */
export function resolveConfig(modal: Modal, props: ModalProps): ResolvedModalConfig {
    const visit = modal.config as ModalProps & { type?: string | null }
    const options = rejectNullValues({ ...visit }) as ModalProps
    // A server-side ModalConfig sends its type, with slideover false when it has none
    const visitSlideover = 'type' in visit ? (visit.type ? visit.type === 'slideover' : undefined) : options.slideover
    const slideover = Boolean(visitSlideover ?? props.slideover ?? getConfig('type') === 'slideover')
    const pick = <K extends keyof ModalTypeConfig>(key: K) =>
        (options[key as keyof ModalProps] ?? props[key as keyof ModalProps] ?? getConfigByType(slideover, key)) as ModalTypeConfig[K]

    return {
        slideover,
        closeButton: pick('closeButton'),
        closeExplicitly: pick('closeExplicitly'),
        closeOnClickOutside: pick('closeOnClickOutside'),
        closeOnEscape: pick('closeOnEscape'),
        initialFocus: options.initialFocus ?? props.initialFocus ?? null,
        finalFocus: options.finalFocus ?? props.finalFocus ?? null,
        maxWidth: pick('maxWidth'),
        // Merged by part, so a null part brings back the default
        partClasses: { ...(getConfigByType(slideover, 'partClasses') as ModalPartClasses), ...props.partClasses, ...options.partClasses },
        position: pick('position'),
        blocking: options.blocking ?? props.blocking ?? true,
        portal: options.portal ?? props.portal ?? (getConfig('portal') as string | HTMLElement),
        stack: options.stack ?? props.stack ?? (getConfig('stack') as StackStyle),
        role: options.role ?? props.role ?? (getConfig('role') as ModalRole),
        scroll: pick('scroll'),
        fullscreen: pick('fullscreen'),
        fullscreenBelow: pick('fullscreenBelow'),
        swipeToClose: pick('swipeToClose'),
        sheetBelow: pick('sheetBelow'),
    }
}

interface EntryProps {
    modal: Modal
    props: HeadlessModalProps
    children: HeadlessModalProps['children']
    onConfig: (modal: Modal, config: ResolvedModalConfig) => void
}

function HeadlessModalEntry({ modal, props, children, onConfig }: EntryProps): ReactNode {
    // Render from the view, a new object whenever the modal changes; effects use the modal itself
    const view = useModalView(modal)!
    const config = resolveConfig(view, props)
    const propsRef = useRef(props)
    propsRef.current = props
    onConfig(modal, config)

    useLayoutEffect(() => {
        modal.mounted = true

        return () => {
            modal.mounted = false

            // Checked after the effects ran again, as StrictMode unmounts and mounts at once
            queueMicrotask(() => {
                if (modal.mounted) {
                    return
                }

                if (modal.state === 'closed') {
                    // A kept local modal called it when it left the stack, and stayed rendered
                    if (!modal.keepMounted) {
                        propsRef.current.onAfterLeave?.()
                    }
                } else if (modal.state === 'closing') {
                    modal.afterLeave()
                } else if (modal.name) {
                    // The component that declares the local modal is gone
                    modal.close('navigation', { force: true, immediate: true })
                }
            })
        }
    }, [modal])

    useLayoutEffect(() => (config.blocking ? trackBlockingModal(modal) : undefined), [modal, config.blocking])

    const listeners = listenerProps(props as Record<string, unknown>)

    useEffect(() => {
        const off = listeners.map((key) =>
            modal.on(kebabCase(key).replace(/^on-/, ''), (...args: unknown[]) =>
                (propsRef.current[key as `on${string}`] as (...args: unknown[]) => void)?.(...args),
            ),
        )

        return () => off.forEach((callback) => callback())
    }, [modal, listeners.join()])

    const succeeded = useRef(false)
    // A dialog without animations enters in its layout effect, before this effect runs the first time
    const entered = useRef(false)
    const wasOpen = useRef(modal.isOpen)
    const wasOnTop = useRef(modal.onTopOfStack)
    const wasClosed = useRef(modal.state === 'closed')

    useEffect(() => {
        // A kept local modal succeeds again each time it opens
        if (modal.isOpen && (!succeeded.current || !wasOpen.current)) {
            succeeded.current = true
            propsRef.current.onSuccess?.()
        }

        if (modal.entered && !entered.current) {
            entered.current = true
            propsRef.current.onAfterEnter?.()
        }

        if (wasOpen.current && !modal.isOpen) {
            propsRef.current.onClose?.(modal.closeEvent!)
        }

        if (modal.isOpen && wasOpen.current && wasOnTop.current !== modal.onTopOfStack) {
            ;(modal.onTopOfStack ? propsRef.current.onFocus : propsRef.current.onBlur)?.()
        }

        if (modal.keepMounted && !wasClosed.current && modal.state === 'closed') {
            // A kept local modal stays rendered once it left the stack
            propsRef.current.onAfterLeave?.()
        }

        wasOpen.current = modal.isOpen
        wasOnTop.current = modal.onTopOfStack
        wasClosed.current = modal.state === 'closed'
    })

    const renderProps: HeadlessModalRenderProps = {
        ...view.props,
        id: view.id,
        index: view.index,
        isOpen: view.isOpen,
        onTopOfStack: view.onTopOfStack,
        shouldRender: view.shouldRender,
        loading: view.loading,
        close: (reason, options) => view.close(typeof reason === 'string' ? reason : undefined, options),
        resolve: view.resolve,
        afterEnter: view.afterEnter,
        afterLeave: view.afterLeave,
        setOpen: view.setOpen,
        reload: view.reload,
        emit: view.emit,
        getParentModal: view.getParentModal,
        getChildModal: view.getChildModal,
        config,
        modalContext: view,
        titleId: view.titleId,
        descriptionId: view.descriptionId,
    }

    return (
        <ModalContext value={modal}>
            <ModalConfigContext value={config}>{typeof children === 'function' ? children(renderProps) : children}</ModalConfigContext>
        </ModalContext>
    )
}

/**
 * Renders the modal a page modal component is in, or with a name, the local
 * modals opened with visitModal('#name'). Without UI of its own: the render
 * function gets the modal's state, config, and methods.
 */
const HeadlessModal = forwardRef<ModalRef, HeadlessModalProps>(function HeadlessModal({ name, keepMounted = false, children, ...props }, ref) {
    const stackModals = useStackModals()
    const context = useContext(ModalContext)
    // A kept local modal opens as the same modal each time, and renders while it's closed
    const kept = name && keepMounted ? stack.keptModal(name) : null
    const modals = kept
        ? [kept]
        : name
          ? stackModals.filter((modal) => modal.name === name && modal.shouldRender)
          : context && stackModals.includes(context) && context.shouldRender
            ? [context]
            : []
    const current = useRef<{ modal: Modal | null; config: ResolvedModalConfig | undefined }>({ modal: null, config: undefined })

    current.current.modal = modals[modals.length - 1] ?? (name ? null : context)

    useEffect(() => (name ? stack.registerLocalModal(name, { keepMounted }) : undefined), [name, keepMounted])

    useImperativeHandle(
        ref,
        () => ({
            get id() {
                return current.current.modal?.id
            },
            get index() {
                return current.current.modal?.index
            },
            get isOpen() {
                return current.current.modal?.isOpen
            },
            get onTopOfStack() {
                return current.current.modal?.onTopOfStack
            },
            get shouldRender() {
                return current.current.modal?.shouldRender
            },
            get config() {
                return current.current.config
            },
            get modalContext() {
                return current.current.modal
            },
            close: (reason, options) => current.current.modal?.close(typeof reason === 'string' ? reason : undefined, options),
            resolve: (result, options) => current.current.modal?.resolve(result, options),
            afterLeave: () => current.current.modal?.afterLeave(),
            setOpen: (open: boolean) => current.current.modal?.setOpen(open),
            reload: (options) => current.current.modal?.reload(options),
            emit: (event: string, ...args: unknown[]) => current.current.modal?.emit(event, ...args),
            getParentModal: () => current.current.modal?.getParentModal(),
            getChildModal: () => current.current.modal?.getChildModal(),
        }),
        [],
    )

    const onConfig = (modal: Modal, config: ResolvedModalConfig) => {
        if (modal === current.current.modal) {
            current.current.config = config
        }
    }

    return modals.map((modal) => (
        <HeadlessModalEntry key={modal.id} modal={modal} props={props} onConfig={onConfig}>
            {children}
        </HeadlessModalEntry>
    ))
})

HeadlessModal.displayName = 'HeadlessModal'

export default HeadlessModal
