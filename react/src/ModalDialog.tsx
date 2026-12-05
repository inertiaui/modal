import { animate, cancelAnimations, createDialogController, prefersReducedMotion } from '@inertiaui/vanilla'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { dismiss, focusTarget, getConfig, stack, trackPanel, type Modal } from '../../common'
import { toModal } from './context'
import { ModalDescription, ModalFooter, ModalHeader, ModalTitle } from './ModalParts'
import type { ResolvedModalConfig } from './types'

/**
 * The open modals whose dialog blocks the page, which share one backdrop.
 */
export const blockingModals = new Set<Modal>()

/**
 * The modals a dialog showed, so the dialog of an instant modal's page, which
 * replaces its loading panel, shows without playing the entrance again.
 */
const shownModals = new WeakSet<Modal>()

/**
 * Every width a modal or slideover takes, written out in full so Tailwind finds the classes.
 */
const maxWidthClasses: Record<string, string> = {
    sm: 'sm:max-w-iui-modal-sm',
    md: 'sm:max-w-iui-modal-md',
    lg: 'sm:max-w-iui-modal-lg',
    xl: 'sm:max-w-iui-modal-xl',
    '2xl': 'sm:max-w-iui-modal-2xl',
    '3xl': 'sm:max-w-iui-modal-3xl',
    '4xl': 'sm:max-w-iui-modal-4xl',
    '5xl': 'sm:max-w-iui-modal-5xl',
    '6xl': 'sm:max-w-iui-modal-6xl',
    '7xl': 'sm:max-w-iui-modal-7xl',
}

const modalPositionClasses: Record<string, string> = {
    top: 'items-start',
    center: 'items-center',
    bottom: 'items-end',
}

const focusableSelector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(', ')

function cx(...classes: Array<string | false | null | undefined>): string {
    return classes.filter(Boolean).join(' ')
}

export function portalTarget(portal: string | HTMLElement): HTMLElement {
    return typeof portal === 'string' ? (document.querySelector<HTMLElement>(portal) ?? document.body) : portal
}

/**
 * Focus the initialFocus element, or the panel's first control, unless focus
 * is already inside, such as on an element with autoFocus. An element with
 * the autofocus attribute wins.
 */
function focusInitialElement(panel: HTMLElement, initialFocus: ResolvedModalConfig['initialFocus']): void {
    focusTarget(initialFocus, panel)?.focus({ preventScroll: true })

    const active = panel.ownerDocument.activeElement

    // Opening a native dialog focuses the panel itself, before its content renders
    if (active !== panel && panel.contains(active)) {
        return
    }

    const element = panel.querySelector<HTMLElement>('[autofocus]') ?? panel.querySelector<HTMLElement>(focusableSelector) ?? panel

    element.focus({ preventScroll: true })
}

/**
 * Determine if the node is inside an element with data-inertiaui-portal, such
 * as a toast or a popover that renders into the dialog, outside the panel.
 */
function inPortal(node: Node): boolean {
    return Boolean((node instanceof Element ? node : node.parentElement)?.closest('[data-inertiaui-portal]'))
}

/**
 * Resolve once the modals above this one finished closing, so the dialogs
 * close top first and each returns focus to the dialog beneath it.
 */
function afterModalsAbove(modal: Modal): Promise<void> {
    return new Promise((resolve) => {
        let unsubscribe = () => {}

        const check = () => {
            if (!stack.modals.slice(stack.modals.indexOf(modal) + 1).some((above) => above.state === 'closing')) {
                unsubscribe()
                resolve()

                return true
            }

            return false
        }

        if (!check()) {
            unsubscribe = stack.subscribe(check)
        }
    })
}

interface ModalDialogProps {
    /** The view of the modal, from the render props of HeadlessModal. */
    modal: Modal
    config: ResolvedModalConfig
    title?: ReactNode
    description?: ReactNode
    header?: ReactNode
    footer?: ReactNode
    children?: ReactNode
}

/**
 * The dialog of the styled Modal: a native <dialog>, or a div where the
 * config disables it, with the panel of the shadcn/ui Dialog or Sheet.
 */
