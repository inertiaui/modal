import { C as stack, D as resetConfig, E as putConfig, S as isLastBlockingModal, T as getConfig, _ as prefetch, a as InfiniteScroll_default, b as focusAfterLeave, c as modalOptions, d as useModal, f as useModalStack, g as flushPrefetchedModals, h as confirm, i as ModalLink_default, l as Deferred_default, m as alert, n as defineModalRoot, o as HeadlessModal_default, p as useStackVersion, r as wrapApp, s as modalOptionProps, t as WhenVisible_default, u as exposeFor, v as visitModal, w as configureInertia, x as focusTarget, y as dismiss } from "./runtime.js";
import { http, progress, router } from "@inertiajs/vue3";
import { animate, cancelAnimations, createDialogController, createSwipeDismiss, observeMediaQuery, prefersReducedMotion, supportsWebAnimations } from "@inertiaui/vanilla";
import { Fragment, Teleport, Transition, computed, createBlock, createCommentVNode, createElementBlock, createElementVNode, createTextVNode, defineComponent, h, markRaw, nextTick, normalizeClass, normalizeStyle, onBeforeUnmount, onMounted, openBlock, reactive, ref, renderSlot, resolveDynamicComponent, shallowRef, toDisplayString, unref, useSlots, watch, withCtx } from "vue";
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
//#region src/backdrop.ts
/**
* The open blocking modals that show the backdrop. The whole stack shares
* one backdrop, beneath the modals.
*/
var owners = reactive(/* @__PURE__ */ new Set());
var removals = /* @__PURE__ */ new Map();
var visible = computed(() => owners.size > 0);
function toggleBackdrop(id, show) {
	clearTimeout(removals.get(id));
	removals.delete(id);
	if (show) {
		owners.add(id);
		return;
	}
	removals.set(id, setTimeout(() => {
		removals.delete(id);
		owners.delete(id);
	}));
}
/**
* Fade the backdrop in or out with the Web Animations API, over the duration
* of its token. Unlike a CSS transition, a fade-out that starts as the fade-in
* ends doesn't take the fade-in's end for its own.
*/
function fade(element, show, done) {
	const backdrop = element;
	if (!show) backdrop.dataset.state = "closed";
	if (!supportsWebAnimations()) {
		done();
		return;
	}
	const { keyframes, duration, easing } = backdropMotion(backdrop, show);
	cancelAnimations(backdrop);
	if (prefersReducedMotion()) {
		done();
		return;
	}
	animate(backdrop, keyframes, {
		duration,
		easing,
		fill: show ? "none" : "forwards"
	}).then(done);
}
function renderBackdrop() {
	return h(Teleport, { to: getConfig("portal") ?? "body" }, [h(Transition, {
		css: false,
		onEnter: (element, done) => fade(element, true, done),
		onLeave: (element, done) => fade(element, false, done)
	}, () => visible.value ? h("div", {
		class: "im-backdrop bg-iui-modal-backdrop fixed inset-0 z-50",
		"aria-hidden": "true",
		"data-state": "open"
	}) : null)]);
}
//#endregion
//#region src/CloseButton.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1$1 = { class: "sr-only" };
//#endregion
//#region src/CloseButton.vue
var CloseButton_default = /* @__PURE__ */ defineComponent({
	__name: "CloseButton",
	props: { partClass: {} },
	setup(__props) {
		const label = getConfig("closeLabel");
		return (_ctx, _cache) => {
			return openBlock(), createElementBlock("button", {
				type: "button",
				class: normalizeClass(unref(cn)("im-close-button text-iui-modal-close hover:text-iui-modal-close-hover focus-visible:ring-iui-modal-ring focus-visible:ring-offset-iui-modal-ring-offset absolute top-4 right-4 rounded-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden", __props.partClass))
			}, [_cache[0] || (_cache[0] = createElementVNode("svg", {
				class: "size-4",
				xmlns: "http://www.w3.org/2000/svg",
				viewBox: "0 0 24 24",
				fill: "none",
				stroke: "currentColor",
				"stroke-width": "2",
				"stroke-linecap": "round",
				"stroke-linejoin": "round",
				"aria-hidden": "true"
			}, [createElementVNode("path", { d: "M18 6 6 18" }), createElementVNode("path", { d: "m6 6 12 12" })], -1)), createElementVNode("span", _hoisted_1$1, toDisplayString(unref(label)), 1)], 2);
		};
	}
});
//#endregion
//#region src/ModalParts.ts
/**
* Point the aria-labelledby or aria-describedby of the dialog to the element while it's mounted.
*/
function useReference(modal, key, id) {
	onMounted(() => {
		if (modal && id) {
			modal[key] = id;
			stack.notify();
		}
	});
	onBeforeUnmount(() => {
		if (modal && modal[key] === id) {
			modal[key] = null;
			stack.notify();
		}
	});
}
/**
* The title of the modal, in the look of the DialogTitle, AlertDialogTitle, or SheetTitle, which names the dialog.
*/
var ModalTitle = defineComponent({
	name: "ModalTitle",
	inheritAttrs: false,
	setup(_, { attrs, slots }) {
		const modal = useModal();
		const id = modal?.titleId;
		useReference(modal?.instance, "labelledBy", id);
		return () => h("h2", {
			...attrs,
			class: cn(modal?.config.value.slideover ? "im-slideover-title font-semibold" : modal?.config.value.role === "alertdialog" ? "im-modal-title text-lg font-semibold" : "im-modal-title text-lg leading-none font-semibold", modal?.config.value.partClasses.title, normalizeClass(attrs.class)),
			id: id ?? attrs.id
		}, slots.default?.());
	}
});
/**
* The description of the modal, in the look of the DialogDescription or SheetDescription, which describes the dialog.
*/
var ModalDescription = defineComponent({
	name: "ModalDescription",
	inheritAttrs: false,
	setup(_, { attrs, slots }) {
		const modal = useModal();
		const id = modal?.descriptionId;
		useReference(modal?.instance, "describedBy", id);
		return () => h("p", {
			...attrs,
			class: cn(modal?.config.value.slideover ? "im-slideover-description text-iui-modal-muted-foreground text-sm" : "im-modal-description text-iui-modal-muted-foreground text-sm", modal?.config.value.partClasses.description, normalizeClass(attrs.class)),
			id: id ?? attrs.id
		}, slots.default?.());
	}
});
/**
* The header of the modal, in the look of the DialogHeader or SheetHeader.
*/
var ModalHeader = defineComponent({
	name: "ModalHeader",
	inheritAttrs: false,
	setup(_, { attrs, slots }) {
		const modal = useModal();
		return () => h("div", {
			...attrs,
			class: cn(modal?.config.value.slideover ? "im-slideover-header flex flex-col gap-1.5" : "im-modal-header flex flex-col gap-2 text-center sm:text-left", modal?.config.value.partClasses.header, normalizeClass(attrs.class))
		}, slots.default?.());
	}
});
/**
* The footer of the modal, in the look of the DialogFooter or SheetFooter.
*/
var ModalFooter = defineComponent({
	name: "ModalFooter",
	inheritAttrs: false,
	setup(_, { attrs, slots }) {
		const modal = useModal();
		return () => h("div", {
			...attrs,
			class: cn(modal?.config.value.slideover ? "im-slideover-footer mt-auto flex flex-col gap-2" : "im-modal-footer flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", modal?.config.value.partClasses.footer, normalizeClass(attrs.class))
		}, slots.default?.());
	}
});
//#endregion
//#region src/styles.ts
/**
* The max-width classes of each size, written out in full so Tailwind finds them.
* Narrower screens get the full width, minus the padding around a modal.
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
function maxWidthClass(maxWidth, fallback) {
	return maxWidthClasses[maxWidth] ?? maxWidthClasses[fallback];
}
var modalPositions = {
	top: "justify-center items-start",
	center: "justify-center items-center",
	bottom: "justify-center items-end"
};
var slideoverPositions = {
	left: "justify-start overflow-clip",
	right: "justify-end overflow-clip",
	top: "items-start overflow-clip",
	bottom: "items-end overflow-clip"
};
function positionClass(slideover, position) {
	return slideover ? slideoverPositions[position] ?? slideoverPositions.right : modalPositions[position] ?? modalPositions.center;
}
/**
* Whether the slideover comes in from the top or bottom, spanning the width of the screen.
*/
function isVertical(position) {
	return position === "top" || position === "bottom";
}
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
function fullscreenClass(fullscreen, below) {
	return (fullscreen ? fullscreenClasses.always : below ? fullscreenClasses[below] : null) ?? {
		container: "",
		wrapper: "",
		panel: ""
	};
}
//#endregion
//#region src/ModalDialog.vue?vue&type=script&setup=true&lang.ts
var _hoisted_1 = [
	"data-position",
	"data-sheet",
	"data-state",
	"data-stack",
	"data-inertiaui-modal-entered"
];
/**
* The mounted dialogs, so a modal that opens beneath others, such as the page
* beneath a direct visit, can move them back above it.
*/
var mountedDialogs = /* @__PURE__ */ new Map();
/**
* The modals a dialog showed, so the dialog of an instant modal's page, which
* replaces its loading panel, shows without playing the entrance again.
*/
var shownModals = /* @__PURE__ */ new WeakSet();
var focusableSelector = [
	"a[href]",
	"button:not([disabled])",
	"input:not([disabled]):not([type=\"hidden\"])",
	"select:not([disabled])",
	"textarea:not([disabled])",
	"[tabindex]:not([tabindex=\"-1\"])"
].join(", ");
//#endregion
//#region src/ModalDialog.vue
var ModalDialog_default = /* @__PURE__ */ defineComponent({
	__name: "ModalDialog",
	props: {
		context: {},
		title: {},
		description: {}
	},
	setup(__props) {
		const props = __props;
		const slots = useSlots();
		const context = props.context;
		const modal = context.instance;
		const config = context.config;
		const slideover = computed(() => config.value.slideover);
		const type = computed(() => slideover.value ? "slideover" : "modal");
		const inside = computed(() => config.value.scroll === "inside");
		const sheet = ref(false);
		let stopSheet = () => {};
		watch(() => sheetQuery(config.value), (query) => {
			stopSheet();
			sheet.value = false;
			stopSheet = query ? observeMediaQuery(query, (matches) => sheet.value = matches) : () => {};
		}, { immediate: true });
		const spans = computed(() => slideover.value || sheet.value);
		const position = computed(() => sheet.value ? "bottom" : config.value.position);
		const vertical = computed(() => spans.value && isVertical(position.value));
		const fullscreen = computed(() => fullscreenClass(config.value.fullscreen, config.value.fullscreenBelow));
		const version = useStackVersion();
		const labelledBy = computed(() => (version.value, modal.labelledBy ?? void 0));
		const describedBy = computed(() => (version.value, modal.describedBy ?? void 0));
		const hasHeader = () => Boolean(props.title || props.description || slots.header);
		const hasParts = () => inside.value || hasHeader() || Boolean(slots.footer);
		const blocking = ref(config.value.blocking);
		const portalTarget = computed(() => {
			const portal = config.value.portal;
			return typeof portal === "string" ? document.querySelector(portal) ?? document.body : portal;
		});
		const dialogEl = shallowRef(null);
		const wrapperEl = shallowRef(null);
		const panelEl = shallowRef(null);
		const ready = ref(false);
		const entered = ref(false);
		const controller = createDialogController({
			dialog: () => dialogEl.value,
			panel: () => panelEl.value,
			native: getConfig("useNativeDialog") === false ? false : void 0,
			get modal() {
				return blocking.value;
			},
			preferAutofocus: true,
			acceptEscapeDuringChildLeave: true,
			restoreInputCaret: true,
			fullWidthBackdrop: true,
			onCancel,
			onOpenChange: (open) => !open && leave(),
			transition
		});
		const native = controller.native;
		let transitions = 0;
		let untrackPanel = () => {};
		let stopSwipe = () => {};
		let returnsFocus = true;
		let deferred = false;
		let quiet = false;
		let unmounting = false;
		async function transition(visible) {
			const wrapper = wrapperEl.value;
			const run = ++transitions;
			const swiped = wrapper && !visible ? swipeExit(wrapper, panelEl.value ?? wrapper) : null;
			entered.value = false;
			if (wrapper && supportsWebAnimations()) {
				cancelAnimations(wrapper);
				if (!prefersReducedMotion() && !quiet) {
					const { keyframes, duration, easing } = swiped ?? motion(panelEl.value ?? wrapper, spans.value, position.value, visible, modal.getParentModal() !== null);
					const animation = animate(wrapper, keyframes, {
						duration,
						easing,
						fill: visible ? "none" : "forwards"
					});
					await (visible ? animation : untilHidden(wrapper, animation));
				}
			}
			quiet = false;
			if (!visible) await afterModalsAbove();
			else if (run === transitions && modal.isOpen) {
				entered.value = true;
				modal.afterEnter();
			}
		}
		function afterModalsAbove() {
			return new Promise((resolve) => {
				const closingAbove = () => stack.modals.slice(stack.modals.indexOf(modal) + 1).some((above) => above.state === "closing");
				let unsubscribe = () => {};
				const check = () => {
					if (!closingAbove()) {
						unsubscribe();
						resolve();
					}
				};
				unsubscribe = stack.subscribe(check);
				check();
			});
		}
		/**
		* Focus the initialFocus element, or the panel's first control, unless focus
		* is already inside, such as on a field a component focused. An element with
		* autofocus wins (#293).
		*/
		function focusInitialElement() {
			const panel = panelEl.value;
			(panel && focusTarget(config.value.initialFocus, panel))?.focus({ preventScroll: true });
			const active = panel?.ownerDocument.activeElement;
			if (!panel || active !== panel && panel.contains(active ?? null)) return;
			(panel.querySelector("[autofocus]") ?? panel.querySelector(focusableSelector) ?? panel).focus({ preventScroll: true });
		}
		function onCancel() {
			if (modal.onTopOfStack || !blocking.value) dismiss(modal, "escape", config.value, panelEl.value);
		}
		/**
		* Remove the modal from the stack once the dialog closed, and focus the finalFocus element.
		*/
		function leave() {
			const focus = focusAfterLeave(modal, returnsFocus ? config.value.finalFocus : null);
			context.afterLeave();
			focus();
		}
		function isInside(target) {
			if (!(target instanceof Node)) return false;
			const element = target instanceof Element ? target : target.parentElement;
			return Boolean(panelEl.value?.contains(target) || modal.portalContainer?.contains(target) || element?.closest("[data-inertiaui-portal]"));
		}
		let pressedOutside = false;
		let releasedOutside = false;
		function onPointerdown(event) {
			pressedOutside = !isInside(event.target);
		}
		function onPointerup(event) {
			releasedOutside = !isInside(event.target);
		}
		function onClick(event) {
			const outside = pressedOutside && releasedOutside && !isInside(event.target);
			pressedOutside = releasedOutside = false;
			if (outside && blocking.value && modal.isOpen && modal.onTopOfStack) dismiss(modal, "outside", config.value, panelEl.value);
		}
		function onNativeClose() {
			const dialog = dialogEl.value;
			if (unmounting || !dialog?.isConnected || dialog.open || !blocking.value || !modal.isOpen || !controller.isOpen) return;
			dialog.showModal();
			onCancel();
		}
		/**
		* Move a native dialog back to the top of the top layer.
		*/
		function raise() {
			const dialog = dialogEl.value;
			if (native && blocking.value && dialog?.open) {
				dialog.close();
				dialog.showModal();
				if (modal.onTopOfStack) focusInitialElement();
			}
		}
		function setPortalContainer(element) {
			if (element instanceof HTMLElement && modal.portalContainer !== element) {
				modal.portalContainer = element;
				stack.notify();
			}
		}
		onMounted(() => {
			if (!modal.isOpen) {
				context.afterLeave();
				return;
			}
			if (blocking.value) toggleBackdrop(modal.id, true);
			controller.open();
			quiet = shownModals.has(modal);
			shownModals.add(modal);
			const opensBeneath = blocking.value && !modal.onTopOfStack;
			if (opensBeneath && !native) {
				deferred = true;
				transition(true);
			} else controller.mount();
			mountedDialogs.set(modal, raise);
			untrackPanel = trackPanel(modal, panelEl.value, slideover.value);
			stopSwipe = createSwipe({
				modal,
				panel: panelEl.value,
				wrapper: wrapperEl.value,
				edge: () => swipeEdge(config.value, sheet.value),
				options: () => config.value
			});
			if (opensBeneath) stack.modals.slice(stack.modals.indexOf(modal) + 1).forEach((above) => mountedDialogs.get(above)?.());
			ready.value = true;
			nextTick(() => modal.isOpen && (modal.onTopOfStack || !blocking.value) && focusInitialElement());
		});
		watch(context.onTopOfStack, (onTop) => {
			if (onTop && deferred && controller.isOpen) {
				deferred = false;
				quiet = true;
				controller.mount();
				nextTick(focusInitialElement);
			}
		});
		watch(context.isOpen, (open) => {
			if (!open) {
				returnsFocus = blocking.value || Boolean(dialogEl.value?.contains(document.activeElement));
				toggleBackdrop(modal.id, false);
				controller.close();
			}
		});
		watch(context.isOpen, (open) => {
			if (open && !controller.isOpen) {
				blocking.value = config.value.blocking;
				if (blocking.value) toggleBackdrop(modal.id, true);
				controller.open();
				controller.mount();
				nextTick(() => modal.isOpen && (modal.onTopOfStack || !blocking.value) && focusInitialElement());
			}
		}, { flush: "post" });
		onBeforeUnmount(() => {
			unmounting = true;
			untrackPanel();
			stopSwipe();
			stopSheet();
			controller.cleanup();
			toggleBackdrop(modal.id, false);
			mountedDialogs.delete(modal);
		});
		return (_ctx, _cache) => {
			return openBlock(), createBlock(Teleport, { to: portalTarget.value }, [(openBlock(), createBlock(resolveDynamicComponent(unref(native) ? "dialog" : "div"), {
				ref_key: "dialogEl",
				ref: dialogEl,
				role: unref(native) && unref(config).role === "dialog" ? void 0 : unref(config).role,
				"aria-modal": !unref(native) && blocking.value ? "true" : void 0,
				"aria-labelledby": labelledBy.value,
				"aria-describedby": describedBy.value,
				class: normalizeClass([`im-dialog im-${type.value}-dialog fixed inset-0 z-50 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-inherit outline-none backdrop:bg-transparent`, !blocking.value && "pointer-events-none"]),
				style: normalizeStyle({ zIndex: 50 + Math.max(unref(context).index.value, 0) }),
				"data-inertiaui-modal-id": unref(modal).id,
				"data-inertiaui-modal-index": unref(context).index.value,
				hidden: !unref(context).shouldRender.value,
				onPointerdown,
				onPointerup,
				onClick,
				onClose: onNativeClose
			}, {
				default: withCtx(() => [createElementVNode("div", { class: normalizeClass([slideover.value ? "im-slideover-container fixed inset-0 overflow-x-hidden overflow-y-auto" : ["im-modal-container fixed inset-0 overflow-y-auto", !sheet.value && "p-4"], fullscreen.value.container]) }, [createElementVNode("div", { class: normalizeClass([
					`im-${type.value}-positioner flex`,
					inside.value || sheet.value ? "h-full" : "min-h-full",
					unref(positionClass)(spans.value, position.value)
				]) }, [createElementVNode("div", {
					ref_key: "wrapperEl",
					ref: wrapperEl,
					class: normalizeClass([
						`im-${type.value}-wrapper`,
						spans.value ? vertical.value ? "flex w-full" : "flex w-3/4" : "w-full",
						inside.value && !spans.value && "flex max-h-full flex-col",
						sheet.value ? unref(sheetClasses).wrapper : inside.value && vertical.value && "max-h-(--iui-modal-slideover-max-height)",
						!vertical.value && unref(maxWidthClass)(unref(config).maxWidth, slideover.value ? "sm" : "lg"),
						fullscreen.value.wrapper,
						!blocking.value && "pointer-events-auto"
					])
				}, [createElementVNode("div", {
					ref_key: "panelEl",
					ref: panelEl,
					tabindex: "-1",
					class: normalizeClass(unref(cn)(`im-${type.value}-content relative outline-none`, spans.value && "w-full", hasParts() ? "flex min-h-0 flex-col gap-4" : sheet.value && "overflow-y-auto", unref(panelClasses)[type.value], fullscreen.value.panel, sheet.value && unref(sheetClasses).panel, unref(config).partClasses.panel)),
					"data-position": position.value,
					"data-sheet": sheet.value ? "" : void 0,
					"data-state": unref(context).isOpen.value ? "open" : "closed",
					"data-stack": unref(config).stack,
					"data-inertiaui-modal-entered": entered.value
				}, [sheet.value && unref(config).swipeToClose ? (openBlock(), createElementBlock("div", {
					key: 0,
					class: normalizeClass(unref(cn)(unref(sheetClasses).handle, unref(config).partClasses.sheetHandle)),
					"aria-hidden": "true"
				}, null, 2)) : createCommentVNode("", true), ready.value ? (openBlock(), createElementBlock(Fragment, { key: 1 }, [hasParts() ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
					hasHeader() ? (openBlock(), createBlock(unref(ModalHeader), {
						key: 0,
						class: "shrink-0"
					}, {
						default: withCtx(() => [
							__props.title ? (openBlock(), createBlock(unref(ModalTitle), { key: 0 }, {
								default: withCtx(() => [createTextVNode(toDisplayString(__props.title), 1)]),
								_: 1
							})) : createCommentVNode("", true),
							__props.description ? (openBlock(), createBlock(unref(ModalDescription), { key: 1 }, {
								default: withCtx(() => [createTextVNode(toDisplayString(__props.description), 1)]),
								_: 1
							})) : createCommentVNode("", true),
							renderSlot(_ctx.$slots, "header")
						]),
						_: 3
					})) : createCommentVNode("", true),
					unref(slots).default ? (openBlock(), createElementBlock("div", {
						key: 1,
						class: normalizeClass(unref(cn)(`im-${type.value}-body`, (inside.value || sheet.value) && "-m-1 min-h-0 flex-auto overflow-y-auto p-1", unref(config).partClasses.body))
					}, [renderSlot(_ctx.$slots, "default")], 2)) : createCommentVNode("", true),
					unref(slots).footer ? (openBlock(), createBlock(unref(ModalFooter), {
						key: 2,
						class: "shrink-0"
					}, {
						default: withCtx(() => [renderSlot(_ctx.$slots, "footer")]),
						_: 3
					})) : createCommentVNode("", true)
				], 64)) : renderSlot(_ctx.$slots, "default", { key: 1 }), unref(config).closeButton ? (openBlock(), createBlock(CloseButton_default, {
					key: 2,
					"part-class": unref(config).partClasses.closeButton,
					onClick: _cache[0] || (_cache[0] = ($event) => unref(modal).close("close-button"))
				}, null, 8, ["part-class"])) : createCommentVNode("", true)], 64)) : createCommentVNode("", true)], 10, _hoisted_1)], 2)], 2)], 2), createElementVNode("div", {
					ref: setPortalContainer,
					class: normalizeClass(["im-modal-portal", !blocking.value && "pointer-events-auto"])
				}, null, 2)]),
				_: 3
			}, 40, [
				"role",
				"aria-modal",
				"aria-labelledby",
				"aria-describedby",
				"class",
				"style",
				"data-inertiaui-modal-id",
				"data-inertiaui-modal-index",
				"hidden"
			]))], 8, ["to"]);
		};
	}
});
//#endregion
//#region src/Modal.ts
/**
* The styled modal: a dialog in the look of the shadcn/ui Dialog, or of the
* Sheet when it's a slideover. Its slots receive the props of HeadlessModal.
*/
var Modal_default = defineComponent({
	name: "Modal",
	inheritAttrs: false,
	props: {
		/** Declares a local modal, opened with visitModal('#name') or a ModalLink to #name. */
		name: String,
		/** The title in the header, which names the dialog. */
		title: String,
		/** The description beneath the title, which describes the dialog. */
		description: String,
		/** Keeps the content of a local modal mounted, and hidden, while it's closed. */
		keepMounted: {
			type: Boolean,
			default: false
		},
		...modalOptionProps
	},
	slots: Object,
	setup(props, { slots, attrs, expose }) {
		const headless = shallowRef(null);
		expose(exposeFor(() => headless.value?.modalContext ?? null));
		return () => h(HeadlessModal_default, {
			...attrs,
			...modalOptions(props),
			name: props.name,
			keepMounted: props.keepMounted,
			ref: headless
		}, { default: (slotProps) => h(ModalDialog_default, {
			key: slotProps.id,
			context: slotProps.modalContext,
			title: props.title,
			description: props.description
		}, {
			...slots.default && { default: () => slots.default(slotProps) },
			...slots.header && { header: () => slots.header(slotProps) },
			...slots.footer && { footer: () => slots.footer(slotProps) }
		}) });
	}
});
//#endregion
//#region src/AlertDialog.ts
/**
* The dialog of confirm() and alert(), in the look of the shadcn/ui
* AlertDialog: a title, a description, and a cancel and an action button.
* The action resolves the modal with true. Cancel, Escape, and a click
* outside close it without a result.
*/
var AlertDialog_default = /* @__PURE__ */ markRaw(defineComponent({
	name: "AlertDialog",
	props: {
		title: {
			type: String,
			required: true
		},
		description: {
			type: String,
			default: void 0
		},
		actionText: {
			type: String,
			required: true
		},
		/** Without it, the dialog is an alert, with the action button alone. */
		cancelText: {
			type: String,
			default: void 0
		},
		variant: {
			type: String,
			default: "default"
		}
	},
	setup(props) {
		return () => h(Modal_default, {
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
			initialFocus: props.cancelText === void 0 ? ".im-alert-dialog-action" : ".im-alert-dialog-cancel",
			title: props.title,
			description: props.description
		}, { footer: ({ close, resolve }) => [props.cancelText !== void 0 && h("button", {
			type: "button",
			class: alertDialogClasses.cancel,
			onClick: () => close()
		}, props.cancelText), h("button", {
			type: "button",
			class: alertDialogClasses[props.variant] ?? alertDialogClasses.default,
			onClick: () => resolve(true)
		}, props.actionText)] });
	}
}));
//#endregion
//#region src/ModalLoading.ts
/**
* The default content of the loading panel: a few lines that pulse while the page loads.
*/
var LoadingSkeleton = /* @__PURE__ */ markRaw(defineComponent({
	name: "ModalLoadingSkeleton",
	render: () => h("div", {
		class: "im-loading animate-pulse space-y-3",
		role: "status",
		"aria-live": "polite"
	}, [
		h("div", { class: "bg-iui-modal-foreground/10 h-5 w-1/3 rounded-sm" }),
		h("div", { class: "bg-iui-modal-foreground/10 h-4 w-full rounded-sm" }),
		h("div", { class: "bg-iui-modal-foreground/10 h-4 w-5/6 rounded-sm" }),
		h("div", { class: "bg-iui-modal-foreground/10 h-4 w-2/3 rounded-sm" }),
		h("span", { class: "sr-only" }, "Loading")
	])
}));
/**
* A loading component with the given content inside the styled modal.
*/
function loadingWith(content) {
	return markRaw(defineComponent({
		name: "ModalLoading",
		render: () => h(Modal_default, null, { default: content })
	}));
}
/**
* Wraps the Inertia App: connects the modal stack to the router, renders the
* skeleton for a modal page that is the main page, and renders the modals,
* with the styled alert dialog and loading panel. The loading slot renders
* inside the styled modal.
*/
var ModalRoot = /* @__PURE__ */ defineModalRoot({
	alertDialog: AlertDialog_default,
	loading: /* @__PURE__ */ loadingWith(() => h(LoadingSkeleton)),
	loadingSlot: loadingWith,
	skeleton: /* @__PURE__ */ markRaw(defineComponent({
		name: "ModalSkeleton",
		render: () => h("div", { class: "im-skeleton min-h-screen" })
	})),
	backdrop: renderBackdrop
});
/**
* Set up Inertia Modal from the withApp option of createInertiaApp(), as
* withApp: withModal, or by calling it from your own withApp callback.
*/
function withModal(app, _options) {
	wrapApp(app, ModalRoot);
}
//#endregion
//#region src/inertiauiModal.ts
configureInertia({
	router,
	http,
	progress
});
//#endregion
export { Deferred_default as Deferred, HeadlessModal_default as HeadlessModal, InfiniteScroll_default as InfiniteScroll, Modal_default as Modal, ModalDescription, ModalFooter, ModalHeader, ModalLink_default as ModalLink, ModalRoot, ModalTitle, WhenVisible_default as WhenVisible, alert, confirm, flushPrefetchedModals, getConfig, prefetch, putConfig, resetConfig, useModal, useModalStack, visitModal, withModal };

//# sourceMappingURL=inertiaui-modal.js.map