import { animate, cancelAnimations, createDialogController, observeMediaQuery, prefersReducedMotion } from '@inertiaui/vanilla'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { dismiss, focusAfterLeave, focusTarget, getConfig, stack, type Modal } from '../../common'
import { cn, panelClasses } from '../../common/classes'
import { motion, untilHidden } from '../../common/motion'
import { sheetClasses, sheetQuery } from '../../common/sheet'
import { trackPanel } from '../../common/stackLayout'
import { createSwipe, swipeEdge, swipeExit } from '../../common/swipe'
import { toModal } from './context'
import { ModalDescription, ModalFooter, ModalHeader, ModalTitle } from './ModalParts'
import type { ModalContext, ResolvedModalConfig } from './types'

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
    full: 'sm:max-w-iui-modal-full',
}

const modalPositionClasses: Record<string, string> = {
    top: 'items-start',
    center: 'items-center',
    bottom: 'items-end',
}

// The positioner clips a slideover while it slides in, without becoming a scroll container itself.
// So the panel adds no scrollbar and nothing to scroll, which focus would otherwise scroll in Safari.
const slideoverPositionClasses: Record<string, string> = {
    left: 'justify-start overflow-clip',
    right: 'justify-end overflow-clip',
    top: 'items-start overflow-clip',
    bottom: 'items-end overflow-clip',
}

interface FullscreenClasses {
    container: string
    wrapper: string
    panel: string
}

/**
 * The classes that make a modal fill the screen, always or below a breakpoint,
 * written out in full so Tailwind finds them. They're important, so they win
 * over the max width, the padding around a modal, and the panel classes. The
 * wrapper stretches to the height of the screen, and the panel grows into it.
 */
