export interface Motion {
    keyframes: Keyframe[]
    duration: number
    easing: string
}

/**
 * The easing of the stack, which front-loads the motion and settles softly.
 */
const stackEasing = 'cubic-bezier(0.32, 0.72, 0, 1)'

/**
 * Where a slideover comes in from, by its position.
 */
const slideFrom: Record<string, [string, string]> = {
    left: ['translateX(-100%)', 'translateX(0)'],
    right: ['translateX(100%)', 'translateX(0)'],
    top: ['translateY(-100%)', 'translateY(0)'],
    bottom: ['translateY(100%)', 'translateY(0)'],
}

/**
 * The keyframes, duration, and easing of a modal or slideover moving in or
 * out: the modal fades and zooms from 0.95, and the slideover slides in from
 * its side. The duration and easing come from the motion tokens of the theme
 * on the panel, with the defaults of the starter kits when they're missing.
 *
 * A modal that opens or closes above another open modal moves with the stack
 * instead, in step with the modal beneath as it takes its stacked look and
 * back: it rises into place and turns opaque early, and it fades out early as
 * it leaves, so the panels don't show through each other.
 */
export function motion(panel: Element, slideover: boolean, position: string, show: boolean, stacked = false): Motion {
    const style = getComputedStyle(panel)

    if (stacked && !slideover) {
        const shown = 'translateY(0) scale(1)'
        const hidden = `translateY(${position === 'top' ? '-1rem' : '1rem'}) scale(0.97)`

        return {
            keyframes: show
                ? [
                      { opacity: 0, transform: hidden },
                      { opacity: 1, offset: 0.3 },
                      { opacity: 1, transform: shown },
                  ]
                : [
                      { opacity: 1, transform: shown },
                      { opacity: 0, offset: 0.35 },
                      { opacity: 0, transform: hidden },
                  ],
            duration: durationToken(style, '--iui-modal-stack-duration', 400),
            easing: style.getPropertyValue('--iui-modal-stack-easing').trim() || stackEasing,
        }
    }

    const [from, to] = slideFrom[position] ?? slideFrom.right
    const hidden = slideover ? { transform: from } : { opacity: 0, transform: 'scale(0.95)' }
    const shown = slideover ? { transform: to } : { opacity: 1, transform: 'scale(1)' }

    return {
        keyframes: show ? [hidden, shown] : [shown, hidden],
        duration: slideover
            ? durationToken(style, show ? '--iui-modal-slideover-duration-in' : '--iui-modal-slideover-duration-out', show ? 500 : 300)
            : durationToken(style, '--iui-modal-duration', 200),
        easing: style.getPropertyValue(slideover ? '--iui-modal-slideover-easing' : '--iui-modal-easing').trim() || (slideover ? 'ease-in-out' : 'ease'),
    }
}

export interface SwipeRelease {
    /** The edge the panel closes toward. */
    edge: string
    /** How far the user dragged the panel toward its edge, in pixels. */
    offset: number
    /** The size of the panel toward its edge, in pixels. */
    size: number
    /** How fast it moved toward its edge as the user let go, in pixels per millisecond. */
    speed: number
}

/**
 * How a swiped panel moves on once the user lets go: back into place, or out
 * past its edge when the swipe closes it. It eases out with the easing of the
 * stack, so it starts as fast as it moves. Leaving, it takes as long as it
 * needs to keep the speed of the swipe, at most the leave duration of a
 * slideover.
 */
export function swipeMotion(panel: Element, { edge, offset, size, speed }: SwipeRelease, show: boolean): Motion {
    const style = getComputedStyle(panel)
    const duration = durationToken(style, '--iui-modal-slideover-duration-out', 300)

    return {
        keyframes: [{ transform: towardEdge(edge, offset) }, { transform: towardEdge(edge, show ? 0 : '100%') }],
        // The stack easing starts at 2.25 times its average speed
        duration: show || speed <= 0 ? duration : Math.round(Math.min(duration, Math.max(100, (2.25 * (size - offset)) / speed))),
        easing: style.getPropertyValue('--iui-modal-stack-easing').trim() || stackEasing,
    }
}

/**
 * The transform that moves a panel toward its edge, by pixels or a share of its size.
 */
export function towardEdge(edge: string, distance: number | `${number}%`): string {
    const axis = edge === 'left' || edge === 'right' ? 'X' : 'Y'
    const sign = edge === 'left' || edge === 'top' ? -1 : 1

    return `translate${axis}(${typeof distance === 'number' ? `${sign * distance}px` : `${sign * parseFloat(distance)}%`})`
}

/**
 * The keyframes, duration, and easing of the backdrop fading in or out. It
 * fades out from where it is, such as from where a swipe faded it to.
 */
export function backdropMotion(backdrop: Element, show: boolean): Motion {
    const style = getComputedStyle(backdrop)

    return {
        keyframes: show ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: Number(style.opacity || 1) }, { opacity: 0 }],
        duration: durationToken(style, '--iui-modal-backdrop-duration', 150),
        easing: 'ease',
    }
}

/**
 * A duration token in milliseconds, such as 200ms or 0.2s.
 */
function durationToken(style: CSSStyleDeclaration, name: string, fallback: number): number {
    const match = /^(\d*\.?\d+)(ms|s)$/.exec(style.getPropertyValue(name).trim())

    return match ? Number(match[1]) * (match[2] === 's' ? 1000 : 1) : fallback
}
