import type { ConfirmCallback, ModalBreakpoint, ModalRole, ModalScroll, ProgressOption, StackStyle } from './types'

export interface ModalTypeConfig {
    closeButton: boolean
    closeExplicitly: boolean
    closeOnClickOutside: boolean
    closeOnEscape: boolean
    maxWidth: string
    paddingClasses: string
    panelClasses: string
    position: string
    scroll: ModalScroll
    fullscreen: boolean
    fullscreenBelow: ModalBreakpoint | false
    swipeToClose: boolean
    sheetBelow: ModalBreakpoint | false
}

export interface ModalConfig {
    type: 'modal' | 'slideover'
    navigate: boolean
    useNativeDialog: boolean
    progress: ProgressOption
    portal: string | HTMLElement
    skeleton: unknown
    /** The component an instant modal renders while it loads, with a Modal or HeadlessModal at its root. */
    loading: unknown
    /** Asks whether to discard the unsaved changes of a guarded modal. Defaults to the styled confirm dialog. */
    confirm: ConfirmCallback
    stack: StackStyle
    role: ModalRole
    /** The text screen readers announce for the close button. */
    closeLabel: string
    /** The text of the confirm button of confirm(). */
    confirmText: string
    /** The text of the cancel button of confirm(). */
    cancelText: string
    /** The text of the button of alert(). */
    okText: string
    modal: ModalTypeConfig
    slideover: ModalTypeConfig
}

/**
 * What the confirm option asks with by default. The adapter's ModalRoot sets
 * it to the styled confirm dialog, and the browser's own dialog asks before.
 */
export const configHooks = {
    confirm: ((message) => window.confirm(message)) as ConfirmCallback,
}

const defaultConfig = (): ModalConfig => ({
    type: 'modal',
    navigate: false,
    useNativeDialog: true,
    progress: { delay: 250 },
    portal: 'body',
    skeleton: null,
    loading: null,
    confirm: (message, context) => configHooks.confirm(message, context),
    stack: 'cascade',
    role: 'dialog',
    closeLabel: 'Close',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    okText: 'OK',
    modal: {
        closeButton: true,
        closeExplicitly: false,
        closeOnClickOutside: true,
        closeOnEscape: true,
        maxWidth: 'lg',
        paddingClasses: 'p-iui-modal-padding',
        panelClasses: 'rounded-iui-modal border border-iui-modal-border bg-iui-modal-surface text-iui-modal-foreground shadow-iui-modal',
        position: 'center',
        scroll: 'outside',
        fullscreen: false,
        fullscreenBelow: false,
        swipeToClose: true,
        sheetBelow: false,
    },
    slideover: {
        closeButton: true,
        closeExplicitly: false,
        closeOnClickOutside: true,
        closeOnEscape: true,
        maxWidth: 'sm',
        paddingClasses: 'p-iui-modal-slideover-padding',
        panelClasses:
            'min-h-full border-iui-modal-border bg-iui-modal-surface text-iui-modal-foreground shadow-iui-modal data-[position=left]:border-r data-[position=right]:border-l data-[position=top]:border-b data-[position=bottom]:border-t',
        position: 'right',
        scroll: 'inside',
        fullscreen: false,
        fullscreenBelow: false,
        swipeToClose: true,
        sheetBelow: false,
    },
})

let config: ModalConfig = defaultConfig()

export function resetConfig(): void {
    config = defaultConfig()
}

/**
 * Set one option with a dot notation key, or merge an object of options into the defaults.
 */
export function putConfig(
    key: string | Partial<Omit<ModalConfig, 'modal' | 'slideover'> & { modal: Partial<ModalTypeConfig>; slideover: Partial<ModalTypeConfig> }>,
    value?: unknown,
): void {
    if (typeof key === 'object') {
        const defaults = defaultConfig()

        config = {
            ...defaults,
            ...key,
            modal: { ...defaults.modal, ...key.modal },
            slideover: { ...defaults.slideover, ...key.slideover },
        } as ModalConfig

        return
    }

    const keys = key.split('.')
    let target = config as unknown as Record<string, unknown>

    keys.slice(0, -1).forEach((segment) => {
        target = (target[segment] ??= {}) as Record<string, unknown>
    })

    target[keys[keys.length - 1]] = value
}

export function getConfig(key?: string): unknown {
    if (key === undefined) {
        return config
    }

    const value = key
        .split('.')
        .reduce<unknown>(
            (current, segment) => (current !== null && typeof current === 'object' ? (current as Record<string, unknown>)[segment] : undefined),
            config,
        )

    return value === undefined ? null : value
}

export function getConfigByType(slideover: boolean, key: keyof ModalTypeConfig): unknown {
    return getConfig(`${slideover ? 'slideover' : 'modal'}.${key}`)
}
