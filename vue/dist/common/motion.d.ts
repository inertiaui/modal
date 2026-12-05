export interface Motion {
    keyframes: Keyframe[];
    duration: number;
    easing: string;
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
export declare function motion(panel: Element, slideover: boolean, position: string, show: boolean, stacked?: boolean): Motion;
/**
 * The keyframes, duration, and easing of the backdrop fading in or out.
 */
export declare function backdropMotion(backdrop: Element, show: boolean): Motion;
