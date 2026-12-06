import type { ModalBreakpoint } from './types'

/**
 * The classes of a modal or slideover that shows as a bottom sheet: as tall
 * as its content up to the max height token, with rounded top corners, a
 * border on its top edge only, and a grab handle. They're important where the
 * default panel classes of a modal set a radius and border on every side.
 */
export const sheetClasses = {
    wrapper: 'max-h-(--iui-modal-sheet-max-height)',
    panel: 'rounded-t-iui-modal rounded-b-none! border-x-0! border-b-0!',
    handle: 'im-sheet-handle pointer-events-none absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-iui-modal-muted-foreground/30',
}

/**
 * The widths of Tailwind's default breakpoints, which its max-* variants use.
 */
const breakpoints: Record<ModalBreakpoint, number> = {
    sm: 40,
    md: 48,
    lg: 64,
    xl: 80,
    '2xl': 96,
}

interface SheetOptions {
    sheetBelow: ModalBreakpoint | false
    fullscreen: boolean
    fullscreenBelow: ModalBreakpoint | false
}

/**
 * The media query of the screens on which the modal shows as a bottom sheet:
 * narrower than its sheetBelow breakpoint, and not so narrow that it fills
 * the screen. Fullscreen wins, as it's the larger of the two, so a modal that
 * fills the screen below md and shows as a sheet below lg is a sheet from md
 * to lg. Null when it never shows as a sheet.
 */
export function sheetQuery({ sheetBelow, fullscreen, fullscreenBelow }: SheetOptions): string | null {
    const below = sheetBelow ? breakpoints[sheetBelow] : 0
    const fills = fullscreenBelow ? breakpoints[fullscreenBelow] : 0

    if (fullscreen || fills >= below) {
        return null
    }

    return fills ? `(${fills}rem <= width < ${below}rem)` : `(width < ${below}rem)`
}
