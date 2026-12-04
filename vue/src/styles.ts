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
}

export function maxWidthClass(maxWidth: string, fallback: string): string {
    return maxWidthClasses[maxWidth] ?? maxWidthClasses[fallback]
}

const modalPositions: Record<string, string> = {
    top: 'justify-center items-start',
    center: 'justify-center items-center',
    bottom: 'justify-center items-end',
}

const slideoverPositions: Record<string, string> = {
    left: 'justify-start',
    right: 'justify-end',
}

export function positionClass(slideover: boolean, position: string): string {
    return slideover ? (slideoverPositions[position] ?? slideoverPositions.right) : (modalPositions[position] ?? modalPositions.center)
}

/**
 * The keyframes, duration, and easing of a modal or slideover moving in or out:
 * the modal fades and zooms from 0.95, and the slideover slides in from its side.
 */
export function motion(slideover: boolean, fromStart: boolean, show: boolean): { keyframes: Keyframe[]; duration: number; easing: string } {
    const hidden = slideover ? { transform: `translateX(${fromStart ? '-100%' : '100%'})` } : { opacity: 0, transform: 'scale(0.95)' }
    const shown = slideover ? { transform: 'translateX(0)' } : { opacity: 1, transform: 'scale(1)' }

    return {
        keyframes: show ? [hidden, shown] : [shown, hidden],
        duration: slideover ? (show ? 500 : 300) : 200,
        easing: slideover ? 'ease-in-out' : 'ease',
    }
}
