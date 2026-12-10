import { C as putConfig, S as getConfig, a as HeadlessModal, d as useModalStack, f as alert, g as visitModal, h as prefetch, i as InfiniteScroll, m as flushPrefetchedModals, n as renderModalRoot, o as Deferred, p as confirm, r as ModalLink, t as WhenVisible, u as useModal, w as resetConfig } from "./runtime.js";
import { jsx } from "react/jsx-runtime";
//#region src/headless.tsx
/**
* The default page beneath a modal opened by a direct visit, while the page
* beneath it loads: an empty element, without the styles of the theme.
*/
function ModalSkeleton() {
	return /* @__PURE__ */ jsx("div", { className: "im-skeleton" });
}
var defaults = {
	alertDialog: null,
	loading: null,
	skeleton: ModalSkeleton,
	backdrop: null
};
/**
* Set up modals for Inertia's App: render the modal stack inside it, and the
* skeleton for a modal page that renders as the main page. Without the styled
* components, confirm() and alert() ask with the browser's own dialog until
* the alertDialog config sets one, and an instant modal opens once its page
* arrives until the loading config sets a loading panel.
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
//#endregion
export { Deferred, HeadlessModal, InfiniteScroll, ModalLink, ModalRoot, WhenVisible, alert, confirm, flushPrefetchedModals, getConfig, prefetch, putConfig, resetConfig, useModal, useModalStack, visitModal, withModal };

//# sourceMappingURL=headless.js.map