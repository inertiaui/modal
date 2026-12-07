export interface Motion {
    keyframes: Keyframe[];
    duration: number;
    easing: string;
}
/**
 * The keyframes, duration, and easing of a modal or slideover moving in or
 * out: the modal fades and zooms from 0.95, and the slideover slides in from
 * its side. The duration and easing come from the motion tokens of the theme
 * on the panel, with the defaults of the theme when they're missing.
 *
 * A modal that opens or closes above another open modal moves with the stack
 * instead, in step with the modal beneath as it takes its stacked look and
 * back: it rises into place and turns opaque early, and it fades out early as
 * it leaves, so the panels don't show through each other.
 */
export declare function motion(panel: Element, slideover: boolean, position: string, show: boolean, stacked?: boolean): Motion;
export interface SwipeRelease {
    /** The edge the panel closes toward. */
    edge: string;
    /** How far the user dragged the panel toward its edge, in pixels. */
    offset: number;
    /** The size of the panel toward its edge, in pixels. */
    size: number;
    /** How fast it moved toward its edge as the user let go, in pixels per millisecond. */
    speed: number;
}
/**
 * How a swiped panel moves on once the user lets go: back into place, or out
 * past its edge when the swipe closes it. It eases out with the easing of the
 * stack, so it starts as fast as it moves. Leaving, it takes as long as it
 * needs to keep the speed of the swipe, at most the leave duration of a
 * slideover.
 */
export declare function swipeMotion(panel: Element, { edge, offset, size, speed }: SwipeRelease, show: boolean): Motion;
/**
 * The transform that moves a panel toward its edge, by pixels or a share of its size.
 */
export declare function towardEdge(edge: string, distance: number | `${number}%`): string;
/**
 * The keyframes, duration, and easing of the backdrop fading in or out. It
 * fades out from where it is, such as from where a swipe faded it to.
 */
export declare function backdropMotion(backdrop: Element, show: boolean): Motion;
/**
 * Resolve once the leaving element can't be seen anymore, or its motion
 * finished. A modal that leaves above another fades out early, and its
 * dialog shouldn't keep the modal beneath inert for the rest of the motion.
 */
export declare function untilHidden(element: Element, finished: Promise<unknown>): Promise<unknown>;
