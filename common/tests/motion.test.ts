import { afterEach, describe, expect, it } from 'vitest'

import { backdropMotion, motion, swipeMotion } from '../motion'

const element = (css = '') => {
    const style = document.createElement('style')
    style.textContent = `.panel { ${css} }`
    document.head.append(style)

    const panel = document.createElement('div')
    panel.className = 'panel'
    document.body.append(panel)

    return panel
}

describe('motion', () => {
    afterEach(() => {
        document.head.innerHTML = ''
        document.body.innerHTML = ''
    })

    it('takes the durations and easing of the starter kits without the tokens', () => {
        const panel = element()

        expect(motion(panel, false, 'center', true)).toEqual({
            keyframes: [
                { opacity: 0, transform: 'scale(0.95)' },
                { opacity: 1, transform: 'scale(1)' },
            ],
            duration: 200,
            easing: 'ease',
        })
        expect([motion(panel, true, 'right', true), motion(panel, true, 'right', false)].map(({ duration, easing }) => [duration, easing])).toEqual([
            [500, 'ease-in-out'],
            [300, 'ease-in-out'],
        ])
        expect(backdropMotion(panel, true).duration).toBe(150)
    })

    it('reads the durations and easing from the tokens, in milliseconds or seconds', () => {
        const panel = element(`
            --iui-modal-duration: 0.35s;
            --iui-modal-easing: linear;
            --iui-modal-slideover-duration-in: 700ms;
            --iui-modal-slideover-duration-out: .1s;
            --iui-modal-slideover-easing: cubic-bezier(0.32, 0.72, 0, 1);
            --iui-modal-backdrop-duration: 0ms;
        `)

        expect([motion(panel, false, 'center', false).duration, motion(panel, false, 'center', false).easing]).toEqual([350, 'linear'])
        expect([motion(panel, true, 'left', true).duration, motion(panel, true, 'left', false).duration]).toEqual([700, 100])
        expect(motion(panel, true, 'left', true).easing).toBe('cubic-bezier(0.32, 0.72, 0, 1)')
        expect(backdropMotion(panel, false).duration).toBe(0)
    })

    it('slides a slideover in from its side, and out to it', () => {
        const panel = element()
        const from = (position: string) => motion(panel, true, position, true).keyframes

        expect(from('left')).toEqual([{ transform: 'translateX(-100%)' }, { transform: 'translateX(0)' }])
        expect(from('right')).toEqual([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }])
        expect(from('top')).toEqual([{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }])
        expect(from('bottom')).toEqual([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }])
        expect(motion(panel, true, 'bottom', false).keyframes).toEqual([{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }])
    })

    it('moves a modal above another with the stack, opaque for most of the way in and out', () => {
        const panel = element()
        const opacityAt = (keyframes: Keyframe[], offset: number) => keyframes.find((keyframe) => keyframe.offset === offset)?.opacity

        const opening = motion(panel, false, 'center', true, true)
        const closing = motion(panel, false, 'center', false, true)

        expect([opening.duration, opening.easing]).toEqual([400, 'cubic-bezier(0.32, 0.72, 0, 1)'])
        expect(opening.keyframes[0]).toEqual({ opacity: 0, transform: 'translateY(1rem) scale(0.97)' })
        expect(opacityAt(opening.keyframes, 0.3)).toBe(1)
        expect(opacityAt(closing.keyframes, 0.35)).toBe(0)
        expect(motion(panel, false, 'top', true, true).keyframes[0]).toEqual({ opacity: 0, transform: 'translateY(-1rem) scale(0.97)' })

        // A slideover slides from its side, also above another modal
        expect(motion(panel, true, 'right', true, true).keyframes).toEqual(motion(panel, true, 'right', true).keyframes)

        const tokens = element('--iui-modal-stack-duration: 250ms; --iui-modal-stack-easing: linear;')
        expect([motion(tokens, false, 'center', true, true).duration, motion(tokens, false, 'center', true, true).easing]).toEqual([250, 'linear'])
    })

    it('moves a swiped panel on from where the user let go, keeping the speed of a swipe that closes it', () => {
        const panel = element()
        const easing = 'cubic-bezier(0.32, 0.72, 0, 1)'

        expect(swipeMotion(panel, { edge: 'bottom', offset: 120, size: 600, speed: 2 }, true)).toEqual({
            keyframes: [{ transform: 'translateY(120px)' }, { transform: 'translateY(0px)' }],
            duration: 300,
            easing,
        })

        // 300 pixels to go at 4.5 pixels per millisecond, with an easing that starts at 2.25 times its average speed
        expect(swipeMotion(panel, { edge: 'left', offset: 100, size: 400, speed: 4.5 }, false)).toEqual({
            keyframes: [{ transform: 'translateX(-100px)' }, { transform: 'translateX(-100%)' }],
            duration: 150,
            easing,
        })
        expect(swipeMotion(panel, { edge: 'top', offset: 100, size: 400, speed: 0.5 }, false).duration).toBe(300)
        expect(swipeMotion(panel, { edge: 'right', offset: 390, size: 400, speed: 8 }, false).duration).toBe(100)

        const tokens = element('--iui-modal-slideover-duration-out: 200ms; --iui-modal-stack-easing: linear;')
        expect([
            swipeMotion(tokens, { edge: 'right', offset: 10, size: 400, speed: 0 }, false).duration,
            swipeMotion(tokens, { edge: 'right', offset: 10, size: 400, speed: 0 }, false).easing,
        ]).toEqual([200, 'linear'])
    })

    it('fades the backdrop out from where it is', () => {
        const backdrop = element('opacity: 0.4;')

        expect(backdropMotion(backdrop, false).keyframes).toEqual([{ opacity: 0.4 }, { opacity: 0 }])
        expect(backdropMotion(backdrop, true).keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }])
    })
})
