/**
 * The max-width classes of each size, written out in full so Tailwind finds them.
 * Narrower screens get the full width, minus the padding around a modal.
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

export function maxWidthClass(maxWidth: string, fallback: string): string {
    return maxWidthClasses[maxWidth] ?? maxWidthClasses[fallback]
}

const modalPositions: Record<string, string> = {
    top: 'justify-center items-start',
    center: 'justify-center items-center',
    bottom: 'justify-center items-end',
}

// The positioner clips a slideover while it slides in, without becoming a scroll container itself.
// So the panel adds no scrollbar and nothing to scroll, which focus would otherwise scroll in Safari.
const slideoverPositions: Record<string, string> = {
    left: 'justify-start overflow-clip',
    right: 'justify-end overflow-clip',
    top: 'items-start overflow-clip',
    bottom: 'items-end overflow-clip',
}

export function positionClass(slideover: boolean, position: string): string {
    return slideover ? (slideoverPositions[position] ?? slideoverPositions.right) : (modalPositions[position] ?? modalPositions.center)
}

/**
 * Whether the slideover comes in from the top or bottom, spanning the width of the screen.
 */
export function isVertical(position: string): boolean {
    return position === 'top' || position === 'bottom'
}

export interface FullscreenClasses {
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

export function fullscreenClass(fullscreen: boolean, below: string | false): FullscreenClasses {
    return (fullscreen ? fullscreenClasses.always : below ? fullscreenClasses[below] : null) ?? { container: '', wrapper: '', panel: '' }
}
