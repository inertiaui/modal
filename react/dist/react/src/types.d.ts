import { ReactNode, SyntheticEvent } from 'react';
import { ClosePreventedEvent, CloseOptions, CloseReason, Modal, ModalBreakpoint, ModalCloseEvent, ModalPartClasses, ModalProps, ModalRole, ModalScroll, ReloadOnCloseOptions, ReloadOptions, StackStyle } from '../../common';
/**
 * The options of a modal after combining the visit's config, the component's
 * props, and the config defaults for its type.
 */
export interface ResolvedModalConfig {
    slideover: boolean;
    closeButton: boolean;
    closeExplicitly: boolean;
    closeOnClickOutside: boolean;
    closeOnEscape: boolean;
    initialFocus: string | HTMLElement | null;
    finalFocus: string | HTMLElement | null;
    blocking: boolean;
    maxWidth: string;
    partClasses: ModalPartClasses;
    position: string;
    portal: string | HTMLElement;
    stack: StackStyle;
    role: ModalRole;
    scroll: ModalScroll;
    fullscreen: boolean;
    fullscreenBelow: ModalBreakpoint | false;
    swipeToClose: boolean;
    sheetBelow: ModalBreakpoint | false;
    reloadOnClose: boolean | 'all' | ReloadOnCloseOptions;
}
/**
 * A modal as its components see it, from useModal(), the modalContext render
 * prop, and the ref of HeadlessModal and Modal: the modal in the stack, with
 * its config resolved from the visit, the component's props, and the defaults.
 */
export type ModalContext = Omit<Modal, 'config'> & {
    readonly config: ResolvedModalConfig;
};
export interface HeadlessModalRenderProps {
    /** The props of the page modal, or of the local modal as passed to visitModal(). */
    props: Record<string, unknown>;
    id: string;
    index: number;
    isOpen: boolean;
    onTopOfStack: boolean;
    shouldRender: boolean;
    /** True while an instant modal waits for its page. */
    loading: boolean;
    close: (reason?: CloseReason | SyntheticEvent, options?: CloseOptions) => Promise<boolean>;
    /** Close the modal with a result for the opener. */
    resolve: (result?: unknown, options?: Omit<CloseOptions, 'result'>) => Promise<boolean>;
    /** Call once a custom enter transition finished, which calls onAfterEnter. The styled Modal calls it itself. */
    afterEnter: () => void;
    afterLeave: () => void;
    setOpen: (open: boolean) => void;
    reload: (options?: ReloadOptions) => Promise<void>;
    emit: (event: string, ...args: unknown[]) => void;
    getParentModal: () => Modal | null;
    getChildModal: () => Modal | null;
    config: ResolvedModalConfig;
    modalContext: ModalContext;
    /** The id for the element that names the dialog, for its aria-labelledby. */
    titleId: string;
    /** The id for the element that describes the dialog, for its aria-describedby. */
    descriptionId: string;
    /** Each of the modal's props as well, unless the render props above have one of the same name. */
    [prop: string]: unknown;
}
export interface HeadlessModalProps extends ModalProps {
    /** Declare a local modal, opened with visitModal('#name') or a ModalLink to #name. */
    name?: string;
    children?: ReactNode | ((props: HeadlessModalRenderProps) => ReactNode);
    /** Keeps the content of a local modal mounted, and hidden, while it's closed. */
    keepMounted?: boolean;
    onSuccess?: () => void;
    onClose?: (event: ModalCloseEvent) => void;
    onFocus?: () => void;
    onBlur?: () => void;
    /** The modal finished its enter transition. */
    onAfterEnter?: () => void;
    onAfterLeave?: () => void;
    /** Escape or a click outside didn't close the modal. */
    onClosePrevented?: (event: ClosePreventedEvent) => void;
    /** Listeners for events the modal emits, such as onUserUpdated for 'user-updated'. */
    [listener: `on${string}`]: unknown;
}
export interface StyledModalProps extends HeadlessModalProps {
    /** The title in the header, which names the dialog. */
    title?: ReactNode;
    /** The description beneath the title, which describes the dialog. */
    description?: ReactNode;
    /** Content for the header, which stays in view while the body scrolls. */
    header?: ReactNode | ((props: HeadlessModalRenderProps) => ReactNode);
    /** Content for the footer, such as the buttons of a form, which stays in view while the body scrolls. */
    footer?: ReactNode | ((props: HeadlessModalRenderProps) => ReactNode);
}
/**
 * What a ref on HeadlessModal or Modal points to: the modal it renders.
 */
export interface ModalRef {
    readonly id: string | undefined;
    readonly index: number | undefined;
    readonly isOpen: boolean | undefined;
    readonly onTopOfStack: boolean | undefined;
    readonly shouldRender: boolean | undefined;
    readonly config: ResolvedModalConfig | undefined;
    readonly modalContext: ModalContext | null;
    close: (reason?: CloseReason | SyntheticEvent, options?: CloseOptions) => Promise<boolean> | undefined;
    resolve: (result?: unknown, options?: Omit<CloseOptions, 'result'>) => Promise<boolean> | undefined;
    afterLeave: () => void;
    setOpen: (open: boolean) => void;
    reload: (options?: ReloadOptions) => Promise<void> | undefined;
    emit: (event: string, ...args: unknown[]) => void;
    getParentModal: () => Modal | null | undefined;
    getChildModal: () => Modal | null | undefined;
}
