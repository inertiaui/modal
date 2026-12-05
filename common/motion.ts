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

/**
 * The keyframes, duration, and easing of the backdrop fading in or out.
 */
export function backdropMotion(backdrop: Element, show: boolean): Motion {
    return {
        keyframes: show ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
        duration: durationToken(getComputedStyle(backdrop), '--iui-modal-backdrop-duration', 150),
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
