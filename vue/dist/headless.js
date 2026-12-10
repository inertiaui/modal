import { D as resetConfig, E as putConfig, T as getConfig, _ as prefetch, a as InfiniteScroll_default, d as useModal, f as useModalStack, g as flushPrefetchedModals, h as confirm, i as ModalLink_default, l as Deferred_default, m as alert, n as defineModalRoot, o as HeadlessModal_default, r as wrapApp, t as WhenVisible_default, v as visitModal, w as configureInertia } from "./runtime.js";
import { http, progress, router } from "@inertiajs/vue3";
import { defineComponent, h, markRaw } from "vue";
//#region src/headless.ts
configureInertia({
	router,
	http,
	progress
});
/**
* Wraps the Inertia App: connects the modal stack to the router, renders the
* skeleton for a modal page that is the main page, and renders the modals.
* Without the styled components, confirm() and alert() ask with the browser's
* own dialog until the alertDialog config sets one, an instant modal opens
* once its page arrives until the loading config sets a loading panel, and
* the loading slot is the loading panel itself.
*/
var ModalRoot = /* @__PURE__ */ defineModalRoot({
	alertDialog: null,
	loading: null,
	loadingSlot: (content) => markRaw(defineComponent({
		name: "ModalLoadingSlot",
		render: content
	})),
	skeleton: /* @__PURE__ */ markRaw(defineComponent({
		name: "ModalSkeleton",
		render: () => h("div", { class: "im-skeleton" })
	})),
	backdrop: null
});
/**
* Set up Inertia Modal from the withApp option of createInertiaApp(), as
* withApp: withModal, or by calling it from your own withApp callback.
*/
function withModal(app, _options) {
	wrapApp(app, ModalRoot);
}
//#endregion
export { Deferred_default as Deferred, HeadlessModal_default as HeadlessModal, InfiniteScroll_default as InfiniteScroll, ModalLink_default as ModalLink, ModalRoot, WhenVisible_default as WhenVisible, alert, confirm, flushPrefetchedModals, getConfig, prefetch, putConfig, resetConfig, useModal, useModalStack, visitModal, withModal };

//# sourceMappingURL=headless.js.map