import { animate, cancelAnimations, prefersReducedMotion } from '@inertiaui/vanilla'
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactElement, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { getConfig, stack } from '../../common'
import { backdropMotion } from '../../common/motion'
import AlertDialog from './AlertDialog'
import { blockingModals, portalTarget } from './ModalDialog'
import ModalLoading from './ModalLoading'
import { renderModalRoot, type ModalRootDefaults, type ModalRootProps } from './root'
import Skeleton from './Skeleton'

export type { ModalRootProps } from './root'

const defaults: ModalRootDefaults = { alertDialog: AlertDialog, loading: ModalLoading, skeleton: Skeleton, backdrop: Backdrop }

/**
 * Set up modals for Inertia's App: render the modal stack inside it, and the
 * skeleton for a modal page that renders as the main page. Wrap the App
 * element of a custom setup in it, or pass withModal to createInertiaApp's
 * withApp option.
 */
export function ModalRoot(props: ModalRootProps): ReactElement {
    return renderModalRoot(props, defaults)
}

/**
 * Set up modals for the App element of createInertiaApp(), as its withApp option.
 */
export function withModal(app: ReactElement): ReactElement {
    return <ModalRoot>{app}</ModalRoot>
}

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
