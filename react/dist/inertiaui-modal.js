import { C as putConfig, S as getConfig, _ as dismiss, a as HeadlessModal, b as isLastBlockingModal, c as ModalContext, d as useModalStack, f as alert, g as visitModal, h as prefetch, i as InfiniteScroll, l as toModal, m as flushPrefetchedModals, n as renderModalRoot, o as Deferred, p as confirm, r as ModalLink, s as ModalConfigContext, t as WhenVisible, u as useModal, v as focusAfterLeave, w as resetConfig, x as stack, y as focusTarget } from "./runtime.js";
import { animate, cancelAnimations, createDialogController, createSwipeDismiss, observeMediaQuery, prefersReducedMotion, supportsWebAnimations } from "@inertiaui/vanilla";
import { forwardRef, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
import { extendTailwindMerge } from "tailwind-merge";
//#region ../common/classes.ts
var twMerge = /* @__PURE__ */ extendTailwindMerge({ extend: { theme: {
	radius: ["iui-modal"],
	shadow: ["iui-modal"],
	spacing: ["iui-modal-padding", "iui-modal-slideover-padding"]
} } });
/**
* Join the classes, where a later Tailwind utility replaces an earlier one it conflicts with.
*/
function cn(...classes) {
	return twMerge(classes.filter(Boolean).join(" "));
}
/**
* The look of the panel of a modal and a slideover.
*/
var panelClasses = {
	modal: "rounded-iui-modal border border-iui-modal-border bg-iui-modal-surface p-iui-modal-padding text-iui-modal-foreground shadow-iui-modal",
	slideover: "min-h-full border-iui-modal-border bg-iui-modal-surface p-iui-modal-slideover-padding text-iui-modal-foreground shadow-iui-modal data-[position=left]:border-r data-[position=right]:border-l data-[position=top]:border-b data-[position=bottom]:border-t"
};
var button = "im-alert-dialog-button inline-flex h-9 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium whitespace-nowrap shadow-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-iui-modal-ring focus-visible:ring-offset-2 focus-visible:ring-offset-iui-modal-ring-offset";
/**
* The buttons of the alert dialog, in the look of the shadcn/ui Button: the
* outline button cancels, and the default or destructive button confirms.
*/
var alertDialogClasses = {
	cancel: `im-alert-dialog-cancel ${button} border border-iui-modal-border bg-iui-modal-surface text-iui-modal-foreground hover:bg-iui-modal-foreground/5`,
	default: `im-alert-dialog-action ${button} bg-iui-modal-foreground text-iui-modal-surface hover:bg-iui-modal-foreground/90`,
	destructive: `im-alert-dialog-action ${button} bg-iui-modal-destructive text-white hover:bg-iui-modal-destructive/90`
};
//#endregion
//#region ../common/motion.ts
/**
* The easing of the stack, which front-loads the motion and settles softly.
*/
var stackEasing = "cubic-bezier(0.32, 0.72, 0, 1)";
/**
* Where a slideover comes in from, by its position.
*/
var slideFrom = {
	left: ["translateX(-100%)", "translateX(0)"],
	right: ["translateX(100%)", "translateX(0)"],
	top: ["translateY(-100%)", "translateY(0)"],
	bottom: ["translateY(100%)", "translateY(0)"]
};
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
function motion(panel, slideover, position, show, stacked = false) {
	const style = getComputedStyle(panel);
	if (stacked && !slideover) {
		const shown = "translateY(0) scale(1)";
		const hidden = `translateY(${position === "top" ? "-1rem" : "1rem"}) scale(0.97)`;
		return {
			keyframes: show ? [
				{
					opacity: 0,
					transform: hidden
				},
				{
					opacity: 1,
					offset: .3
				},
				{
					opacity: 1,
					transform: shown
				}
			] : [
				{
					opacity: 1,
					transform: shown
				},
				{
					opacity: 0,
					offset: .35
				},
				{
					opacity: 0,
					transform: hidden
				}
			],
			duration: durationToken(style, "--iui-modal-stack-duration", 400),
			easing: style.getPropertyValue("--iui-modal-stack-easing").trim() || stackEasing
		};
	}
	const [from, to] = slideFrom[position] ?? slideFrom.right;
	const hidden = slideover ? { transform: from } : {
		opacity: 0,
		transform: "scale(0.95)"
	};
	const shown = slideover ? { transform: to } : {
		opacity: 1,
		transform: "scale(1)"
	};
	return {
		keyframes: show ? [hidden, shown] : [shown, hidden],
		duration: slideover ? durationToken(style, show ? "--iui-modal-slideover-duration-in" : "--iui-modal-slideover-duration-out", show ? 300 : 200) : durationToken(style, "--iui-modal-duration", 200),
		easing: style.getPropertyValue(slideover ? "--iui-modal-slideover-easing" : "--iui-modal-easing").trim() || (slideover ? stackEasing : "ease")
	};
}
/**
* How a swiped panel moves on once the user lets go: back into place, or out
* past its edge when the swipe closes it. It eases out with the easing of the
* stack, so it starts as fast as it moves. Leaving, it takes as long as it
* needs to keep the speed of the swipe, at most the leave duration of a
* slideover.
*/
function swipeMotion(panel, { edge, offset, size, speed }, show) {
	const style = getComputedStyle(panel);
	const duration = durationToken(style, "--iui-modal-slideover-duration-out", 200);
	return {
		keyframes: [{ transform: towardEdge(edge, offset) }, { transform: towardEdge(edge, show ? 0 : "100%") }],
		duration: show || speed <= 0 ? duration : Math.round(Math.min(duration, Math.max(100, 2.25 * (size - offset) / speed))),
		easing: style.getPropertyValue("--iui-modal-stack-easing").trim() || stackEasing
	};
}
/**
* The transform that moves a panel toward its edge, by pixels or a share of its size.
*/
function towardEdge(edge, distance) {
	const axis = edge === "left" || edge === "right" ? "X" : "Y";
	const sign = edge === "left" || edge === "top" ? -1 : 1;
	return `translate${axis}(${typeof distance === "number" ? `${sign * distance}px` : `${sign * parseFloat(distance)}%`})`;
}
/**
* The keyframes, duration, and easing of the backdrop fading in or out. It
* fades out from where it is, such as from where a swipe faded it to.
*/
function backdropMotion(backdrop, show) {
	const style = getComputedStyle(backdrop);
	return {
		keyframes: show ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: Number(style.opacity || 1) }, { opacity: 0 }],
		duration: durationToken(style, "--iui-modal-backdrop-duration", 150),
		easing: "ease"
	};
}
/**
* Resolve once the leaving element can't be seen anymore, or its motion
* finished. A modal that leaves above another fades out early, and its
* dialog shouldn't keep the modal beneath inert for the rest of the motion.
*/
function untilHidden(element, finished) {
	let frame = 0;
	const hidden = new Promise((resolve) => {
		const check = () => {
			if (getComputedStyle(element).opacity === "0") resolve();
			else frame = requestAnimationFrame(check);
		};
		frame = requestAnimationFrame(check);
	});
	return Promise.race([finished, hidden]).finally(() => cancelAnimationFrame(frame));
}
/**
* A duration token in milliseconds, such as 200ms or 0.2s.
*/
function durationToken(style, name, fallback) {
	const match = /^(\d*\.?\d+)(ms|s)$/.exec(style.getPropertyValue(name).trim());
	return match ? Number(match[1]) * (match[2] === "s" ? 1e3 : 1) : fallback;
}
//#endregion
//#region ../common/sheet.ts
/**
* The classes of a modal or slideover that shows as a bottom sheet: as tall
* as its content up to the max height token, with rounded top corners, a
* border on its top edge only, and a grab handle. They're important where the
* default panel classes of a modal set a radius and border on every side.
*/
var sheetClasses = {
	wrapper: "max-h-(--iui-modal-sheet-max-height)",
	panel: "rounded-t-iui-modal rounded-b-none! border-x-0! border-b-0!",
	handle: "im-sheet-handle pointer-events-none absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-iui-modal-muted-foreground/30"
};
/**
* The widths of Tailwind's default breakpoints, which its max-* variants use.
*/
var breakpoints = {
	sm: 40,
	md: 48,
	lg: 64,
	xl: 80,
	"2xl": 96
};
/**
* The media query of the screens on which the modal shows as a bottom sheet:
* narrower than its sheetBelow breakpoint, and not so narrow that it fills
* the screen. Fullscreen wins, as it's the larger of the two, so a modal that
* fills the screen below md and shows as a sheet below lg is a sheet from md
* to lg. Null when it never shows as a sheet.
*/
function sheetQuery({ sheetBelow, fullscreen, fullscreenBelow }) {
	const below = sheetBelow ? breakpoints[sheetBelow] : 0;
	const fills = fullscreenBelow ? breakpoints[fullscreenBelow] : 0;
	if (fullscreen || fills >= below) return null;
	return fills ? `(${fills}rem <= width < ${below}rem)` : `(width < ${below}rem)`;
}
//#endregion
//#region ../common/stackLayout.ts
/**
* The panels the dialogs of the modals render. Each open modal beneath
* another gets data-stack-depth, the number of open modals above it, which
* the stack styles of the theme read. A cascading panel moves away from the
* edge its modal is anchored to, so its free edge shows past the panels in
* front of it: the top edge of a modal, the bottom edge of a modal at the
* top, and the inner edge of a slideover, which is the bottom edge of one at
* the top and the top edge of one at the bottom.
*/
var panels = /* @__PURE__ */ new Map();
/**
* How far the user swiped the panel of a modal toward its edge, from 0 to 1.
* The panels beneath move back toward where they'd be without it.
*/
var swipes = /* @__PURE__ */ new Map();
var frame = null;
var unsubscribe = null;
var resizeObserver = null;
/**
* Track the panel of a modal until the returned function is called.
*/
function trackPanel(modal, element, slideover) {
	panels.set(modal, {
		element,
		slideover
	});
	if (!unsubscribe) {
		unsubscribe = stack.subscribe(schedule);
		window.addEventListener("resize", schedule);
		resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null;
	}
	resizeObserver?.observe(element);
	schedule();
	return () => {
		if (panels.get(modal)?.element !== element) return;
		panels.delete(modal);
		resizeObserver?.unobserve(element);
		if (panels.size === 0) {
			unsubscribe?.();
			unsubscribe = null;
			window.removeEventListener("resize", schedule);
			resizeObserver?.disconnect();
			resizeObserver = null;
		}
	};
}
/**
* Set how far the panel of a modal is swiped toward its edge, from 0 to 1, and
* lay out the stack again. While it's above 0, the panels beneath follow it
* without their transitions.
*/
function setSwipeProgress(modal, progress) {
	if (progress > 0) swipes.set(modal, Math.min(progress, 1));
	else swipes.delete(modal);
	schedule();
}
/**
* Lay out the stack on the next frame, once the adapters rendered its changes.
*/
function schedule() {
	frame ??= requestAnimationFrame(layout);
}
function layout() {
	frame = null;
	const open = stack.modals.filter((modal) => modal.isOpen);
	const measured = open.map((modal) => {
		const panel = panels.get(modal);
		return panel ? {
			panel,
			edge: edgeOf(panel),
			spans: spansScreen(panel),
			rect: layoutRect(panel.element)
		} : null;
	});
	const swiped = swipes.get(open[open.length - 1]) ?? 0;
	measured.forEach((current, index) => {
		if (!current) return;
		const { element } = current.panel;
		const depth = open.length - 1 - index;
		const front = measured.slice(index + 1).map((above) => above && above.edge === current.edge && (above.spans || !current.spans) ? above.rect[current.edge] : null);
		const leading = current.edge === "top" || current.edge === "left";
		const own = current.rect[current.edge];
		const offsetFrom = (edges) => {
			const clear = edges.filter((edge) => edge !== null);
			return clear.length === 0 ? 0 : leading ? Math.max(0, own - Math.min(...clear)) : Math.max(0, Math.max(...clear) - own);
		};
		const beneathSwipe = depth > 0 && swiped > 0;
		const offset = beneathSwipe ? offsetFrom(front) * (1 - swiped) + offsetFrom(front.slice(0, -1)) * swiped : offsetFrom(front);
		if (depth > 0) element.dataset.stackDepth = String(depth);
		else delete element.dataset.stackDepth;
		element.style.setProperty("--iui-modal-stack-depth", String(beneathSwipe ? depth - swiped : depth));
		element.style.setProperty("--iui-modal-stack-offset", `${Math.round(offset)}px`);
		element.style.transition = beneathSwipe ? "none" : "";
	});
}
/**
* Whether the panel spans the screen, as a slideover or a bottom sheet does.
*/
function spansScreen({ element, slideover }) {
	return slideover || element.dataset.sheet !== void 0;
}
/**
* The free edge of a panel, opposite the edge of the screen a slideover is anchored to.
*/
var slideoverEdges = {
	left: "right",
	right: "left",
	top: "bottom",
	bottom: "top"
};
function edgeOf({ element, slideover }) {
	const position = element.dataset.position ?? "";
	if (slideover) return slideoverEdges[position] ?? "left";
	return position === "top" ? "bottom" : "top";
}
/**
* Where the element sits in the viewport, leaving out transforms, such as the
* entrance animation of the modal and the cascade itself. The offsets of the
* chain of offset parents add up to the position in the fixed container of
* the dialog, as a transformed ancestor becomes an offset parent too.
*/
function layoutRect(element) {
	let top = 0;
	let left = 0;
	let root = element;
	while (root.offsetParent instanceof HTMLElement) {
		top += root.offsetTop + root.offsetParent.clientTop;
		left += root.offsetLeft + root.offsetParent.clientLeft;
		root = root.offsetParent;
	}
	for (let ancestor = element.parentElement; ancestor && ancestor !== root.parentElement; ancestor = ancestor.parentElement) {
		top -= ancestor.scrollTop;
		left -= ancestor.scrollLeft;
	}
	const origin = root === element ? {
		top: 0,
		left: 0
	} : root.getBoundingClientRect();
	top += origin.top;
	left += origin.left;
	return {
		top,
		left,
		bottom: top + element.offsetHeight,
		right: left + element.offsetWidth
	};
}
//#endregion
//#region ../common/swipe.ts
var edges = [
	"left",
	"right",
	"top",
	"bottom"
];
/**
* Where the panels that a swipe closed were let go, until their leave transition takes over.
*/
var releases = /* @__PURE__ */ new WeakMap();
/**
* Let the user swipe the panel toward its edge with touch or a pen to close
* it. The panel follows the pointer, the backdrop fades and the panels
* beneath move back along with it, and letting go past a threshold, or with
* a flick, closes the modal with the swipe reason, through its beforeClose
* callbacks. Otherwise, or when closeExplicitly or a callback keeps it open,
* the panel springs back. A mouse never swipes, so it keeps selecting text,
* and the data-inertiaui-no-swipe attribute marks elements a swipe never
* starts on. Returns a function that stops it.
*/
function createSwipe({ modal, panel, wrapper, edge, options }) {
	/** The backdrop and its fade, which follows the swipe while this modal is the last one that blocks the page. */
	let fade = null;
	const swipe = createSwipeDismiss(panel, {
		edges: () => {
			const side = modal.isOpen && modal.onTopOfStack && modal.entered ? edge() : null;
			return side ? [side] : null;
		},
		pointerTypes: ["touch", "pen"],
		ignore: "[data-inertiaui-no-swipe]",
		size: (side) => side === "left" || side === "right" ? wrapper.offsetWidth : wrapper.offsetHeight,
		onStart() {
			if (!modal.isOpen) return false;
			panel.dataset.swiping = "";
			const backdrop = isLastBlockingModal(modal) ? panel.ownerDocument.querySelector(".im-backdrop[data-state=\"open\"]") : null;
			if (backdrop && supportsWebAnimations()) {
				fade = {
					backdrop,
					animation: backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
						duration: 1e3,
						fill: "both"
					})
				};
				fade.animation.pause();
			}
		},
		onMove({ edge, offset, size }) {
			if (!modal.isOpen) {
				swipe.cancel();
				return;
			}
			const progress = Math.min(offset / size, 1);
			wrapper.style.transform = towardEdge(edge, offset);
			setSwipeProgress(modal, progress);
			if (fade) fade.animation.currentTime = progress * 1e3;
		},
		onEnd({ edge, offset, size, velocity }, dismissed) {
			const release = {
				edge,
				offset,
				size,
				speed: velocity
			};
			delete panel.dataset.swiping;
			if (dismissed && modal.isOpen) close(release);
			else springBack(release);
		}
	});
	/**
	* Close the modal from where the user let go, or spring back when it stays open.
	*/
	function close(release) {
		releases.set(wrapper, release);
		dismiss(modal, "swipe", options(), panel);
		if (modal.state === "open") {
			releases.delete(wrapper);
			springBack(release);
			return;
		}
		fade = null;
		setSwipeProgress(modal, 0);
	}
	function springBack(release) {
		const current = fade;
		const opacity = current ? getComputedStyle(current.backdrop).opacity : "1";
		fade = null;
		wrapper.style.transform = "";
		current?.animation.cancel();
		setSwipeProgress(modal, 0);
		if (prefersReducedMotion() || !supportsWebAnimations()) return;
		const { keyframes, duration, easing } = swipeMotion(panel, release, true);
		wrapper.animate(keyframes, {
			duration,
			easing
		});
		current?.backdrop.animate([{ opacity }, { opacity: 1 }], {
			duration,
			easing
		});
	}
	return () => swipe.cleanup();
}
/**
* The edge a swipe closes a modal toward: the bottom of a sheet, or the edge
* of a slideover. Null for a centered modal, or when swipeToClose is off.
*/
function swipeEdge(config, sheet) {
	if (!config.swipeToClose || !sheet && !config.slideover) return null;
	return sheet ? "bottom" : edges.find((edge) => edge === config.position) ?? "right";
}
/**
* The motion of a panel that a swipe closed, from where the user let go out
* past its edge, in place of its leave transition. It takes over the
* transform the swipe left on the wrapper. Null when no swipe closed it.
*/
function swipeExit(wrapper, panel) {
	const release = releases.get(wrapper);
	if (!release) return null;
	releases.delete(wrapper);
	wrapper.style.transform = "";
	return swipeMotion(panel, release, false);
}
//#endregion
//#region src/ModalParts.tsx
/**
* Point the aria-labelledby or aria-describedby of the dialog to the element while it's mounted.
*/
function useReference(modal, key, id) {
	useLayoutEffect(() => {
		if (!modal || !id) return;
		modal[key] = id;
		stack.notify();
		return () => {
			if (modal[key] === id) {
				modal[key] = null;
				stack.notify();
			}
		};
	}, [modal, id]);
}
/**
* The title of the modal, in the look of the DialogTitle, AlertDialogTitle, or SheetTitle, which names the dialog.
*/
function ModalTitle({ className, ...props }) {
	const modal = useContext(ModalContext);
	const config = useContext(ModalConfigContext);
	const id = modal?.titleId;
	useReference(modal, "labelledBy", id);
	return /* @__PURE__ */ jsx("h2", {
		...props,
		id: id ?? props.id,
		className: cn(config?.slideover ? "im-slideover-title font-semibold" : config?.role === "alertdialog" ? "im-modal-title text-lg font-semibold" : "im-modal-title text-lg leading-none font-semibold", config?.partClasses.title, className)
	});
}
/**
* The description of the modal, in the look of the DialogDescription or SheetDescription, which describes the dialog.
*/
function ModalDescription({ className, ...props }) {
	const modal = useContext(ModalContext);
	const config = useContext(ModalConfigContext);
	const id = modal?.descriptionId;
	useReference(modal, "describedBy", id);
	return /* @__PURE__ */ jsx("p", {
		...props,
		id: id ?? props.id,
		className: cn(config?.slideover ? "im-slideover-description text-iui-modal-muted-foreground text-sm" : "im-modal-description text-iui-modal-muted-foreground text-sm", config?.partClasses.description, className)
	});
}
/**
* The header of the modal, in the look of the DialogHeader or SheetHeader.
*/
function ModalHeader({ className, ...props }) {
	const config = useContext(ModalConfigContext);
	return /* @__PURE__ */ jsx("div", {
		...props,
		className: cn(config?.slideover ? "im-slideover-header flex flex-col gap-1.5" : "im-modal-header flex flex-col gap-2 text-center sm:text-left", config?.partClasses.header, className)
	});
}
/**
* The footer of the modal, in the look of the DialogFooter or SheetFooter.
*/
function ModalFooter({ className, ...props }) {
	const config = useContext(ModalConfigContext);
	return /* @__PURE__ */ jsx("div", {
		...props,
		className: cn(config?.slideover ? "im-slideover-footer mt-auto flex flex-col gap-2" : "im-modal-footer flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", config?.partClasses.footer, className)
	});
}
//#endregion
//#region src/ModalDialog.tsx
/**
* The open modals whose dialog blocks the page, which share one backdrop.
*/
var blockingModals = /* @__PURE__ */ new Set();
/**
* The modals a dialog showed, so the dialog of an instant modal's page, which
* replaces its loading panel, shows without playing the entrance again.
*/
var shownModals = /* @__PURE__ */ new WeakSet();
/**
* Every width a modal or slideover takes, written out in full so Tailwind finds the classes.
*/
var maxWidthClasses = {
	sm: "sm:max-w-iui-modal-sm",
	md: "sm:max-w-iui-modal-md",
	lg: "sm:max-w-iui-modal-lg",
	xl: "sm:max-w-iui-modal-xl",
	"2xl": "sm:max-w-iui-modal-2xl",
	"3xl": "sm:max-w-iui-modal-3xl",
	"4xl": "sm:max-w-iui-modal-4xl",
	"5xl": "sm:max-w-iui-modal-5xl",
	"6xl": "sm:max-w-iui-modal-6xl",
	"7xl": "sm:max-w-iui-modal-7xl",
	full: "sm:max-w-iui-modal-full"
};
var modalPositionClasses = {
	top: "items-start",
	center: "items-center",
	bottom: "items-end"
};
var slideoverPositionClasses = {
	left: "justify-start overflow-clip",
	right: "justify-end overflow-clip",
	top: "items-start overflow-clip",
	bottom: "items-end overflow-clip"
};
/**
* The classes that make a modal fill the screen, always or below a breakpoint,
* written out in full so Tailwind finds them. They're important, so they win
* over the max width, the padding around a modal, and the panel classes. The
* wrapper stretches to the height of the screen, and the panel grows into it.
*/
var fullscreenClasses = {
	always: {
		container: "p-0!",
		wrapper: "flex w-full! max-w-none! max-h-none! flex-col self-stretch",
		panel: "grow rounded-none! border-0! shadow-none!"
	},
	sm: {
		container: "max-sm:p-0!",
		wrapper: "max-sm:flex max-sm:w-full! max-sm:max-w-none! max-sm:max-h-none! max-sm:flex-col max-sm:self-stretch",
		panel: "max-sm:grow max-sm:rounded-none! max-sm:border-0! max-sm:shadow-none!"
	},
	md: {
		container: "max-md:p-0!",
		wrapper: "max-md:flex max-md:w-full! max-md:max-w-none! max-md:max-h-none! max-md:flex-col max-md:self-stretch",
		panel: "max-md:grow max-md:rounded-none! max-md:border-0! max-md:shadow-none!"
	},
	lg: {
		container: "max-lg:p-0!",
		wrapper: "max-lg:flex max-lg:w-full! max-lg:max-w-none! max-lg:max-h-none! max-lg:flex-col max-lg:self-stretch",
		panel: "max-lg:grow max-lg:rounded-none! max-lg:border-0! max-lg:shadow-none!"
	},
	xl: {
		container: "max-xl:p-0!",
		wrapper: "max-xl:flex max-xl:w-full! max-xl:max-w-none! max-xl:max-h-none! max-xl:flex-col max-xl:self-stretch",
		panel: "max-xl:grow max-xl:rounded-none! max-xl:border-0! max-xl:shadow-none!"
	},
	"2xl": {
		container: "max-2xl:p-0!",
		wrapper: "max-2xl:flex max-2xl:w-full! max-2xl:max-w-none! max-2xl:max-h-none! max-2xl:flex-col max-2xl:self-stretch",
		panel: "max-2xl:grow max-2xl:rounded-none! max-2xl:border-0! max-2xl:shadow-none!"
	}
};
var focusableSelector = [
	"a[href]",
	"button:not([disabled])",
	"input:not([disabled]):not([type=\"hidden\"])",
	"select:not([disabled])",
	"textarea:not([disabled])",
	"[tabindex]:not([tabindex=\"-1\"])"
].join(", ");
function cx(...classes) {
	return classes.filter(Boolean).join(" ");
}
function portalTarget(portal) {
	return typeof portal === "string" ? document.querySelector(portal) ?? document.body : portal;
}
/**
* Focus the initialFocus element, or the panel's first control, unless focus
* is already inside, such as on an element with autoFocus. An element with
* the autofocus attribute wins.
*/
function focusInitialElement(panel, initialFocus) {
	focusTarget(initialFocus, panel)?.focus({ preventScroll: true });
	const active = panel.ownerDocument.activeElement;
	if (active !== panel && panel.contains(active)) return;
	(panel.querySelector("[autofocus]") ?? panel.querySelector(focusableSelector) ?? panel).focus({ preventScroll: true });
}
/**
* Determine if the node is inside an element with data-inertiaui-portal, such
* as a toast or a popover that renders into the dialog, outside the panel.
*/
function inPortal(node) {
	return Boolean((node instanceof Element ? node : node.parentElement)?.closest("[data-inertiaui-portal]"));
}
/**
* Resolve once the modals above this one finished closing, so the dialogs
* close top first and each returns focus to the dialog beneath it.
*/
function afterModalsAbove(modal) {
	return new Promise((resolve) => {
		let unsubscribe = () => {};
		const check = () => {
			if (!stack.modals.slice(stack.modals.indexOf(modal) + 1).some((above) => above.state === "closing")) {
				unsubscribe();
				resolve();
				return true;
			}
			return false;
		};
		if (!check()) unsubscribe = stack.subscribe(check);
	});
}
/**
* The dialog of the styled Modal: a native <dialog>, or a div where the
* config disables it, with the panel of the shadcn/ui Dialog or Sheet.
*/
function ModalDialog({ modal: view, config, title, description, header, footer, children }) {
	const modal = toModal(view);
	const dialogRef = useRef(null);
	const wrapperRef = useRef(null);
	const panelRef = useRef(null);
	const pointerDownOutside = useRef(false);
	const returnsFocus = useRef(true);
	const quiet = useRef(false);
	const configRef = useRef(config);
	configRef.current = config;
	const blockingRef = useRef(config.blocking);
	const query = sheetQuery(config);
	const [sheet, setSheet] = useState(() => query !== null && Boolean(window.matchMedia?.(query).matches));
	const sheetRef = useRef(sheet);
	sheetRef.current = sheet;
	useLayoutEffect(() => query ? observeMediaQuery(query, setSheet) : setSheet(false), [query]);
	const [ready, setReady] = useState(false);
	const [entered, setEntered] = useState(false);
	const [controller] = useState(() => createDialogController({
		native: getConfig("useNativeDialog") !== false,
		get modal() {
			return blockingRef.current;
		},
		preferAutofocus: true,
		acceptEscapeDuringChildLeave: true,
		restoreInputCaret: true,
		fullWidthBackdrop: true,
		dialog: () => dialogRef.current,
		panel: () => panelRef.current,
		onCancel: () => dismiss(modal, "escape", configRef.current, panelRef.current),
		onOpenChange: (open) => {
			if (!open) {
				const focus = focusAfterLeave(modal, returnsFocus.current ? configRef.current.finalFocus : null);
				modal.afterLeave();
				focus();
			}
		},
		transition: (visible) => {
			const wrapper = wrapperRef.current;
			if (!wrapper) return;
			const swiped = visible ? null : swipeExit(wrapper, panelRef.current ?? wrapper);
			cancelAnimations(wrapper);
			if (!visible) setEntered(false);
			if (prefersReducedMotion() || visible && quiet.current) {
				quiet.current = false;
				setEntered(visible);
				if (visible) modal.afterEnter();
				return visible ? void 0 : afterModalsAbove(modal);
			}
			const { keyframes, duration, easing } = swiped ?? motion(panelRef.current ?? wrapper, configRef.current.slideover || sheetRef.current, sheetRef.current ? "bottom" : configRef.current.position, visible, modal.getParentModal() !== null);
			const animation = animate(wrapper, keyframes, {
				duration,
				easing,
				fill: visible ? "none" : "forwards"
			});
			if (!visible) return Promise.all([untilHidden(wrapper, animation), afterModalsAbove(modal)]);
			return animation.then(() => {
				if (modal.isOpen) {
					setEntered(true);
					modal.afterEnter();
				}
			});
		}
	}));
	if (view.state === "open" && !controller.isOpen) blockingRef.current = config.blocking;
	const blocking = blockingRef.current;
	useLayoutEffect(() => {
		if (!modal.isOpen) return;
		quiet.current = shownModals.has(modal);
		shownModals.add(modal);
		controller.open();
		controller.mount();
		setReady(true);
		const untrackPanel = trackPanel(modal, panelRef.current, configRef.current.slideover);
		const stopSwipe = createSwipe({
			modal,
			panel: panelRef.current,
			wrapper: wrapperRef.current,
			edge: () => swipeEdge(configRef.current, sheetRef.current),
			options: () => configRef.current
		});
		return () => {
			untrackPanel();
			stopSwipe();
			controller.cleanup();
		};
	}, []);
	useLayoutEffect(() => {
		if (ready && panelRef.current && modal.isOpen) focusInitialElement(panelRef.current, configRef.current.initialFocus);
	}, [ready]);
	useLayoutEffect(() => {
		if (!blocking) return;
		blockingModals.add(modal);
		stack.notify();
		return () => {
			blockingModals.delete(modal);
			stack.notify();
		};
	}, [blocking]);
	useEffect(() => {
		if (modal.isOpen && ready && !controller.isOpen) {
			controller.open();
			controller.mount();
			focusInitialElement(panelRef.current, configRef.current.initialFocus);
			return;
		}
		if (modal.state !== "closing") return;
		returnsFocus.current = blocking || Boolean(dialogRef.current?.contains(document.activeElement));
		if (controller.isOpen) controller.close();
		else modal.afterLeave();
	}, [view.state]);
	const isOutside = (target) => target instanceof Node && Boolean(dialogRef.current?.contains(target)) && !panelRef.current?.contains(target) && !modal.portalContainer?.contains(target) && !inPortal(target);
	const setPortalContainer = (element) => {
		if (element && modal.portalContainer !== element) {
			modal.portalContainer = element;
			stack.notify();
		}
	};
	const { slideover } = config;
	const type = slideover ? "slideover" : "modal";
	const Element = controller.native ? "dialog" : "div";
	const inside = config.scroll === "inside";
	const spans = slideover || sheet;
	const position = sheet ? "bottom" : config.position;
	const vertical = spans && (position === "top" || position === "bottom");
	const fullscreen = (config.fullscreen ? fullscreenClasses.always : config.fullscreenBelow ? fullscreenClasses[config.fullscreenBelow] : null) ?? {};
	const hasHeader = Boolean(title || description || header);
	const hasParts = inside || hasHeader || Boolean(footer);
	return createPortal(/* @__PURE__ */ jsxs(Element, {
		ref: (element) => void (dialogRef.current = element),
		className: cx(`im-dialog im-${type}-dialog fixed inset-0 z-50 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 outline-none backdrop:bg-transparent`, !blocking && "pointer-events-none"),
		role: controller.native && config.role === "dialog" ? void 0 : config.role,
		"aria-modal": !controller.native && blocking ? true : void 0,
		"aria-labelledby": view.labelledBy ?? void 0,
		"aria-describedby": view.describedBy ?? void 0,
		"data-inertiaui-modal-id": view.id,
		"data-inertiaui-modal-index": view.index,
		hidden: view.state === "closed",
		onPointerDown: (event) => {
			pointerDownOutside.current = isOutside(event.target);
		},
		onClick: (event) => {
			const outside = pointerDownOutside.current && isOutside(event.target);
			pointerDownOutside.current = false;
			if (outside && blocking && modal.isOpen && modal.onTopOfStack) dismiss(modal, "outside", configRef.current, panelRef.current);
		},
		children: [/* @__PURE__ */ jsx("div", {
			className: cx(slideover ? "im-slideover-container fixed inset-0 overflow-x-hidden overflow-y-auto" : cx("im-modal-container fixed inset-0 overflow-y-auto", !sheet && "p-4"), fullscreen.container),
			children: /* @__PURE__ */ jsx("div", {
				className: cx(`im-${type}-positioner flex`, inside || sheet ? "h-full" : "min-h-full", spans ? slideoverPositionClasses[position] ?? slideoverPositionClasses.right : cx("justify-center", modalPositionClasses[position] ?? "items-center")),
				children: /* @__PURE__ */ jsx("div", {
					ref: wrapperRef,
					className: cx(`im-${type}-wrapper`, spans ? vertical ? "flex w-full" : "flex w-3/4" : "w-full", inside && !spans && "flex max-h-full flex-col", sheet ? sheetClasses.wrapper : inside && vertical && "max-h-(--iui-modal-slideover-max-height)", !vertical && (maxWidthClasses[config.maxWidth] ?? maxWidthClasses[slideover ? "sm" : "lg"]), fullscreen.wrapper, !blocking && "pointer-events-auto"),
					children: /* @__PURE__ */ jsxs("div", {
						ref: panelRef,
						tabIndex: -1,
						className: cn(`im-${type}-content relative outline-none`, spans && "w-full", hasParts ? "flex min-h-0 flex-col gap-4" : sheet && "overflow-y-auto", panelClasses[type], fullscreen.panel, sheet && sheetClasses.panel, config.partClasses.panel),
						"data-position": position,
						"data-sheet": sheet ? "" : void 0,
						"data-state": view.isOpen ? "open" : "closed",
						"data-stack": config.stack,
						"data-inertiaui-modal-entered": entered,
						children: [
							sheet && config.swipeToClose && /* @__PURE__ */ jsx("div", {
								className: cn(sheetClasses.handle, config.partClasses.sheetHandle),
								"aria-hidden": "true"
							}),
							ready && !hasParts && children,
							ready && hasParts && /* @__PURE__ */ jsxs(Fragment, { children: [
								hasHeader && /* @__PURE__ */ jsxs(ModalHeader, {
									className: "shrink-0",
									children: [
										title && /* @__PURE__ */ jsx(ModalTitle, { children: title }),
										description && /* @__PURE__ */ jsx(ModalDescription, { children: description }),
										header
									]
								}),
								children != null && /* @__PURE__ */ jsx("div", {
									className: cn(`im-${type}-body`, (inside || sheet) && "-m-1 min-h-0 flex-auto overflow-y-auto p-1", config.partClasses.body),
									children
								}),
								footer && /* @__PURE__ */ jsx(ModalFooter, {
									className: "shrink-0",
									children: footer
								})
							] }),
							ready && config.closeButton && /* @__PURE__ */ jsx(CloseButton, {
								className: config.partClasses.closeButton,
								onClick: () => modal.close("close-button")
							})
						]
					})
				})
			})
		}), /* @__PURE__ */ jsx("div", {
			ref: setPortalContainer,
			className: "im-modal-portal"
		})]
	}), portalTarget(config.portal));
}
function CloseButton({ className, onClick }) {
	return /* @__PURE__ */ jsxs("button", {
		type: "button",
		className: cn("im-close-button text-iui-modal-close hover:text-iui-modal-close-hover focus-visible:ring-iui-modal-ring focus-visible:ring-offset-iui-modal-ring-offset absolute top-4 right-4 rounded-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden", className),
		onClick,
		children: [/* @__PURE__ */ jsxs("svg", {
			className: "size-4",
			xmlns: "http://www.w3.org/2000/svg",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			"aria-hidden": "true",
			children: [/* @__PURE__ */ jsx("path", { d: "M18 6 6 18" }), /* @__PURE__ */ jsx("path", { d: "m6 6 12 12" })]
		}), /* @__PURE__ */ jsx("span", {
			className: "sr-only",
			children: getConfig("closeLabel")
		})]
	});
}
//#endregion
//#region src/Modal.tsx
/**
* The styled modal: the shadcn/ui Dialog, or the Sheet when it's a slideover.
*/
var Modal = /* @__PURE__ */ forwardRef(function Modal({ children, title, description, header, footer, ...props }, ref) {
	return /* @__PURE__ */ jsx(HeadlessModal, {
		ref,
		...props,
		children: (renderProps) => /* @__PURE__ */ jsx(ModalDialog, {
			modal: renderProps.modalContext,
			config: renderProps.config,
			title,
			description,
			header: typeof header === "function" ? header(renderProps) : header,
			footer: typeof footer === "function" ? footer(renderProps) : footer,
			children: typeof children === "function" ? children(renderProps) : children
		})
	});
});
Modal.displayName = "Modal";
//#endregion
//#region src/AlertDialog.tsx
/**
* The dialog of confirm() and alert(), in the look of the shadcn/ui
* AlertDialog: a title, a description, and a cancel and an action button.
* The action resolves the modal with true. Cancel, Escape, and a click
* outside close it without a result. Without cancelText, the dialog is an
* alert, with the action button alone.
*/
function AlertDialog({ title, description, actionText, cancelText, variant = "default" }) {
	return /* @__PURE__ */ jsx(Modal, {
		role: "alertdialog",
		slideover: false,
		maxWidth: "lg",
		fullscreen: false,
		fullscreenBelow: false,
		sheetBelow: false,
		closeButton: false,
		closeExplicitly: false,
		closeOnEscape: true,
		closeOnClickOutside: true,
		reloadOnClose: false,
		initialFocus: cancelText === void 0 ? ".im-alert-dialog-action" : ".im-alert-dialog-cancel",
		title,
		description,
		footer: ({ close, resolve }) => /* @__PURE__ */ jsxs(Fragment, { children: [cancelText !== void 0 && /* @__PURE__ */ jsx("button", {
			type: "button",
			className: alertDialogClasses.cancel,
			onClick: () => close(),
			children: cancelText
		}), /* @__PURE__ */ jsx("button", {
			type: "button",
			className: alertDialogClasses[variant] ?? alertDialogClasses.default,
			onClick: () => resolve(true),
			children: actionText
		})] })
	});
}
//#endregion
//#region src/ModalLoading.tsx
/**
* The default content of the loading panel: a few lines that pulse while the page loads.
*/
function LoadingSkeleton() {
	return /* @__PURE__ */ jsxs("div", {
		className: "im-loading animate-pulse space-y-3",
		role: "status",
		"aria-live": "polite",
		children: [
			/* @__PURE__ */ jsx("div", { className: "bg-iui-modal-foreground/10 h-5 w-1/3 rounded-sm" }),
			/* @__PURE__ */ jsx("div", { className: "bg-iui-modal-foreground/10 h-4 w-full rounded-sm" }),
			/* @__PURE__ */ jsx("div", { className: "bg-iui-modal-foreground/10 h-4 w-5/6 rounded-sm" }),
			/* @__PURE__ */ jsx("div", { className: "bg-iui-modal-foreground/10 h-4 w-2/3 rounded-sm" }),
			/* @__PURE__ */ jsx("span", {
				className: "sr-only",
				children: "Loading"
			})
		]
	});
}
/**
* What an instant modal renders while it waits for its page: the styled
* modal, with the config of the link or visit, around the skeleton.
*/
function ModalLoading() {
	return /* @__PURE__ */ jsx(Modal, { children: /* @__PURE__ */ jsx(LoadingSkeleton, {}) });
}
//#endregion
//#region src/Skeleton.tsx
/**
* The default page beneath a modal opened by a direct visit, while the page
* beneath it loads: an empty screen, which the backdrop covers.
*/
function Skeleton() {
	return /* @__PURE__ */ jsx("div", { className: "im-skeleton min-h-screen" });
}
//#endregion
//#region src/ModalRoot.tsx
var defaults = {
	alertDialog: AlertDialog,
	loading: ModalLoading,
	skeleton: Skeleton,
	backdrop: Backdrop
};
/**
* Set up modals for Inertia's App: render the modal stack inside it, and the
* skeleton for a modal page that renders as the main page. Wrap the App
* element of a custom setup in it, or pass withModal to createInertiaApp's
* withApp option.
*/
function ModalRoot(props) {
	return renderModalRoot(props, defaults);
}
/**
* Set up modals for the App element of createInertiaApp(), as its withApp option.
*/
function withModal(app) {
	return /* @__PURE__ */ jsx(ModalRoot, { children: app });
}
function backdropVisible() {
	return stack.modals.some((modal) => modal.isOpen && blockingModals.has(modal));
}
/**
* One backdrop for the whole stack, shown while a modal that blocks the page is open.
*/
function Backdrop() {
	const visible = useSyncExternalStore(stack.subscribe, backdropVisible, () => false);
	const [mounted, setMounted] = useState(false);
	const [shown, setShown] = useState(false);
	const ref = useRef(null);
	if (visible && !shown) setShown(true);
	useEffect(() => setMounted(true), []);
	useLayoutEffect(() => {
		const element = ref.current;
		if (!element || !shown) return;
		const { keyframes, duration, easing } = backdropMotion(element, visible);
		cancelAnimations(element);
		if (prefersReducedMotion()) {
			setShown(visible);
			return;
		}
		animate(element, keyframes, {
			duration,
			easing,
			fill: visible ? "none" : "forwards"
		}).then(() => {
			if (!backdropVisible()) setShown(false);
		});
	}, [
		visible,
		shown,
		mounted
	]);
	return mounted ? createPortal(/* @__PURE__ */ jsx("div", {
		ref,
		className: "im-backdrop bg-iui-modal-backdrop fixed inset-0 z-50",
		hidden: !shown,
		"aria-hidden": "true",
		"data-state": visible ? "open" : "closed"
	}), portalTarget(getConfig("portal"))) : null;
}
//#endregion
export { Deferred, HeadlessModal, InfiniteScroll, Modal, ModalDescription, ModalFooter, ModalHeader, ModalLink, ModalRoot, ModalTitle, WhenVisible, alert, confirm, flushPrefetchedModals, getConfig, prefetch, putConfig, resetConfig, useModal, useModalStack, visitModal, withModal };

//# sourceMappingURL=inertiaui-modal.js.map