export default function ModalDialog({ modal: view, config, title, description, header, footer, children }: ModalDialogProps) {
    // The modal itself for the dialog's behavior, the view, a new object when the modal changes, to render
    const modal = toModal(view)
    const dialogRef = useRef<HTMLElement | null>(null)
    const wrapperRef = useRef<HTMLDivElement>(null)
    const panelRef = useRef<HTMLDivElement>(null)
    const pointerDownOutside = useRef(false)
    // A modal that doesn't block leaves focus alone once the user moved it to the page
    const returnsFocus = useRef(true)
    const quiet = useRef(false)
    const configRef = useRef(config)
    configRef.current = config

    // The content renders once the dialog is open, so autoFocus works inside a native dialog
    const [ready, setReady] = useState(false)
    const [entered, setEntered] = useState(false)

    const [controller] = useState(() =>
        createDialogController({
            native: getConfig('useNativeDialog') !== false,
            modal: config.blocking,
            // Focus the autofocus control in a div dialog, like focusInitialElement() does
            preferAutofocus: true,
            dialog: () => dialogRef.current,
            panel: () => panelRef.current,
            onCancel: () => dismiss(modal, 'escape', configRef.current, panelRef.current),
            onOpenChange: (open) => {
                if (!open) {
                    const target = returnsFocus.current ? configRef.current.finalFocus : null

                    modal.afterLeave()
                    focusTarget(target, document)?.focus({ preventScroll: true })
                }
            },
            transition: (visible) => {
                const wrapper = wrapperRef.current

                if (!wrapper) {
                    return
                }

                cancelAnimations(wrapper)

                if (!visible) {
                    setEntered(false)
                }

                if (prefersReducedMotion() || (visible && quiet.current)) {
                    quiet.current = false
                    setEntered(visible)

                    return visible ? undefined : afterModalsAbove(modal)
                }

                const { slideover, position } = configRef.current
                const hidden = slideover ? { transform: `translateX(${position === 'left' ? '-100%' : '100%'})` } : { opacity: 0, transform: 'scale(0.95)' }
                const shown = slideover ? { transform: 'translateX(0)' } : { opacity: 1, transform: 'scale(1)' }
                const animation = animate(wrapper, visible ? [hidden, shown] : [shown, hidden], {
                    duration: slideover ? (visible ? 500 : 300) : 200,
                    easing: slideover ? 'ease-in-out' : 'ease',
                    fill: visible ? 'none' : 'forwards',
                })

                if (!visible) {
                    return Promise.all([animation, afterModalsAbove(modal)])
                }

                return animation.then(() => {
                    if (modal.isOpen) {
                        setEntered(true)
                    }
                })
            },
        }),
    )

    useLayoutEffect(() => {
        if (!modal.isOpen) {
            return
        }

        quiet.current = shownModals.has(modal)
        shownModals.add(modal)
        controller.open()
        controller.mount()
        setReady(true)
        const untrackPanel = trackPanel(modal, panelRef.current!, configRef.current.slideover)

        return () => {
            untrackPanel()
            controller.cleanup()
        }
    }, [])

    useLayoutEffect(() => {
        if (ready && panelRef.current && modal.isOpen) {
            focusInitialElement(panelRef.current, configRef.current.initialFocus)
        }
    }, [ready])

    useLayoutEffect(() => {
        if (!config.blocking) {
            return
        }

        blockingModals.add(modal)
        stack.notify()

        return () => {
            blockingModals.delete(modal)
        }
    }, [])

    useEffect(() => {
        if (modal.isOpen && ready && !controller.isOpen) {
            // A kept local modal opens again in the dialog that stayed mounted
            controller.open()
            controller.mount()
            focusInitialElement(panelRef.current!, configRef.current.initialFocus)

            return
        }

        if (modal.state !== 'closing') {
            return
        }

        returnsFocus.current = config.blocking || Boolean(dialogRef.current?.contains(document.activeElement))

        if (controller.isOpen) {
            controller.close()
        } else {
            modal.afterLeave()
        }
    }, [view.state])

    const isOutside = (target: EventTarget | null): boolean =>
        target instanceof Node &&
        Boolean(dialogRef.current?.contains(target)) &&
        !panelRef.current?.contains(target) &&
        !modal.portalContainer?.contains(target) &&
        !inPortal(target)

    const setPortalContainer = (element: HTMLDivElement | null) => {
        if (element && modal.portalContainer !== element) {
            modal.portalContainer = element
            stack.notify()
        }
    }

    const { slideover, position, blocking } = config
    const type = slideover ? 'slideover' : 'modal'
    const Element = controller.native ? 'dialog' : 'div'
    const inside = config.scroll === 'inside'
    // The header, title, and footer go in their own parts of the panel, around the body, which scrolls on its own inside
    const hasHeader = Boolean(title || description || header)
    const hasParts = inside || hasHeader || Boolean(footer)

    return createPortal(
        <Element
            ref={(element: HTMLElement | null) => void (dialogRef.current = element)}
            className={cx(
                `im-dialog im-${type}-dialog fixed inset-0 z-50 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 outline-none backdrop:bg-transparent`,
                !blocking && 'pointer-events-none',
            )}
            role={controller.native && config.role === 'dialog' ? undefined : config.role}
            aria-modal={!controller.native && blocking ? true : undefined}
            aria-labelledby={view.labelledBy ?? undefined}
            aria-describedby={view.describedBy ?? undefined}
            data-inertiaui-modal-id={view.id}
            data-inertiaui-modal-index={view.index}
            hidden={view.state === 'closed'}
            onPointerDown={(event) => {
                pointerDownOutside.current = isOutside(event.target)
            }}
            onClick={(event) => {
                const outside = pointerDownOutside.current && isOutside(event.target)

                pointerDownOutside.current = false

                if (outside && blocking && modal.isOpen && modal.onTopOfStack) {
                    dismiss(modal, 'outside', configRef.current, panelRef.current)
                }
            }}
        >
            <div
                className={
                    slideover
                        ? 'im-slideover-container fixed inset-0 overflow-x-hidden overflow-y-auto'
                        : 'im-modal-container fixed inset-0 overflow-y-auto p-4'
                }
            >
                <div
                    className={cx(
                        `im-${type}-positioner flex`,
                        inside ? 'h-full' : 'min-h-full',
                        slideover
                            ? position === 'left'
                                ? 'justify-start'
                                : 'justify-end'
                            : cx('justify-center', modalPositionClasses[position] ?? 'items-center'),
                    )}
                >
                    <div
                        ref={wrapperRef}
                        className={cx(
                            `im-${type}-wrapper`,
                            slideover ? 'flex w-3/4' : 'w-full',
                            inside && !slideover && 'flex max-h-full flex-col',
                            maxWidthClasses[config.maxWidth] ?? maxWidthClasses[slideover ? 'sm' : 'lg'],
                            !blocking && 'pointer-events-auto',
                        )}
                    >
                        <div
                            ref={panelRef}
                            tabIndex={-1}
                            className={cx(
                                `im-${type}-content relative outline-none`,
                                slideover && 'w-full',
                                hasParts && 'flex min-h-0 flex-col gap-4',
                                config.paddingClasses,
                                config.panelClasses,
                            )}
                            data-position={position}
                            data-stack={config.stack}
                            data-inertiaui-modal-entered={entered}
                        >
                            {ready && !hasParts && children}
                            {ready && hasParts && (
                                <>
                                    {hasHeader && (
                                        <ModalHeader className="shrink-0">
                                            {title && <ModalTitle>{title}</ModalTitle>}
                                            {description && <ModalDescription>{description}</ModalDescription>}
                                            {header}
                                        </ModalHeader>
                                    )}
                                    {/* The negative margin and padding leave room for the focus rings of fields at its edges */}
                                    {children != null && (
                                        <div className={cx(`im-${type}-body`, inside && '-m-1 min-h-0 flex-auto overflow-y-auto p-1')}>{children}</div>
                                    )}
                                    {footer && <ModalFooter className="shrink-0">{footer}</ModalFooter>}
                                </>
                            )}
                            {ready && config.closeButton && <CloseButton onClick={() => modal.close('close-button')} />}
                        </div>
                    </div>
                </div>
            </div>
            <div ref={setPortalContainer} className="im-modal-portal" />
        </Element>,
        portalTarget(config.portal),
    )
}

function CloseButton({ onClick }: { onClick: () => void }) {
    return (
        <button
            type="button"
            className="im-close-button text-iui-modal-close hover:text-iui-modal-close-hover focus-visible:ring-iui-modal-ring focus-visible:ring-offset-iui-modal-ring-offset absolute top-4 right-4 rounded-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden"
            onClick={onClick}
        >
            <svg
                className="size-4"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
            </svg>
            <span className="sr-only">{getConfig('closeLabel') as string}</span>
        </button>
    )
}
