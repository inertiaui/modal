import { Motion } from './motion';
import { Modal } from './stack';
export type SwipeEdge = 'left' | 'right' | 'top' | 'bottom';
export interface SwipeOptions {
    modal: Modal;
    /** The panel, which the swipe starts on. */
    panel: HTMLElement;
    /** The element that follows the pointer, which the enter and leave transitions animate. */
    wrapper: HTMLElement;
    /** The edge the panel closes toward, read as a press starts. Null when it can't be swiped. */
    edge: () => SwipeEdge | null;
    /** The options that may keep the modal open, read as the user lets go. */
    options: () => {
        closeExplicitly: boolean;
        closeOnEscape: boolean;
        closeOnClickOutside: boolean;
    };
}
/**
 * Let the user swipe the panel toward its edge with touch or a pen to close
 * it. The panel follows the pointer, the backdrop fades and the panels
 * beneath move back along with it, and letting go past a threshold, or with
 * a flick, closes the modal with the swipe reason, through its beforeClose
 * callbacks. Otherwise, or when closeExplicitly or a callback keeps it open,
 * the panel springs back. A mouse never swipes, so it keeps selecting text.
 *
 * A press turns into a swipe once it moves toward the edge, and the content
 * under it can't scroll that way. From then on, the swipe cancels the touch
 * moves, so the browser doesn't scroll. Returns a function that stops it.
 */
export declare function createSwipe({ modal, panel, wrapper, edge, options }: SwipeOptions): () => void;
/**
 * The edge a swipe closes a modal toward: the bottom of a sheet, or the edge
 * of a slideover. Null for a centered modal, or when swipeToClose is off.
 */
export declare function swipeEdge(config: {
    swipeToClose: boolean;
    slideover: boolean;
    position: string;
}, sheet: boolean): SwipeEdge | null;
/**
 * The motion of a panel that a swipe closed, from where the user let go out
 * past its edge, in place of its leave transition. It takes over the
 * transform the swipe left on the wrapper. Null when no swipe closed it.
 */
export declare function swipeExit(wrapper: HTMLElement, panel: Element): Motion | null;
