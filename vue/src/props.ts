import type { PropType } from 'vue'

import type { ModalBreakpoint, ModalPartClasses, ModalProps, ModalRole, ModalScroll, ReloadOnCloseOptions, StackStyle } from '../../common'

/**
 * The modal options that Modal, HeadlessModal, and ModalLink accept as props.
 * Each defaults to undefined, so an option that isn't passed falls back to
 * the next source instead of becoming false.
 */
export const modalOptionProps = {
    slideover: { type: Boolean, default: undefined },
    closeButton: { type: Boolean, default: undefined },
    closeExplicitly: { type: Boolean, default: undefined },
    closeOnClickOutside: { type: Boolean, default: undefined },
    closeOnEscape: { type: Boolean, default: undefined },
    initialFocus: { type: [String, Object] as PropType<string | HTMLElement | null>, default: undefined },
    finalFocus: { type: [String, Object] as PropType<string | HTMLElement | null>, default: undefined },
    blocking: { type: Boolean, default: undefined },
    maxWidth: { type: String, default: undefined },
    position: { type: String, default: undefined },
    partClasses: { type: Object as PropType<ModalPartClasses | null>, default: undefined },
    portal: { type: [String, Object] as PropType<string | HTMLElement | null>, default: undefined },
    stack: { type: String as PropType<StackStyle>, default: undefined },
    role: { type: String as PropType<ModalRole>, default: undefined },
    scroll: { type: String as PropType<ModalScroll>, default: undefined },
    fullscreen: { type: Boolean, default: undefined },
    fullscreenBelow: { type: [String, Boolean] as PropType<ModalBreakpoint | false>, default: undefined },
    swipeToClose: { type: Boolean, default: undefined },
    sheetBelow: { type: [String, Boolean] as PropType<ModalBreakpoint | false>, default: undefined },
    reloadOnClose: { type: [Boolean, String, Object] as PropType<boolean | 'all' | ReloadOnCloseOptions>, default: undefined },
} as const

/**
 * The modal options among the given props that were passed.
 */
export function modalOptions(props: Record<string, unknown>): ModalProps {
    return Object.fromEntries(Object.keys(modalOptionProps).flatMap((key) => (props[key] === undefined ? [] : [[key, props[key]]]))) as ModalProps
}
