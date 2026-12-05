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
 */
export declare function motion(panel: Element, slideover: boolean, position: string, show: boolean): Motion;
/**
 * The keyframes, duration, and easing of the backdrop fading in or out.
 */
export declare function backdropMotion(backdrop: Element, show: boolean): Motion;
