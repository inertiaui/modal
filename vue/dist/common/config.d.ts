import { ConfirmCallback, ModalBreakpoint, ModalPartClasses, ModalRole, ModalScroll, ProgressOption, ReloadOnCloseOptions, StackStyle } from './types';
export interface ModalTypeConfig {
    closeButton: boolean;
    closeExplicitly: boolean;
    closeOnClickOutside: boolean;
    closeOnEscape: boolean;
    maxWidth: string;
    /** Classes for the parts of the modal, which replace the defaults they conflict with. */
    partClasses: ModalPartClasses;
    position: string;
    scroll: ModalScroll;
    fullscreen: boolean;
    fullscreenBelow: ModalBreakpoint | false;
    swipeToClose: boolean;
    sheetBelow: ModalBreakpoint | false;
}
export interface ModalConfig {
    type: 'modal' | 'slideover';
    navigate: boolean;
    useNativeDialog: boolean;
    progress: ProgressOption;
    portal: string | HTMLElement;
    skeleton: unknown;
    /** The component an instant modal renders while it loads, with a Modal or HeadlessModal at its root. Without one in the headless entry, an instant modal opens once its page arrives. */
    loading: unknown;
    /** The component confirm() and alert() open, with a Modal or HeadlessModal at its root. Defaults to the styled alert dialog, or to the browser's own dialog in the headless entry. */
    alertDialog: unknown;
    /** Asks whether to discard the unsaved changes of a guarded modal. Defaults to confirm(). */
    confirm: ConfirmCallback;
    stack: StackStyle;
    role: ModalRole;
    /** Reload the modal beneath or the page once the user closes a modal, or only some of their props. */
    reloadOnClose: boolean | ReloadOnCloseOptions;
    /** The text screen readers announce for the close button. */
    closeLabel: string;
    /** The text of the confirm button of confirm(). */
    confirmText: string;
    /** The text of the cancel button of confirm(). */
    cancelText: string;
    /** The text of the button of alert(). */
    okText: string;
    modal: ModalTypeConfig;
    slideover: ModalTypeConfig;
}
/**
 * What the confirm option asks with by default. The adapter's ModalRoot sets
 * it to confirm(), and the browser's own dialog asks before.
 */
export declare const configHooks: {
    confirm: ConfirmCallback;
};
export declare function resetConfig(): void;
/**
 * Set one option with a dot notation key, or merge an object of options into the defaults.
 */
export declare function putConfig(key: string | Partial<Omit<ModalConfig, 'modal' | 'slideover'> & {
    modal: Partial<ModalTypeConfig>;
    slideover: Partial<ModalTypeConfig>;
}>, value?: unknown): void;
export declare function getConfig(key?: string): unknown;
export declare function getConfigByType(slideover: boolean, key: keyof ModalTypeConfig): unknown;
