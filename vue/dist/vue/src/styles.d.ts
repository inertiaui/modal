export declare function maxWidthClass(maxWidth: string, fallback: string): string;
export declare function positionClass(slideover: boolean, position: string): string;
/**
 * The keyframes, duration, and easing of a modal or slideover moving in or out:
 * the modal fades and zooms from 0.95, and the slideover slides in from its side.
 */
export declare function motion(slideover: boolean, fromStart: boolean, show: boolean): {
    keyframes: Keyframe[];
    duration: number;
    easing: string;
};