const fullscreenClasses: Record<string, FullscreenClasses> = {
    always: {
        container: 'p-0!',
        wrapper: 'flex w-full! max-w-none! max-h-none! flex-col self-stretch',
        panel: 'grow rounded-none! border-0! shadow-none!',
    },
    sm: {
        container: 'max-sm:p-0!',
        wrapper: 'max-sm:flex max-sm:w-full! max-sm:max-w-none! max-sm:max-h-none! max-sm:flex-col max-sm:self-stretch',
        panel: 'max-sm:grow max-sm:rounded-none! max-sm:border-0! max-sm:shadow-none!',
    },
    md: {
        container: 'max-md:p-0!',
        wrapper: 'max-md:flex max-md:w-full! max-md:max-w-none! max-md:max-h-none! max-md:flex-col max-md:self-stretch',
        panel: 'max-md:grow max-md:rounded-none! max-md:border-0! max-md:shadow-none!',
    },
    lg: {
        container: 'max-lg:p-0!',
        wrapper: 'max-lg:flex max-lg:w-full! max-lg:max-w-none! max-lg:max-h-none! max-lg:flex-col max-lg:self-stretch',
        panel: 'max-lg:grow max-lg:rounded-none! max-lg:border-0! max-lg:shadow-none!',
    },
    xl: {
        container: 'max-xl:p-0!',
        wrapper: 'max-xl:flex max-xl:w-full! max-xl:max-w-none! max-xl:max-h-none! max-xl:flex-col max-xl:self-stretch',
        panel: 'max-xl:grow max-xl:rounded-none! max-xl:border-0! max-xl:shadow-none!',
    },
    '2xl': {
        container: 'max-2xl:p-0!',
        wrapper: 'max-2xl:flex max-2xl:w-full! max-2xl:max-w-none! max-2xl:max-h-none! max-2xl:flex-col max-2xl:self-stretch',
        panel: 'max-2xl:grow max-2xl:rounded-none! max-2xl:border-0! max-2xl:shadow-none!',
    },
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
    modal: ModalContext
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
    // Whether the modal blocks the page beneath it, which can't change while it's open, only when a kept modal opens again
    const blockingRef = useRef(config.blocking)

    // Below its sheetBelow breakpoint, the modal shows as a bottom sheet, which spans the screen like a slideover at the bottom
    const query = sheetQuery(config)
    const [sheet, setSheet] = useState(() => query !== null && Boolean(window.matchMedia?.(query).matches))
    const sheetRef = useRef(sheet)
    sheetRef.current = sheet

    useLayoutEffect(() => (query ? observeMediaQuery(query, setSheet) : setSheet(false)), [query])

    // The content renders once the dialog is open, so autoFocus works inside a native dialog
    const [ready, setReady] = useState(false)
    const [entered, setEntered] = useState(false)

    const [controller] = useState(() =>
        createDialogController({
            native: getConfig('useNativeDialog') !== false,
            get modal() {
                return blockingRef.current
            },
            // Focus the autofocus control in a div dialog, like focusInitialElement() does
            preferAutofocus: true,
            // A second Escape closes the modal beneath while the one on top plays its leave transition
            acceptEscapeDuringChildLeave: true,
            // Typing continues in the field that takes focus back once a click closed the modal above it
            restoreInputCaret: true,
            // The backdrop also covers the scrollbar the scroll lock removes, while the page keeps its width
            fullWidthBackdrop: true,
            dialog: () => dialogRef.current,
            panel: () => panelRef.current,
            onCancel: () => dismiss(modal, 'escape', configRef.current, panelRef.current),
            onOpenChange: (open) => {
                if (!open) {
                    const focus = focusAfterLeave(modal, returnsFocus.current ? configRef.current.finalFocus : null)

                    modal.afterLeave()
                    focus()
                }
            },
            transition: (visible) => {
                const wrapper = wrapperRef.current

                if (!wrapper) {
                    return
                }

                // A swipe that closed the modal leaves it where the user let go
                const swiped = visible ? null : swipeExit(wrapper, panelRef.current ?? wrapper)

                cancelAnimations(wrapper)

                if (!visible) {
                    setEntered(false)
                }

                if (prefersReducedMotion() || (visible && quiet.current)) {
                    quiet.current = false
                    setEntered(visible)

                    if (visible) {
                        modal.afterEnter()
                    }

                    return visible ? undefined : afterModalsAbove(modal)
                }

                const { keyframes, duration, easing } =
                    swiped ??
                    motion(
                        panelRef.current ?? wrapper,
                        configRef.current.slideover || sheetRef.current,
                        sheetRef.current ? 'bottom' : configRef.current.position,
                        visible,
                        modal.getParentModal() !== null,
                    )
                const animation = animate(wrapper, keyframes, { duration, easing, fill: visible ? 'none' : 'forwards' })

                if (!visible) {
                    return Promise.all([untilHidden(wrapper, animation), afterModalsAbove(modal)])
                }

                return animation.then(() => {
                    if (modal.isOpen) {
                        setEntered(true)
                        modal.afterEnter()
                    }
                })
            },
        }),
    )

    if (view.state === 'open' && !controller.isOpen) {
        blockingRef.current = config.blocking
    }

    const blocking = blockingRef.current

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
        const stopSwipe = createSwipe({
            modal,
            panel: panelRef.current!,
            wrapper: wrapperRef.current!,
            edge: () => swipeEdge(configRef.current, sheetRef.current),
            options: () => configRef.current,
        })

        return () => {
            untrackPanel()
            stopSwipe()
            controller.cleanup()
        }
    }, [])

    useLayoutEffect(() => {
        if (ready && panelRef.current && modal.isOpen) {
            focusInitialElement(panelRef.current, configRef.current.initialFocus)
        }
    }, [ready])

    useLayoutEffect(() => {
        if (!blocking) {
            return
        }

        blockingModals.add(modal)
        stack.notify()

        return () => {
            blockingModals.delete(modal)
            stack.notify()
        }
    }, [blocking])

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

        returnsFocus.current = blocking || Boolean(dialogRef.current?.contains(document.activeElement))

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

    const { slideover } = config
    const type = slideover ? 'slideover' : 'modal'
    const Element = controller.native ? 'dialog' : 'div'
    const inside = config.scroll === 'inside'
    const spans = slideover || sheet
    const position = sheet ? 'bottom' : config.position
    // A slideover at the top or bottom spans the width of the screen, and takes its height from its content
    const vertical = spans && (position === 'top' || position === 'bottom')
    const fullscreen: Partial<FullscreenClasses> =
        (config.fullscreen ? fullscreenClasses.always : config.fullscreenBelow ? fullscreenClasses[config.fullscreenBelow] : null) ?? {}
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
                className={cx(
                    slideover
                        ? 'im-slideover-container fixed inset-0 overflow-x-hidden overflow-y-auto'
                        : cx('im-modal-container fixed inset-0 overflow-y-auto', !sheet && 'p-4'),
                    fullscreen.container,
                )}
            >
                <div
                    className={cx(
                        `im-${type}-positioner flex`,
                        inside || sheet ? 'h-full' : 'min-h-full',
                        spans
                            ? (slideoverPositionClasses[position] ?? slideoverPositionClasses.right)
                            : cx('justify-center', modalPositionClasses[position] ?? 'items-center'),
                    )}
                >
                    <div
                        ref={wrapperRef}
                        className={cx(
                            `im-${type}-wrapper`,
                            spans ? (vertical ? 'flex w-full' : 'flex w-3/4') : 'w-full',
                            inside && !spans && 'flex max-h-full flex-col',
                            sheet ? sheetClasses.wrapper : inside && vertical && 'max-h-(--iui-modal-slideover-max-height)',
                            !vertical && (maxWidthClasses[config.maxWidth] ?? maxWidthClasses[slideover ? 'sm' : 'lg']),
                            fullscreen.wrapper,
                            !blocking && 'pointer-events-auto',
                        )}
                    >
                        <div
                            ref={panelRef}
                            tabIndex={-1}
                            className={cn(
                                `im-${type}-content relative outline-none`,
                                spans && 'w-full',
                                hasParts ? 'flex min-h-0 flex-col gap-4' : sheet && 'overflow-y-auto',
                                panelClasses[type],
                                fullscreen.panel,
                                sheet && sheetClasses.panel,
                                config.partClasses.panel,
                            )}
                            data-position={position}
                            data-sheet={sheet ? '' : undefined}
                            data-state={view.isOpen ? 'open' : 'closed'}
                            data-stack={config.stack}
                            data-inertiaui-modal-entered={entered}
                        >
                            {sheet && config.swipeToClose && <div className={cn(sheetClasses.handle, config.partClasses.sheetHandle)} aria-hidden="true" />}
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
                                        <div
                                            className={cn(
                                                `im-${type}-body`,
                                                (inside || sheet) && '-m-1 min-h-0 flex-auto overflow-y-auto p-1',
                                                config.partClasses.body,
                                            )}
                                        >
                                            {children}
                                        </div>
                                    )}
                                    {footer && <ModalFooter className="shrink-0">{footer}</ModalFooter>}
                                </>
                            )}
                            {ready && config.closeButton && (
                                <CloseButton className={config.partClasses.closeButton} onClick={() => modal.close('close-button')} />
                            )}
                        </div>
                    </div>
                </div>
            </div>
            <div ref={setPortalContainer} className="im-modal-portal" />
        </Element>,
        portalTarget(config.portal),
    )
}

function CloseButton({ className, onClick }: { className?: string | null; onClick: () => void }) {
    return (
        <button
            type="button"
            className={cn(
                'im-close-button text-iui-modal-close hover:text-iui-modal-close-hover focus-visible:ring-iui-modal-ring focus-visible:ring-offset-iui-modal-ring-offset absolute top-4 right-4 rounded-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden',
                className,
            )}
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
