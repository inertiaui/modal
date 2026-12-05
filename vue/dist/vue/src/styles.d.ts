export declare function maxWidthClass(maxWidth: string, fallback: string): string;
export declare function positionClass(slideover: boolean, position: string): string;
/**
 * Whether the slideover comes in from the top or bottom, spanning the width of the screen.
 */
export declare function isVertical(position: string): boolean;
export interface FullscreenClasses {
    container: string;
    wrapper: string;
    panel: string;
}
export declare function fullscreenClass(fullscreen: boolean, below: string | false): FullscreenClasses;
