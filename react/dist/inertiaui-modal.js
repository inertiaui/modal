import { extendTailwindMerge } from "tailwind-merge";
import { animate, cancelAnimations, createDialogController, createSwipeDismiss, generateId, isStandardDomEvent, kebabCase, observeMediaQuery, observeVisibility, prefersReducedMotion, rejectNullValues, supportsWebAnimations } from "@inertiaui/vanilla";
import { getScrollableParent, http, isPropsObject, isPropsObjectOrCallback, mergeDataIntoQueryString, normalizeLayouts, progress, router, shouldIntercept } from "@inertiajs/core";
import { cloneElement, createContext, createElement, forwardRef, isValidElement, memo, useContext, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { App, Deferred as Deferred$1, InfiniteScroll as InfiniteScroll$1, WhenVisible as WhenVisible$1, usePage } from "@inertiajs/react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
//#region ../common/cache.ts
var units = {
	ms: 1,
	s: 1e3,
	m: 6e4,
	h: 36e5,
	d: 864e5
};
/**
* Convert a duration such as 500, '30s', or '1m' to milliseconds, as Inertia's prefetching does.
*/
function toMilliseconds(time) {
	if (typeof time === "number") return time;
	const unit = Object.keys(units).find((suffix) => time.endsWith(suffix));
	return unit ? parseFloat(time) * units[unit] : parseInt(time, 10);
}
/**
* Cached responses by key. A response is fresh until its stale time and may
* still be used, while it revalidates, until it expires.
*/
var ResponseCache = class {
	cache = /* @__PURE__ */ new Map();
	inFlight = /* @__PURE__ */ new Map();
	static key(method, url, data) {
		return `${method}:${url}:${JSON.stringify(data)}`;
	}
	get(key) {
		const cached = this.cache.get(key);
		if (!cached) return null;
		if (Date.now() > cached.expiresAt) {
			this.delete(key);
			return null;
		}
		return {
			response: cached.response,
			stale: Date.now() > cached.staleAt
		};
	}
	/**
	* Cache a response for the given duration, or for a [stale, expire] pair.
	*/
	set(key, response, cacheFor, tags = []) {
		const [stale, expire] = Array.isArray(cacheFor) ? cacheFor.map(toMilliseconds) : [toMilliseconds(cacheFor), toMilliseconds(cacheFor)];
		this.cache.set(key, {
			response,
			staleAt: Date.now() + stale,
			expiresAt: Date.now() + expire,
			tags: Array.isArray(tags) ? tags : [tags]
		});
	}
	delete(key) {
		this.cache.delete(key);
	}
	/**
	* Remove the responses cached with any of the given tags, or all of them without tags.
	*/
	flush(tags) {
		if (tags === void 0) {
			this.cache.clear();
			return;
		}
		const flushed = Array.isArray(tags) ? tags : [tags];
		this.cache.forEach((entry, key) => {
			if (entry.tags.some((tag) => flushed.includes(tag))) this.cache.delete(key);
		});
	}
	getInFlight(key) {
		return this.inFlight.get(key);
	}
	setInFlight(key, promise) {
		this.inFlight.set(key, promise);
	}
	deleteInFlight(key) {
		this.inFlight.delete(key);
	}
};
//#endregion
//#region ../common/classes.ts
var twMerge = extendTailwindMerge({ extend: { theme: {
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
//#endregion
//#region ../common/config.ts
/**
* What the confirm option asks with by default. The adapter's ModalRoot sets
* it to the styled confirm dialog, and the browser's own dialog asks before.
*/
var configHooks = { confirm: ((message) => window.confirm(message)) };
var defaultConfig = () => ({
	type: "modal",
	navigate: false,
	useNativeDialog: true,
	progress: { delay: 250 },
	portal: "body",
	skeleton: null,
	loading: null,
	confirm: (message, context) => configHooks.confirm(message, context),
	stack: "cascade",
	role: "dialog",
	closeLabel: "Close",
	confirmText: "Confirm",
	cancelText: "Cancel",
	okText: "OK",
	modal: {
		closeButton: true,
		closeExplicitly: false,
		closeOnClickOutside: true,
		closeOnEscape: true,
		maxWidth: "lg",
		partClasses: {},
		position: "center",
		scroll: "outside",
		fullscreen: false,
		fullscreenBelow: false,
		swipeToClose: true,
		sheetBelow: false
	},
	slideover: {
		closeButton: true,
		closeExplicitly: false,
		closeOnClickOutside: true,
		closeOnEscape: true,
		maxWidth: "sm",
		partClasses: {},
		position: "right",
		scroll: "inside",
		fullscreen: false,
		fullscreenBelow: false,
		swipeToClose: true,
		sheetBelow: false
	}
});
var config = defaultConfig();
function resetConfig() {
	config = defaultConfig();
}
/**
* Set one option with a dot notation key, or merge an object of options into the defaults.
*/
function putConfig(key, value) {
	if (typeof key === "object") {
		const defaults = defaultConfig();
		config = {
			...defaults,
			...key,
			modal: {
				...defaults.modal,
				...key.modal
			},
			slideover: {
				...defaults.slideover,
				...key.slideover
			}
		};
		return;
	}
	const keys = key.split(".");
	let target = config;
	keys.slice(0, -1).forEach((segment) => {
		target = target[segment] ??= {};
	});
	target[keys[keys.length - 1]] = value;
}
function getConfig(key) {
	if (key === void 0) return config;
	const value = key.split(".").reduce((current, segment) => current !== null && typeof current === "object" ? current[segment] : void 0, config);
	return value === void 0 ? null : value;
}
function getConfigByType(slideover, key) {
	return getConfig(`${slideover ? "slideover" : "modal"}.${key}`);
}
//#endregion
//#region ../common/helpers.ts
var generateIdUsingCallback = null;
function generateId$1() {
	return generateIdUsingCallback ? generateIdUsingCallback() : generateId("inertiaui_modal_");
}
var isBrowser = typeof window !== "undefined";
/**
* Resolve a URL against the current location.
*/
function toUrl(url) {
	return new URL(url.toString(), isBrowser ? window.location.href : "http://localhost");
}
/**
* The path, query string, and hash of a URL, as Inertia stores it in page.url.
*/
function toPath(url, { hash = true } = {}) {
	const resolved = toUrl(url);
	return resolved.pathname + resolved.search + (hash ? resolved.hash : "");
}
/**
* Determine if two URLs point to the same path and query string, ignoring the
* hash and the order of the query parameters, which Laravel sorts in page.url.
*/
function sameUrl(a, b) {
	if (!a || !b) return false;
	const [urlA, urlB] = [toUrl(a), toUrl(b)];
	urlA.searchParams.sort();
	urlB.searchParams.sort();
	return urlA.pathname + urlA.search === urlB.pathname + urlB.search;
}
/**
* Determine if two URLs point to the same path, ignoring the query string and the hash.
*/
function samePath(a, b) {
	if (!a || !b) return false;
	return toUrl(a).pathname.replace(/\/+$/, "") === toUrl(b).pathname.replace(/\/+$/, "");
}
/**
* Read a header from a header bag, in any casing.
*/
function getHeader(headers, name) {
	const lower = name.toLowerCase();
	const key = Object.keys(headers ?? {}).find((header) => header.toLowerCase() === lower);
	return key === void 0 ? void 0 : String(headers[key]);
}
var bigIntMarker = "$bigint";
/**
* Parse a page response the way Inertia does, reviving the BigInt markers of pages that opted in.
*/
function parsePage(data) {
	if (typeof data !== "string") return data;
	const page = JSON.parse(data);
	if (page?.preserveBigIntegers === true && data.includes(`"${bigIntMarker}"`)) reviveBigIntegers(page);
	return page;
}
function reviveBigIntegers(value) {
	const revive = (item) => {
		if (item === null || typeof item !== "object") return item;
		if (typeof item[bigIntMarker] === "string") return BigInt(item[bigIntMarker]);
		reviveBigIntegers(item);
		return item;
	};
	if (Array.isArray(value)) value.forEach((item, index) => value[index] = revive(item));
	else Object.keys(value).forEach((key) => value[key] = revive(value[key]));
}
/**
* Read a nested value with a dot notation path.
*/
function getPath(target, path) {
	return path.split(".").reduce((value, key) => value === null || value === void 0 ? void 0 : value[key], target);
}
/**
* Write a nested value with a dot notation path, creating objects along the way.
*/
function setPath(target, path, value) {
	const keys = path.split(".");
	let current = target;
	keys.slice(0, -1).forEach((key) => {
		if (current[key] === null || typeof current[key] !== "object") current[key] = {};
		current = current[key];
	});
	current[keys[keys.length - 1]] = value;
}
//#endregion
//#region ../common/merge.ts
/**
* Fill in the once props a response left out because the request said the
* given page already has them.
*/
function fillOnceProps(response, from) {
	Object.entries(response.onceProps ?? {}).forEach(([key, onceProp]) => {
		const existing = from?.onceProps?.[key];
		if (existing && getPath(response.props, onceProp.prop) === void 0) {
			setPath(response.props, onceProp.prop, getPath(from.props, existing.prop));
			onceProp.expiresAt = existing.expiresAt;
		}
	});
	return response;
}
/**
* Merge the response of a reload into the page it reloads, the way Inertia
* merges a reload of the main page. On a partial reload, props the server
* marks as merge, prepend, or deep merge are combined with their current
* values, and every prop the response leaves out keeps its current value.
*/
function mergePage(current, response, { partial = false, only = [], except = [], preserveErrors = false } = {}) {
	fillOnceProps(response, current);
	if (!partial || response.component !== current.component) return response;
	const props = { ...response.props };
	const matchPropsOn = response.matchPropsOn ?? [];
	const mergeProp = (prop, append) => {
		const incoming = getPath(props, prop);
		const existing = getPath(current.props, prop);
		if (Array.isArray(incoming)) setPath(props, prop, mergeOrMatchItems(existing ?? [], incoming, prop, matchPropsOn, append));
		else if (isObject(incoming)) setPath(props, prop, {
			...existing ?? {},
			...incoming
		});
	};
	(response.mergeProps ?? []).forEach((prop) => mergeProp(prop, true));
	(response.prependProps ?? []).forEach((prop) => mergeProp(prop, false));
	(response.deepMergeProps ?? []).forEach((prop) => setPath(props, prop, deepMerge(getPath(current.props, prop), getPath(props, prop), prop, matchPropsOn)));
	new Set([...only, ...except].filter((prop) => prop.includes(".")).map((prop) => prop.split(".")[0])).forEach((key) => {
		if (isObject(current.props[key]) && isObject(props[key])) props[key] = deepMergeObjects(current.props[key], props[key]);
	});
	if (preserveErrors && hasErrors(current.props.errors) && !hasErrors(props.errors)) props.errors = current.props.errors;
	return {
		...response,
		props: {
			...current.props,
			...props
		},
		deferredProps: current.deferredProps,
		scrollProps: {
			...current.scrollProps,
			...response.scrollProps
		},
		onceProps: {
			...current.onceProps,
			...response.onceProps
		}
	};
}
function isObject(value) {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}
function hasErrors(errors) {
	return isObject(errors) && Object.keys(errors).length > 0;
}
function deepMergeObjects(target, source) {
	const result = { ...target };
	Object.keys(source).forEach((key) => {
		result[key] = isObject(target[key]) && isObject(source[key]) ? deepMergeObjects(target[key], source[key]) : source[key];
	});
	return result;
}
function deepMerge(target, source, path, matchPropsOn) {
	if (Array.isArray(source)) return mergeOrMatchItems(target, source, path, matchPropsOn, true);
	if (isObject(source)) return Object.keys(source).reduce((result, key) => {
		result[key] = deepMerge(isObject(target) ? target[key] : void 0, source[key], `${path}.${key}`, matchPropsOn);
		return result;
	}, { ...isObject(target) ? target : {} });
	return source;
}
/**
* Append or prepend the incoming items, replacing existing items that share
* the key the server asked to match on, such as matchOn: 'users.data.id'.
*/
function mergeOrMatchItems(existing, incoming, path, matchPropsOn, append) {
	const items = Array.isArray(existing) ? existing : [];
	const matchOn = matchPropsOn.find((key) => key.split(".").slice(0, -1).join(".") === path);
	if (!matchOn) return append ? [...items, ...incoming] : [...incoming, ...items];
	const property = matchOn.split(".").pop();
	const keyOf = (item) => isObject(item) && property in item ? item[property] : void 0;
	const incomingByKey = new Map(incoming.filter((item) => keyOf(item) !== void 0).map((item) => [keyOf(item), item]));
	if (append) {
		const existingKeys = new Set(items.map(keyOf).filter((key) => key !== void 0));
		return [...items.map((item) => incomingByKey.has(keyOf(item)) ? incomingByKey.get(keyOf(item)) : item), ...incoming.filter((item) => keyOf(item) === void 0 || !existingKeys.has(keyOf(item)))];
	}
	return [...incoming, ...items.filter((item) => keyOf(item) === void 0 || !incomingByKey.has(keyOf(item)))];
}
//#endregion
//#region ../common/inertia.ts
/**
* The router, HTTP client, and progress bar the modal stack works with:
* those of @inertiajs/core, which the Vue and React packages re-export.
*/
var inertia = {
	router,
	http,
	progress
};
//#endregion
//#region ../common/request.ts
/**
* The header with the ID of the modal a request is for.
*/
var HEADER_MODAL = "X-InertiaUI-Modal";
/**
* The header with the URL of the page beneath the open modals.
*/
var HEADER_BASE_URL = "X-InertiaUI-Modal-Base-Url";
/**
* The prop that marks a page as a modal.
*/
var MODAL_PROP = "_inertiaui_modal";
/**
* The flash key that tells the frontend to close the top modal, or all of them.
*/
var CLOSE_FLASH = "_inertiaui_modal_close";
/**
* Prepare a request: merge GET data into the query string, the way the router does.
*/
function prepareRequest(url, method = "get", data = {}, queryStringArrayFormat = "brackets") {
	const [href, payload] = mergeDataIntoQueryString(method, url, data, queryStringArrayFormat);
	return [href, payload];
}
/**
* The headers the Inertia router sends with a visit, for the given page.
*/
function inertiaHeaders(page, partial) {
	const headers = {
		Accept: "text/html, application/xhtml+xml",
		"X-Requested-With": "XMLHttpRequest",
		"X-Inertia": "true"
	};
	if (page?.version) headers["X-Inertia-Version"] = page.version;
	const onceProps = Object.entries(page?.onceProps ?? {}).filter(([, onceProp]) => getPath(page.props, onceProp.prop) !== void 0 && (!onceProp.expiresAt || onceProp.expiresAt > Date.now())).map(([key]) => key);
	if (onceProps.length > 0) headers["X-Inertia-Except-Once-Props"] = onceProps.join(",");
	if (partial) {
		const only = [...partial.only ?? [], ...partial.reset ?? []];
		headers["X-Inertia-Partial-Component"] = partial.component;
		if (only.length > 0) headers["X-Inertia-Partial-Data"] = only.join(",");
		if (partial.except?.length) headers["X-Inertia-Partial-Except"] = partial.except.join(",");
		if (partial.reset?.length) headers["X-Inertia-Reset"] = partial.reset.join(",");
	}
	return headers;
}
/**
* Show the progress bar once a request takes longer than the delay.
*/
function startProgress(option) {
	if (option === false || !isBrowser) return () => {};
	let started = false;
	const timeout = setTimeout(() => {
		started = true;
		inertia.progress.start();
	}, option?.delay ?? 250);
	return () => {
		clearTimeout(timeout);
		if (started) inertia.progress.finish();
	};
}
/**
* Request a page outside the router, so the main page stays as it is. Responses
* the router knows how to handle, such as an asset version change or an error
* page, are handled the way the router handles them.
*/
async function requestPage(request) {
	const method = request.method ?? "get";
	const [url, data] = prepareRequest(request.url, method, request.data ?? {}, request.queryStringArrayFormat);
	const finishProgress = startProgress(request.progress);
	try {
		return handleResponse(url, await inertia.http.getClient().request({
			url,
			method,
			data,
			headers: {
				...request.headers,
				...inertiaHeaders(request.page, request.partial)
			}
		}), void 0, request.silent || request.cancelled?.());
	} catch (error) {
		const response = error.response;
		if (!response) throw error;
		return handleResponse(url, response, error, request.silent || request.cancelled?.());
	} finally {
		finishProgress();
	}
}
function handleResponse(url, response, error, silent = false) {
	if (silent) {
		const data = tryParsePage(response.data);
		return response.status < 400 && getHeader(response.headers, "x-inertia") !== void 0 && isPageResponse(data) ? {
			type: "page",
			page: data,
			modal: isModalPage(data) || sameUrl(data.url, url)
		} : {
			type: "handled",
			error: error ?? /* @__PURE__ */ new Error(`Request failed with status ${response.status}`)
		};
	}
	const location = getHeader(response.headers, "x-inertia-location");
	const redirect = getHeader(response.headers, "x-inertia-redirect");
	if (response.status === 409 && location) {
		window.location.href = location;
		return {
			type: "handled",
			error
		};
	}
	if (response.status === 409 && redirect) {
		inertia.router.visit(redirect);
		return {
			type: "handled",
			error
		};
	}
	const data = tryParsePage(response.data);
	const isPage = getHeader(response.headers, "x-inertia") !== void 0 && isPageResponse(data);
	if (isPage && response.status < 400) return {
		type: "page",
		page: data,
		modal: isModalPage(data) || sameUrl(data.url, url)
	};
	if (!fireHttpException({
		...response,
		data
	})) return {
		type: "handled",
		error: error ?? /* @__PURE__ */ new Error(`Request failed with status ${response.status}`)
	};
	if (isPage) return {
		type: "page",
		page: data,
		modal: false
	};
	showErrorDialog(data);
	return {
		type: "handled",
		error: error ?? /* @__PURE__ */ new Error("The response is not a valid Inertia response.")
	};
}
function tryParsePage(data) {
	try {
		return parsePage(data);
	} catch {
		return data;
	}
}
function isPageResponse(data) {
	return data !== null && typeof data === "object" && typeof data.component === "string" && typeof data.props === "object";
}
function isModalPage(page) {
	return isPageResponse(page) && page.props["_inertiaui_modal"] !== void 0 && page.props["_inertiaui_modal"] !== null;
}
/**
* Fire the router's httpException event, which listeners may cancel to handle
* the response themselves.
*/
function fireHttpException(response) {
	return document.dispatchEvent(new CustomEvent("inertia:httpException", {
		cancelable: true,
		detail: { response }
	}));
}
/**
* Show a response that isn't an Inertia page in a dialog, like the router does,
* so errors from the server are visible during development.
*/
function showErrorDialog(data) {
	const html = typeof data === "string" ? data : `All Inertia requests must receive a valid Inertia response, however a plain JSON response was received.<hr>${JSON.stringify(data)}`;
	const page = document.createElement("html");
	page.innerHTML = html;
	page.querySelectorAll("a").forEach((a) => a.setAttribute("target", "_top"));
	const iframe = document.createElement("iframe");
	iframe.setAttribute("sandbox", "allow-scripts");
	Object.assign(iframe.style, {
		display: "block",
		boxSizing: "border-box",
		width: "100%",
		height: "100%",
		backgroundColor: "white",
		borderRadius: "5px"
	});
	const dialog = document.createElement("dialog");
	dialog.id = "inertia-error-dialog";
	Object.assign(dialog.style, {
		width: "calc(100vw - 100px)",
		height: "calc(100vh - 100px)",
		padding: "0",
		margin: "auto",
		border: "none",
		backgroundColor: "transparent"
	});
	dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
	dialog.addEventListener("close", () => dialog.remove());
	dialog.appendChild(iframe);
	document.body.prepend(dialog);
	dialog.showModal();
	iframe.srcdoc = page.outerHTML;
}
/**
* Pages fetched ahead of time by prefetch(), by method, URL, and data.
*/
var prefetchCache = new ResponseCache();
//#endregion
//#region ../common/stack.ts
var defaultGuardMessage = "You have unsaved changes. Do you want to discard them?";
/**
* Hooks the engine registers to keep the URL and history in step with the stack.
*/
var stackHooks = {
	closing: (_modal, _reason) => {},
	emptied: () => {},
	handOff: (_page) => {}
};
/**
* One modal in the stack: a page fetched from the server, or a local modal
* declared in a component. Its state goes from open to closing, while the
* leave transition plays, to closed, when it leaves the stack.
*/
var Modal$1 = class {
	id;
	name;
	page;
	/** The resolved component of a page modal or a component modal, as the framework adapter renders it. */
	component;
	props;
	config;
	navigate;
	state = "open";
	/** True while an instant modal waits for its page, and the adapter renders the loading panel. */
	loading;
	/** A local modal that stays mounted between opens, and opens as this same modal each time. */
	keepMounted;
	/** Resolves once the modal closes, after the before-close callbacks let it, with the reason and result. */
	closed;
	/** How the modal closed, from the moment it starts closing. */
	closeEvent = null;
	/** Set by the adapter while a component renders the modal and plays its transitions. */
	mounted = false;
	/** Whether the modal finished its enter transition, which the adapter reports with afterEnter(). */
	entered = false;
	/** Set by the adapter: an element inside the dialog that popovers can render into, so they show above it. */
	portalContainer = null;
	/** Set by the adapter while a ModalTitle renders: the id the aria-labelledby of the dialog points to. */
	labelledBy = null;
	/** Set by the adapter while a ModalDescription renders: the id the aria-describedby of the dialog points to. */
	describedBy = null;
	listeners = /* @__PURE__ */ new Map();
	beforeCloseCallbacks = /* @__PURE__ */ new Set();
	closeCallbacks = [];
	afterEnterCallbacks = [];
	afterLeaveCallbacks = [];
	polls = /* @__PURE__ */ new Set();
	guards = /* @__PURE__ */ new Set();
	guardRemovals = /* @__PURE__ */ new Set();
	/** Removes the callbacks and listeners of the visit that opened the modal. */
	visitCleanups = [];
	/** Counts the pages that replaced the modal's outside its reloads, such as a form that redirected to the modal's URL. */
	pageRevision = 0;
	/** Numbers the full reloads in the order they started, so one that finishes late doesn't undo a later one. */
	fullReloads = 0;
	shownFullReload = 0;
	resolveClosed = () => {};
	constructor(options) {
		this.id = options.id ?? generateId$1();
		this.name = options.name ?? null;
		this.page = options.page ?? null;
		this.component = options.component ?? null;
		this.props = options.page ? pageProps(options.page) : options.props ?? {};
		this.config = options.config ?? {};
		this.navigate = options.navigate ?? false;
		this.loading = options.loading ?? false;
		this.keepMounted = options.keepMounted ?? false;
		this.startVisit(options);
		Object.assign(this, {
			close: this.close.bind(this),
			resolve: this.resolve.bind(this),
			closeOnSuccess: this.closeOnSuccess.bind(this),
			guard: this.guard.bind(this),
			setOpen: this.setOpen.bind(this),
			afterEnter: this.afterEnter.bind(this),
			afterLeave: this.afterLeave.bind(this),
			on: this.on.bind(this),
			off: this.off.bind(this),
			emit: this.emit.bind(this),
			reload: this.reload.bind(this),
			poll: this.poll.bind(this),
			onBeforeClose: this.onBeforeClose.bind(this),
			getParentModal: this.getParentModal.bind(this),
			getChildModal: this.getChildModal.bind(this)
		});
	}
	get isOpen() {
		return this.state === "open";
	}
	get shouldRender() {
		return this.state !== "closed";
	}
	get index() {
		return stack.modals.indexOf(this);
	}
	get onTopOfStack() {
		return stack.top() === this;
	}
	get url() {
		return this.page?.url ?? null;
	}
	/** The id of the modal's title, which names the dialog. */
	get titleId() {
		return `${this.id}-title`;
	}
	/** The id of the modal's description, which describes the dialog. */
	get descriptionId() {
		return `${this.id}-description`;
	}
	getParentModal() {
		return stack.modals.slice(0, Math.max(this.index, 0)).reverse().find((modal) => modal.isOpen) ?? null;
	}
	getChildModal() {
		return this.index < 0 ? null : stack.modals.slice(this.index + 1).find((modal) => modal.isOpen) ?? null;
	}
	/**
	* Register a callback that may keep the modal open. Returns a function that removes it.
	*/
	onBeforeClose(callback) {
		this.beforeCloseCallbacks.add(callback);
		return () => this.beforeCloseCallbacks.delete(callback);
	}
	/**
	* Protect unsaved changes. While the callback returns true, closing the
	* modal or leaving the page asks the user with the confirm config, and
	* reloading or closing the tab asks with the browser's own dialog.
	* Returns a function that removes the guard.
	*/
	guard(isDirty, message = defaultGuardMessage) {
		const check = () => isDirty();
		const removeCallback = this.onBeforeClose(({ reason, cancelable }) => {
			if (!cancelable || !check()) return;
			return getConfig("confirm")(message, {
				modal: this,
				reason
			});
		});
		const releaseUnload = guardUnload();
		const remove = () => {
			if (this.guardRemovals.delete(remove)) {
				removeCallback();
				this.guards.delete(check);
				releaseUnload();
			}
		};
		this.guards.add(check);
		this.guardRemovals.add(remove);
		return remove;
	}
	/**
	* Whether a guard reports unsaved changes.
	*/
	isDirty() {
		return [...this.guards].some((check) => check());
	}
	/**
	* Close the modal and the modals stacked on it, top first. Resolves to
	* false when a beforeClose callback kept one of them open. Without async
	* callbacks, the state changes before this returns. The result goes to
	* this modal alone: the modals stacked on it close without one.
	*/
	close(reason = "programmatic", options = {}) {
		return Promise.resolve(this.closeNow(typeof reason === "string" ? reason : "programmatic", options));
	}
	/**
	* Close the modal with a result for the opener, like close('programmatic', { result }).
	*/
	resolve(result, options = {}) {
		return this.close("programmatic", {
			...options,
			result
		});
	}
	/**
	* Options for a form or request that close this modal once it succeeds, such as
	* form.post(url, modal.closeOnSuccess({ onError })). The other options pass
	* through, and their onSuccess runs first. The result may be a function of what
	* onSuccess receives. Guards don't ask, as the request just saved the changes.
	*/
	closeOnSuccess(options = {}) {
		const { result, ...rest } = options;
		const onSuccess = options.onSuccess;
		return {
			...rest,
			onSuccess: async (...args) => {
				const value = await onSuccess?.(...args);
				this.close("programmatic", {
					force: true,
					result: typeof result === "function" ? result(...args) : result
				});
				return value;
			}
		};
	}
	closeNow(reason, options) {
		if (this.state !== "open") return true;
		const child = this.getChildModal();
		if (child) return then(child.closeNow(reason, {
			...options,
			result: void 0
		}), (closed) => closed && this.closeNow(reason, options));
		return this.closeSelf(reason, options);
	}
	/**
	* Close this modal on its own, leaving the modals stacked on it open, such
	* as the modal an instant modal replaces once its page arrives.
	*
	* @internal
	*/
	closeSelf(reason, options = {}) {
		return then(this.allowsClose(reason, !options.force), (allowed) => {
			if (!allowed || this.state !== "open") return allowed;
			const event = {
				reason,
				result: options.result
			};
			this.state = "closing";
			this.closeEvent = event;
			this.stopPolls();
			this.closeCallbacks.splice(0).forEach((callback) => callback(event));
			this.resolveClosed(event);
			stack.notify();
			stackHooks.closing(this, reason);
			if (options.immediate || !this.mounted) this.afterLeave();
			return true;
		});
	}
	/**
	* Open a kept local modal again, with the props, config, and callbacks of the new visit.
	*
	* @internal
	*/
	reopen(options) {
		if (this.state === "closing") this.afterLeave();
		this.state = "open";
		this.closeEvent = null;
		this.props = options.props ?? {};
		this.config = options.config ?? {};
		this.startVisit(options);
	}
	startVisit(options) {
		this.closed = new Promise((resolve) => this.resolveClosed = resolve);
		this.entered = false;
		this.afterEnterCallbacks = options.onAfterEnter ? [options.onAfterEnter] : [];
		if (options.beforeClose) this.visitCleanups.push(this.onBeforeClose(options.beforeClose));
		if (options.onClose) this.closeCallbacks.push(options.onClose);
		if (options.onAfterLeave) this.afterLeaveCallbacks.push(options.onAfterLeave);
		if (options.onClosePrevented) this.visitCleanups.push(this.on("close-prevented", options.onClosePrevented));
		Object.entries(options.listeners ?? {}).forEach(([event, listener]) => this.visitCleanups.push(this.on(event, listener)));
	}
	setOpen(open) {
		if (!open) this.close();
	}
	/**
	* Called by the adapter once the enter transition finished. Only the first call counts.
	*/
	afterEnter() {
		if (this.entered || this.state !== "open") return;
		this.entered = true;
		this.afterEnterCallbacks.splice(0).forEach((callback) => callback());
		stack.notify();
	}
	/**
	* Called by the adapter once the leave transition finished. Removes the modal from the stack.
	*/
	afterLeave() {
		if (this.state !== "closing") return;
		this.state = "closed";
		this.visitCleanups.splice(0).forEach((cleanup) => cleanup());
		if (!this.keepMounted) {
			this.listeners.clear();
			this.guardRemovals.forEach((remove) => remove());
		}
		stack.remove(this);
		this.afterLeaveCallbacks.splice(0).forEach((callback) => callback());
	}
	on(event, callback) {
		const name = kebabCase(event);
		if (!this.listeners.has(name)) this.listeners.set(name, /* @__PURE__ */ new Set());
		this.listeners.get(name).add(callback);
		return () => this.off(event, callback);
	}
	off(event, callback) {
		const name = kebabCase(event);
		if (callback) this.listeners.get(name)?.delete(callback);
		else this.listeners.delete(name);
	}
	emit(event, ...args) {
		this.listeners.get(kebabCase(event))?.forEach((callback) => callback(...args));
	}
	/**
	* Reload the props of a page modal from its URL. Like a partial reload of
	* the main page, only and except reload some props, and props the server
	* marks as merge props are merged into the current ones.
	*/
	async reload(options = {}) {
		const page = this.page;
		if (!page) return;
		const partial = Boolean(options.only?.length || options.except?.length || options.reset?.length);
		const revision = this.pageRevision;
		const sequence = partial ? 0 : ++this.fullReloads;
		const left = () => this.state !== "open" || this.page?.component !== page.component || !samePath(this.page.url, page.url);
		options.onStart?.();
		try {
			const result = await requestPage({
				url: page.url,
				method: options.method ?? "get",
				data: options.data,
				headers: {
					...options.headers,
					[HEADER_MODAL]: this.id,
					...stack.baseUrl ? { [HEADER_BASE_URL]: stack.baseUrl } : {}
				},
				page,
				partial: partial ? {
					component: page.component,
					only: options.only,
					except: options.except,
					reset: options.reset
				} : void 0,
				progress: false,
				cancelled: left
			});
			if (!this.page || left()) return;
			if (result.type === "handled") {
				options.onError?.(result.error);
				return;
			}
			if (!(partial ? result.page.component === page.component : result.modal)) {
				stackHooks.handOff(result.page);
				return;
			}
			if (!partial && (this.pageRevision !== revision || sequence < this.shownFullReload)) return;
			const merged = mergePage(this.page, result.page, {
				partial,
				only: options.only,
				except: options.except,
				preserveErrors: options.preserveErrors
			});
			const reloadedPage = options.preserveUrl ? {
				...merged,
				url: this.page.url
			} : merged;
			if (partial) this.setPage(reloadedPage);
			else {
				this.shownFullReload = sequence;
				this.setPage(reloadedPage);
				this.loadDeferredProps();
			}
			options.onSuccess?.(this.props);
		} catch (error) {
			options.onError?.(error);
		} finally {
			options.onFinish?.();
		}
	}
	/**
	* Reload the modal's props on an interval while it is open.
	*/
	poll(interval, options = {}, { autoStart = true } = {}) {
		let timer = null;
		const stop = () => {
			if (timer !== null) {
				clearInterval(timer);
				this.polls.delete(timer);
				timer = null;
			}
		};
		const start = () => {
			stop();
			if (this.state === "open") {
				timer = setInterval(() => this.reload({
					preserveErrors: true,
					...options
				}), interval);
				this.polls.add(timer);
			}
		};
		if (autoStart) start();
		return {
			start,
			stop
		};
	}
	/**
	* Load the props the server deferred, one request per group.
	*/
	loadDeferredProps() {
		Object.values(this.page?.deferredProps ?? {}).forEach((group) => this.reload({
			only: group,
			preserveErrors: true
		}));
	}
	updatePage(page) {
		this.pageRevision++;
		this.setPage(page);
	}
	/**
	* Show the page a reload of the modal returned. Unlike a new page from
	* updatePage(), it leaves the other reloads in flight current.
	*/
	setPage(page) {
		this.page = page;
		this.props = pageProps(page);
		stack.notify();
	}
	updateProps(props) {
		this.props = {
			...this.props,
			...props
		};
		stack.notify();
	}
	/**
	* Run the before-close callbacks without closing. False when one kept the modal open.
	*
	* @internal
	*/
	allowsClose(reason, cancelable) {
		let cancelled = false;
		const callbacks = [...this.beforeCloseCallbacks];
		const event = {
			reason,
			cancelable,
			cancel: () => {
				cancelled = cancelable;
			}
		};
		const run = (from) => {
			for (let index = from; index < callbacks.length; index++) {
				const result = callbacks[index](event);
				if (result instanceof Promise) return result.then((value) => {
					cancelled ||= value === false && cancelable;
					return cancelled ? false : run(index + 1);
				});
				cancelled ||= result === false && cancelable;
				if (cancelled) return false;
			}
			return true;
		};
		return run(0);
	}
	stopPolls() {
		this.polls.forEach((timer) => clearInterval(timer));
		this.polls.clear();
	}
};
/**
* Continue with the value, synchronously when it isn't a promise.
*/
function then(value, callback) {
	return value instanceof Promise ? value.then(callback) : callback(value);
}
var unloadGuards = 0;
function onBeforeUnload(event) {
	if (stack.modals.some((modal) => modal.isOpen && modal.isDirty())) {
		event.preventDefault();
		event.returnValue = true;
	}
}
/**
* Listen to beforeunload while a guard exists, so pages without one stay eligible for the back/forward cache.
*/
function guardUnload() {
	if (unloadGuards++ === 0 && isBrowser) window.addEventListener("beforeunload", onBeforeUnload);
	return () => {
		if (--unloadGuards === 0 && isBrowser) window.removeEventListener("beforeunload", onBeforeUnload);
	};
}
/**
* The props a page modal's component receives: the page props without the modal metadata.
*/
function pageProps(page) {
	const { [MODAL_PROP]: _meta, ...props } = page.props;
	return props;
}
/**
* The open modals, from bottom to top. Adapters subscribe to re-render when
* the stack or one of its modals changes.
*/
var ModalStack$1 = class {
	modals = [];
	/** The URL of the page beneath the modals, without the modal URL that may show in the address bar. */
	baseUrl = null;
	version = 0;
	listeners = /* @__PURE__ */ new Set();
	localModals = /* @__PURE__ */ new Map();
	/** The modal of each kept local modal, which opens again instead of a new one. */
	keptModals = /* @__PURE__ */ new Map();
	subscribe = (listener) => {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	};
	getVersion = () => this.version;
	notify() {
		this.version++;
		this.listeners.forEach((listener) => listener());
	}
	/**
	* The open modal on top, which handles Escape, focus, and outside clicks.
	*/
	top() {
		return [...this.modals].reverse().find((modal) => modal.isOpen) ?? null;
	}
	find(id) {
		return this.modals.find((modal) => modal.id === id) ?? null;
	}
	hasOpenModals() {
		return this.modals.some((modal) => modal.isOpen);
	}
	add(modal, index = this.modals.length) {
		this.modals.splice(index, 0, modal);
		if (modal.keepMounted && modal.name) this.keptModals.set(modal.name, modal);
		this.notify();
		return modal;
	}
	remove(modal) {
		const index = this.modals.indexOf(modal);
		if (index === -1) return;
		this.modals.splice(index, 1);
		if (this.modals.length === 0) {
			this.baseUrl = null;
			stackHooks.emptied();
		}
		this.notify();
	}
	/**
	* Close every modal, top first.
	*/
	closeAll(reason = "programmatic", options = {}) {
		const bottom = this.modals.find((modal) => modal.isOpen);
		return bottom ? bottom.close(reason, options) : Promise.resolve(true);
	}
	/**
	* Ask the before-close callbacks of the modals, top first, whether they may
	* close, without closing them. False once one of them keeps its modal open.
	*/
	allowClose(modals, reason) {
		const ask = (index) => index < 0 ? true : then(modals[index].allowsClose(reason, true), (allowed) => allowed && ask(index - 1));
		return ask(modals.length - 1);
	}
	registerLocalModal(name, { keepMounted = false } = {}) {
		this.localModals.set(name, {
			count: (this.localModals.get(name)?.count ?? 0) + 1,
			keepMounted
		});
		return () => {
			const count = (this.localModals.get(name)?.count ?? 1) - 1;
			if (count > 0) this.localModals.set(name, {
				count,
				keepMounted: this.localModals.get(name).keepMounted
			});
			else {
				this.localModals.delete(name);
				this.keptModals.delete(name);
			}
		};
	}
	hasLocalModal(name) {
		return this.localModals.has(name);
	}
	/**
	* Whether the declaration of a local modal keeps it mounted between opens.
	*/
	keepsMounted(name) {
		return this.localModals.get(name)?.keepMounted ?? false;
	}
	/**
	* The modal of a kept local modal, open or closed, once it opened.
	*/
	keptModal(name) {
		return this.keptModals.get(name) ?? null;
	}
	/**
	* Remove every modal at once, without transitions or callbacks. For tests and teardown.
	*/
	reset() {
		this.modals = [];
		this.baseUrl = null;
		this.keptModals.clear();
		this.notify();
	}
};
var stack = new ModalStack$1();
//#endregion
//#region ../common/dialog.ts
/**
* The attribute on the panel while it shows that a close was prevented, which the theme pulses.
*/
var CLOSE_PREVENTED_ATTRIBUTE = "data-close-prevented";
/**
* The attribute on the document element while a blocking modal is open.
*/
var OPEN_ATTRIBUTE = "data-inertiaui-modal-open";
/**
* Close the modal on Escape, a click outside it, or a swipe. When an option
* or a beforeClose callback keeps it open, the modal emits close-prevented
* and the panel gets data-close-prevented until its animation finishes.
*/
function dismiss(modal, reason, options, panel) {
	const preventedBy = options.closeExplicitly ? "closeExplicitly" : reason === "escape" ? !options.closeOnEscape && "closeOnEscape" : reason === "outside" && !options.closeOnClickOutside && "closeOnClickOutside";
	if (preventedBy) {
		preventClose(modal, {
			reason,
			preventedBy
		}, panel);
		return;
	}
	modal.close(reason).then((closed) => {
		if (!closed && modal.isOpen) preventClose(modal, {
			reason,
			preventedBy: "beforeClose"
		}, panel);
	});
}
var pulses = /* @__PURE__ */ new WeakMap();
function preventClose(modal, event, panel) {
	modal.emit("close-prevented", event);
	if (!panel) return;
	const pulse = {};
	pulses.set(panel, pulse);
	panel.removeAttribute(CLOSE_PREVENTED_ATTRIBUTE);
	const running = panel.getAnimations?.() ?? [];
	panel.setAttribute(CLOSE_PREVENTED_ATTRIBUTE, event.reason);
	const started = (panel.getAnimations?.() ?? []).filter((animation) => !running.includes(animation));
	Promise.allSettled(started.map((animation) => animation.finished)).then(() => {
		if (pulses.get(panel) === pulse) panel.removeAttribute(CLOSE_PREVENTED_ATTRIBUTE);
	});
}
/**
* The element of a focus option inside the root: the first match of a selector, or the element itself.
*/
function focusTarget(target, root) {
	if (!target) return null;
	return typeof target === "string" ? root.querySelector(target) : root.contains(target) ? target : null;
}
var handedFocus = /* @__PURE__ */ new WeakMap();
/**
* Focus the final focus element of a modal that left, or hand it to the modal
* beneath that closes along, such as on closeModal(all: true). That modal
* still makes the page inert, so the element can't take focus before it left.
* The elements handed from above go first, and the next one takes focus when
* one can't, such as an element inside a modal that closed along. Call before
* the modal leaves the stack.
*/
function focusAfterLeave(modal, target) {
	const own = focusTarget(target, document);
	const elements = [...handedFocus.get(modal) ?? [], ...own ? [own] : []];
	const beneath = stack.modals.slice(0, Math.max(modal.index, 0)).reverse().find((other) => other.state === "closing");
	handedFocus.delete(modal);
	if (elements.length > 0 && beneath) {
		handedFocus.set(beneath, elements);
		return () => {};
	}
	return () => elements.some((element) => {
		element.focus({ preventScroll: true });
		return document.activeElement === element;
	});
}
var blockingModals$1 = /* @__PURE__ */ new Set();
var unsubscribe$1 = null;
var removal;
/**
* Count the modal as blocking the page, until the returned function is
* called. The document element has data-inertiaui-modal-open while one of
* the blocking modals is open.
*/
function trackBlockingModal(modal) {
	blockingModals$1.add(modal);
	unsubscribe$1 ??= stack.subscribe(syncOpenState);
	syncOpenState();
	return () => {
		blockingModals$1.delete(modal);
		syncOpenState();
		if (blockingModals$1.size === 0) {
			unsubscribe$1?.();
			unsubscribe$1 = null;
		}
	};
}
/**
* Whether no other open modal blocks the page, so the backdrop leaves along with this one.
*/
function isLastBlockingModal(modal) {
	return blockingModals$1.has(modal) && ![...blockingModals$1].some((other) => other !== modal && other.isOpen);
}
function syncOpenState() {
	clearTimeout(removal);
	if ([...blockingModals$1].some((modal) => modal.isOpen)) {
		document.documentElement.setAttribute(OPEN_ATTRIBUTE, "");
		return;
	}
	removal = setTimeout(() => document.documentElement.removeAttribute(OPEN_ATTRIBUTE));
}
//#endregion
//#region ../common/setup.ts
/**
* Whether the router renders a modal page as the main page, with the skeleton.
* The modal on top loads the deferred props of that page itself.
*/
var mainPage = { isModal: false };
/**
* Wrap the app's page resolver so a modal page rendered as the main page,
* on a direct visit to a modal URL, renders the skeleton while the modal
* opens on top and the page beneath it loads. Resolving a modal component
* without a page, as the modal stack does, still returns the component.
*/
function resolveWithSkeleton(resolve, skeleton) {
	return (name, page) => {
		if (!page) return resolve(name, page);
		mainPage.isModal = isModalPage(page);
		return mainPage.isModal ? skeleton() : resolve(name, page);
	};
}
/**
* The component to render first: the skeleton when the initial page is a modal page.
*/
function initialComponentFor(page, initialComponent, skeleton) {
	mainPage.isModal = isModalPage(page);
	return mainPage.isModal ? skeleton() : initialComponent;
}
//#endregion
//#region ../common/engine.ts
/**
* The key under the main page's remembered state that holds the navigate
* modals of a history entry, so Back and Forward can restore them.
*/
var HISTORY_KEY = "_inertiaui_modal";
/**
* How many modal routes may open beneath each other on a direct visit.
*/
var MAX_NESTED_BASES = 5;
var state = {
	installed: false,
	/** The main page, as the router last rendered it. */
	page: null,
	/** The last main page that wasn't a modal page. */
	previousPage: null,
	/** The URL of the page beneath the modals, kept until the history is in step after they close. */
	baseUrl: null,
	/** The navigate modals the current history entry holds. */
	history: [],
	historyDirty: false,
	historySyncScheduled: false,
	/** The step back over the entries of closed modals that the browser hasn't taken yet, and the page it leaves. */
	expectingBack: null,
	/** Router visits made by the engine itself, such as loading the page beneath a direct visit. */
	ownVisits: /* @__PURE__ */ new Set(),
	pushedVisits: /* @__PURE__ */ new Set(),
	/** The main page when each visit started, to tell whether the visit rendered a page. */
	visitPages: /* @__PURE__ */ new Map(),
	/** The form submission in flight, and the modal page it landed on while the page it was submitted from kept rendering, see keepPageBeneath(). */
	submission: null,
	/** A visit the user confirmed to leave guarded modals for, made again after an async confirm. */
	approvedVisit: false,
	/** Going forward again after the user chose to stay on Back, so the popstate it causes is skipped. */
	restoringEntry: false,
	/** A popstate the user confirmed after an async confirm, dispatched again for the router. */
	replayingPopstate: false
};
/**
* Connect the modal stack to the router: follow the main page, keep history
* in step with navigate modals, open modals from modal pages, and close them
* when the user leaves the page beneath them. Runs once, in the browser,
* before the router initializes, so it sees the initial navigate event and
* handles popstate before the router does.
*/
function install({ initialPage }) {
	trackPage(initialPage);
	if (state.installed || !isBrowser) return;
	state.installed = true;
	const { router, http } = inertia;
	stackHooks.closing = (modal, reason) => {
		if (modal.navigate && reason !== "back" && reason !== "navigation") scheduleHistorySync();
	};
	stackHooks.handOff = handOff;
	window.addEventListener("popstate", onPopstate, { capture: true });
	http.onRequest((config) => {
		const baseUrl = currentBaseUrl();
		if (baseUrl && stack.hasOpenModals() && getHeader(config.headers, "X-Inertia") !== void 0 && getHeader(config.headers, "X-InertiaUI-Modal-Base-Url") === void 0) config.headers = {
			...config.headers,
			[HEADER_BASE_URL]: baseUrl
		};
		return config;
	});
	router.on("before", (event) => onBeforeVisit(event.detail.visit));
	router.on("start", (event) => onStartVisit(event.detail.visit));
	router.on("navigate", (event) => onNavigate(event.detail.page, event.detail.type));
	router.on("success", (event) => trackPage(event.detail.page));
	router.on("error", (event) => event.detail.page && trackPage(event.detail.page));
	router.on("clientVisit", (event) => trackPage(event.detail.page));
	router.on("finish", (event) => onFinishVisit(event.detail.visit));
	router.on("flash", (event) => handleCloseFlash(event.detail.flash));
}
/**
* Open a modal from a URL, a local modal from #name, or a component with a
* Modal or HeadlessModal at its root.
*/
async function visitModal(href, options = {}) {
	if (!isBrowser) throw new Error("Modals open in the browser only, so visitModal() can't run during server-side rendering.");
	if (!state.installed) throw new Error("Inertia Modal is not set up. Pass withModal to the withApp option of createInertiaApp(), or render ModalRoot in your setup.");
	if (typeof href !== "string") return openComponentModal(href, options);
	if (href.startsWith("#")) return openLocalModal(href.substring(1), options);
	const method = options.method ?? "get";
	const [url, data] = prepareRequest(href, method, options.data ?? {}, options.queryStringArrayFormat);
	const id = generateId$1();
	options.onStart?.();
	const cached = prefetchCache.get(ResponseCache.key(method, url, data));
	let page = cached?.response;
	let isModal = true;
	const loading = !page && options.instant ? openLoadingModal(id, options) : null;
	if (!page) {
		const request = requestPage({
			url,
			method,
			data,
			headers: {
				...options.headers,
				[HEADER_MODAL]: id,
				...baseUrlHeader()
			},
			page: state.page,
			progress: options.progress ?? (loading ? false : getConfig("progress"))
		}).catch((error) => ({
			type: "handled",
			error
		}));
		const result = loading ? await Promise.race([request, loading.closed.then(() => null)]) : await request;
		if (!result) return loading;
		if (result.type === "handled") {
			loading?.close("error", { force: true });
			options.onError?.(result.error);
			throw result.error;
		}
		page = result.page;
		isModal = result.modal;
	}
	handleCloseFlash(page.flash, loading);
	if (!isModal) {
		handOff(page);
		const error = /* @__PURE__ */ new Error(`The response of ${url} is not a modal, so it was rendered as a page.`);
		options.onError?.(error);
		throw error;
	}
	options.onSuccess?.();
	const modal = loading ? await showLoadedPage(loading, page, options) : await openPage(page, {
		...options,
		id
	});
	if (cached?.stale) modal.reload();
	return modal;
}
/**
* Fetch a modal ahead of time, so opening it doesn't wait for the server.
*/
function prefetch(href, options = {}) {
	if (href.startsWith("#")) return Promise.resolve();
	const method = options.method ?? "get";
	const [url, data] = prepareRequest(href, method, options.data ?? {}, options.queryStringArrayFormat);
	const key = ResponseCache.key(method, url, data);
	if (prefetchCache.get(key)?.stale === false) return Promise.resolve();
	const inFlight = prefetchCache.getInFlight(key);
	if (inFlight) return inFlight.then(() => {});
	options.onPrefetching?.();
	const request = requestPage({
		url,
		method,
		data,
		headers: {
			...options.headers,
			[HEADER_MODAL]: generateId$1(),
			...baseUrlHeader()
		},
		page: state.page,
		progress: false,
		silent: true
	}).then((result) => {
		if (result.type !== "page" || !result.modal) throw result.type === "handled" ? result.error : /* @__PURE__ */ new Error(`The response of ${url} is not a modal.`);
		prefetchCache.set(key, result.page, options.cacheFor ?? 3e4, options.cacheTags);
		options.onPrefetched?.();
		return result.page;
	}).finally(() => prefetchCache.deleteInFlight(key));
	prefetchCache.setInFlight(key, request);
	return request.then(() => {}, () => {});
}
/**
* Remove prefetched modals cached with any of the given tags, or all of them.
*/
function flushPrefetchedModals(cacheTags) {
	prefetchCache.flush(cacheTags);
}
/**
* Put a modal page on the stack.
*/
async function openPage(page, options = {}) {
	const component = await inertia.router.resolveComponent(page.component);
	const meta = page.props["_inertiaui_modal"] ?? {
		baseUrl: null,
		replace: false
	};
	const navigate = options.navigate ?? getConfig("navigate");
	rememberBaseUrl(meta.baseUrl);
	const modal = new Modal$1({
		...visitCallbacks(options),
		id: options.id,
		page,
		component,
		config: options.config,
		navigate
	});
	const replaced = options.index === void 0 && (options.replace ?? meta.replace) ? stack.top() : null;
	if (replaced) {
		replaceWith(replaced, modal);
		replaced.close("replace", { force: true });
	}
	stack.add(modal, options.index);
	modal.loadDeferredProps();
	if (navigate && options.pushHistory !== false) scheduleHistorySync();
	return modal;
}
/**
* The callbacks and listeners of a visit, which the modal it opens calls.
*/
function visitCallbacks(options) {
	return {
		beforeClose: options.beforeClose,
		onClose: options.onClose,
		onClosePrevented: options.onClosePrevented,
		onAfterEnter: options.onAfterEnter,
		onAfterLeave: options.onAfterLeave,
		listeners: options.listeners
	};
}
/**
* Let a navigate modal take over the history entry of the navigate modal it replaces.
*/
function replaceWith(replaced, modal) {
	if (modal.navigate && replaced.navigate) {
		state.history = state.history.map((link) => link.id === replaced.id ? {
			...link,
			id: modal.id
		} : link);
		state.historyDirty = true;
	}
}
/**
* Put an instant modal on the stack, in its loading state, until its page arrives.
*/
function openLoadingModal(id, options) {
	rememberBaseUrl(null);
	return stack.add(new Modal$1({
		...visitCallbacks(options),
		id,
		loading: true,
		config: options.config,
		navigate: options.navigate ?? getConfig("navigate")
	}));
}
/**
* Show the page of an instant modal in place of its loading panel. A modal
* that replaces the top one does so now, as the modal it replaces stayed
* open beneath the loading panel.
*/
async function showLoadedPage(modal, page, options) {
	const component = await inertia.router.resolveComponent(page.component);
	if (!modal.isOpen) return modal;
	const meta = page.props["_inertiaui_modal"] ?? {
		baseUrl: null,
		replace: false
	};
	const replaced = options.replace ?? meta.replace ? modal.getParentModal() : null;
	rememberBaseUrl(meta.baseUrl);
	if (replaced) {
		replaceWith(replaced, modal);
		replaced.closeSelf("replace", { force: true });
	}
	modal.component = component;
	modal.loading = false;
	modal.updatePage(page);
	modal.loadDeferredProps();
	if (modal.navigate) scheduleHistorySync();
	return modal;
}
function openLocalModal(name, options) {
	if (!stack.hasLocalModal(name)) return Promise.reject(/* @__PURE__ */ new Error(`The local modal "${name}" has not been registered.`));
	const kept = stack.keepsMounted(name) ? stack.keptModal(name) : null;
	if (kept?.isOpen) return Promise.resolve(kept);
	rememberBaseUrl(null);
	const modal = kept ?? new Modal$1({
		...visitCallbacks(options),
		name,
		props: options.props ?? {},
		config: options.config,
		keepMounted: stack.keepsMounted(name)
	});
	kept?.reopen({
		...visitCallbacks(options),
		props: options.props,
		config: options.config
	});
	if (options.replace) stack.top()?.close("replace", { force: true });
	return Promise.resolve(stack.add(modal));
}
/**
* Open a component, with a Modal or HeadlessModal at its root, as a modal without a URL.
*/
function openComponentModal(component, options) {
	rememberBaseUrl(null);
	const modal = new Modal$1({
		...visitCallbacks(options),
		component,
		props: options.props ?? {},
		config: options.config
	});
	if (options.replace) stack.top()?.close("replace", { force: true });
	return Promise.resolve(stack.add(modal));
}
/**
* Remember the URL of the page beneath the first modal that opens.
*/
function rememberBaseUrl(fromServer) {
	if (stack.baseUrl) return;
	stack.baseUrl = (state.page && !isModalPage(state.page) ? state.page.url : null) ?? fromServer;
	state.baseUrl = stack.baseUrl;
}
function currentBaseUrl() {
	return stack.baseUrl ?? state.baseUrl;
}
function baseUrlHeader() {
	const baseUrl = stack.hasOpenModals() ? currentBaseUrl() : state.page && !isModalPage(state.page) ? state.page.url : null;
	return baseUrl ? { [HEADER_BASE_URL]: baseUrl } : {};
}
function trackPage(page) {
	state.page = page;
	const submission = state.submission;
	if (submission?.landed && (isModalPage(page) || page.component !== submission.component || !sameUrl(page.url, submission.landed.url))) submission.landed = null;
	if (!isModalPage(page)) {
		const landed = submission?.landed;
		const baseUrl = landed ? landed.props[MODAL_PROP].baseUrl : stack.hasOpenModals() ? currentBaseUrl() : null;
		state.previousPage = baseUrl ? {
			...page,
			url: baseUrl
		} : page;
	}
}
/**
* Close modals as the server asked with closeModal(): the top modals, top
* first, with the result for the lowest of them, whose opener continues.
* An instant modal that the response is for stays open.
*/
function handleCloseFlash(flash, keep = null) {
	const instruction = flash?.[CLOSE_FLASH];
	const close = instruction === "top" ? { levels: 1 } : instruction === "all" ? { all: true } : instruction;
	if (!close || typeof close !== "object") return;
	const open = stack.modals.filter((modal) => modal.isOpen && modal !== keep);
	const closing = close.all ? open : open.slice(-Math.max(close.levels ?? 1, 1));
	closing.reverse().forEach((modal, index) => modal.closeSelf("server", {
		force: true,
		result: index === closing.length - 1 ? close.result : void 0
	}));
}
/**
* Render a page the server returned to a modal request as the main page,
* such as the login page after the session expired.
*/
function handOff(page) {
	stack.closeAll("navigation", {
		force: true,
		immediate: true
	});
	const { flash, ...rest } = page;
	inertia.router.push({
		...rest,
		flash: flash ?? {},
		preserveScroll: false,
		preserveState: false
	});
}
function onBeforeVisit(visit) {
	if (state.ownVisits.has(visit.id)) return;
	if (visit.deferredProps && mainPage.isModal) return false;
	if (leavesModals(visit)) {
		const allowed = stack.allowClose(openModals(), "navigation");
		if (allowed instanceof Promise) {
			allowed.then((confirmed) => confirmed && replayVisit(visit));
			return false;
		}
		if (!allowed) return false;
	}
	state.visitPages.set(visit.id, state.page);
	if (visit.async) {
		const baseUrl = stack.hasOpenModals() || state.expectingBack ? currentBaseUrl() : null;
		const modalUrls = [state.page?.url, ...openModals().map((modal) => modal.url)];
		if (baseUrl && !sameUrl(visit.url, baseUrl) && modalUrls.some((url) => sameUrl(visit.url, url))) {
			visit.url = toUrl(baseUrl);
			visit.preserveUrl = true;
		}
		return;
	}
	if (stack.modals.some((modal) => modal.isOpen && modal.navigate)) visit.replace = true;
	if (!visit.replace && !sameUrl(visit.url, window.location.href)) state.pushedVisits.add(visit.id);
}
/**
* A form submission keeps the state of the page it's made from, so that page
* also stays beneath a modal page the submission lands on. Its own
* onBeforeUpdate callback gets the page the router is about to render, once
* the request is under way. A GET visit renders that page anew, and its
* response may come from the prefetch cache, which must stay as it is.
*/
function onStartVisit(visit) {
	if (visit.async || visit.prefetch || visit.preserveState !== true || ["get", "query"].includes(visit.method) || state.ownVisits.has(visit.id)) return;
	const submission = {
		id: visit.id,
		landed: null,
		component: null
	};
	const onBeforeUpdate = visit.onBeforeUpdate;
	state.submission = submission;
	visit.onBeforeUpdate = (page) => {
		onBeforeUpdate(page);
		if (state.submission === submission) keepPageBeneath(page, submission);
	};
}
/**
* Whether a visit leaves the page beneath the modals, so they close once it
* lands. A visit that submits data may redirect back, so the server decides,
* as it does for a visit to the URL of an open modal or the page beneath.
*/
function leavesModals(visit) {
	if (state.approvedVisit || visit.async || visit.prefetch || visit.method !== "get" || !stack.hasOpenModals()) return false;
	return !samePath(visit.url, currentBaseUrl()) && !openModals().some((modal) => samePath(modal.url, visit.url));
}
/**
* Make a visit again, once the user confirmed to leave the guarded modals with an async confirm.
*/
function replayVisit(visit) {
	const { id: _id, cancelled: _cancelled, completed: _completed, interrupted: _interrupted, url, ...options } = visit;
	state.approvedVisit = true;
	try {
		inertia.router.visit(url, options);
	} finally {
		state.approvedVisit = false;
	}
}
function openModals() {
	return stack.modals.filter((modal) => modal.isOpen);
}
/**
* After a visit by the router: open the modal it landed on, keep the modals
* when it landed back on the page beneath them, or close them when it left.
*/
function onFinishVisit(visit) {
	const own = state.ownVisits.delete(visit.id);
	const pushed = state.pushedVisits.delete(visit.id);
	const pageAtStart = state.visitPages.get(visit.id);
	const submission = state.submission?.id === visit.id ? state.submission : null;
	state.visitPages.delete(visit.id);
	if (submission) state.submission = null;
	if (visit.completed && visit.invalidateCacheTags?.length) prefetchCache.flush(visit.invalidateCacheTags);
	if (own || visit.async || !visit.completed || !state.page || state.page === pageAtStart) return;
	const page = submission?.landed ?? state.page;
	if (isModalPage(page)) {
		landOnModalPage(page, { pushed });
		return;
	}
	if (!stack.hasOpenModals()) return;
	const baseUrl = currentBaseUrl();
	if (baseUrl && samePath(page.url, baseUrl)) {
		stack.baseUrl = state.baseUrl = page.url;
		if (state.history.length > 0) {
			state.historyDirty = true;
			scheduleHistorySync();
		}
		return;
	}
	stack.closeAll("navigation", {
		force: true,
		immediate: true
	});
	state.history = [];
}
function onNavigate(page, type) {
	trackPage(page);
	if (type === "initial" && isModalPage(page)) landOnModalPage(page, { pushed: false });
	else if (type === "history") restoreFromHistory(page);
}
/**
* A form submission landed on a modal page over the page it was submitted
* from, such as a login form that redirects to a two-factor modal. Render
* that page in place of the modal page, instead of the skeleton, so it keeps
* its state, as on a submission that redirects back to it. It takes the URL,
* the shared props, and the flash data of the response. The modal opens on
* top of it once the visit finishes.
*/
function keepPageBeneath(page, submission) {
	const beneath = state.page && !isModalPage(state.page) ? state.previousPage : null;
	const meta = isModalPage(page) ? page.props[MODAL_PROP] : null;
	if (!beneath || !meta?.baseUrl || !samePath(meta.baseUrl, beneath.url)) return;
	const landed = { ...page };
	const { [HISTORY_KEY]: _snapshot, ...remembered } = beneath.rememberedState ?? {};
	Object.keys(page).forEach((key) => delete page[key]);
	Object.assign(page, beneath, {
		url: landed.url,
		props: {
			...beneath.props,
			...sharedPropsOf(landed)
		},
		flash: landed.flash,
		clearHistory: landed.clearHistory,
		encryptHistory: landed.encryptHistory,
		deferredProps: void 0,
		rememberedState: Object.fromEntries(Object.keys(remembered).map((key) => [key, inertia.router.restore(key)]))
	});
	submission.landed = landed;
	submission.component = beneath.component;
}
/**
* The router rendered a modal page as the main page, on a direct visit or a
* visit by the router. The adapter renders the skeleton for it, while the
* modal opens on top and the page beneath it loads.
*/
function landOnModalPage(page, { pushed }) {
	const meta = page.props[MODAL_PROP];
	const stacks = stack.hasOpenModals() && meta.baseUrl !== null && samePath(meta.baseUrl, currentBaseUrl());
	if (!stacks) {
		stack.closeAll("navigation", {
			force: true,
			immediate: true
		});
		stack.baseUrl = state.baseUrl = meta.baseUrl;
		state.history = [];
	}
	const previous = state.previousPage;
	const top = stacks ? stack.top() : null;
	if (previous && top?.page && top.page.component === page.component && sameUrl(top.page.url, page.url)) {
		top.updatePage(page);
		top.loadDeferredProps();
		restoreBasePage(previous, top.navigate ? page : {
			...page,
			url: currentBaseUrl() ?? previous.url
		});
		return;
	}
	const id = generateId$1();
	state.history = [...state.history, {
		id,
		pushed
	}];
	state.historyDirty = true;
	openPage(page, {
		id,
		navigate: true,
		pushHistory: false
	}).then(() => {
		if (!meta.baseUrl) return;
		if (previous && samePath(previous.url, meta.baseUrl)) restoreBasePage(previous, page);
		else loadBasePage(meta.baseUrl, page.url, [toPath(page.url, { hash: false })]);
	});
}
/**
* Render the page that was beneath the modals again, without a request, with
* the URL of the page that landed in the address bar. The props shared with
* every page, such as the user and flash messages, come from the page that landed.
*/
function restoreBasePage(base, landed) {
	const { flash: _flash, ...page } = base;
	state.historyDirty = false;
	inertia.router.replace({
		...page,
		props: {
			...page.props,
			...sharedPropsOf(landed)
		},
		url: landed.url,
		deferredProps: void 0,
		preserveScroll: true,
		preserveState: !!state.page && !isModalPage(state.page),
		rememberedState: rememberedStateWith(state.history)
	});
}
/**
* The props of a page that every page shares, such as the user and flash messages.
*/
function sharedPropsOf(page) {
	return Object.fromEntries((page.sharedProps ?? []).filter((key) => key in page.props).map((key) => [key, page.props[key]]));
}
/**
* Load the page beneath a modal that opened on a direct visit. The modal URL
* stays in the address bar. When the base URL is itself a modal route, that
* modal opens beneath the others and its own base URL loads next.
*/
function loadBasePage(baseUrl, url, visited) {
	inertia.router.visit(baseUrl, {
		replace: true,
		preserveUrl: true,
		preserveScroll: true,
		onBefore: (visit) => {
			state.ownVisits.add(visit.id);
		},
		onSuccess: (response) => {
			const page = {
				...response,
				url: toPath(baseUrl)
			};
			if (!isModalPage(page)) {
				stack.baseUrl = state.baseUrl = toPath(baseUrl);
				state.historyDirty = true;
				syncHistory();
				return;
			}
			const meta = page.props[MODAL_PROP];
			const bottom = stack.modals.findIndex((modal) => modal.isOpen);
			const id = generateId$1();
			state.history = [{
				id,
				pushed: false
			}, ...state.history];
			stack.baseUrl = state.baseUrl = meta.baseUrl;
			openPage(page, {
				id,
				navigate: true,
				index: Math.max(bottom, 0),
				pushHistory: false
			}).then(() => {
				const next = meta.baseUrl ? toPath(meta.baseUrl, { hash: false }) : null;
				if (next && !visited.includes(next) && visited.length < MAX_NESTED_BASES) loadBasePage(next, url, [...visited, next]);
			});
		}
	});
}
/**
* The router restored a history entry: open and close modals to match it.
*/
function restoreFromHistory(page) {
	state.expectingBack = null;
	if (isModalPage(page)) {
		landOnModalPage(page, { pushed: false });
		return;
	}
	const snapshot = snapshotOf(page);
	if (!snapshot) {
		stack.closeAll("back", {
			force: true,
			immediate: true
		});
		state.history = [];
		return;
	}
	if (!samePath(snapshot.baseUrl, currentBaseUrl())) stack.closeAll("back", {
		force: true,
		immediate: true
	});
	reconcile(snapshot);
}
/**
* Close the modals a history entry doesn't hold, then open the ones it holds that aren't open.
*/
function reconcile(snapshot) {
	const open = stack.modals.filter((modal) => modal.isOpen);
	let matching = 0;
	while (matching < open.length && matching < snapshot.modals.length && open[matching].id === snapshot.modals[matching].id) matching++;
	stack.baseUrl = state.baseUrl = snapshot.baseUrl;
	state.history = snapshot.modals.map(({ id, pushed }) => ({
		id,
		pushed
	}));
	state.historyDirty = false;
	open[matching]?.close("back", { force: true });
	snapshot.modals.slice(matching).reduce((previous, modal) => previous.then(() => openPage(modal.page, {
		id: modal.id,
		config: modal.config,
		navigate: true,
		pushHistory: false
	})), Promise.resolve());
}
/**
* Handle Back and Forward between history entries of the same page beneath
* the modals, so the page keeps its state and its current props instead of
* the router rendering the props the entry holds from earlier.
*/
function onPopstate(event) {
	if (state.restoringEntry) {
		state.restoringEntry = false;
		event.stopImmediatePropagation();
		return;
	}
	const back = state.expectingBack;
	if (back?.page && state.page && (state.page.component !== back.page.component || !sameUrl(state.page.url, back.page.url))) {
		event.stopImmediatePropagation();
		state.expectingBack = null;
		state.restoringEntry = true;
		window.history.go(back.steps);
		return;
	}
	if (!state.expectingBack && !state.replayingPopstate && !allowsHistoryNavigation(event)) {
		event.stopImmediatePropagation();
		return;
	}
	const target = event.state?.page;
	const current = state.page;
	const expectingBack = state.expectingBack;
	if (!target || !current || isModalPage(current)) return;
	let url;
	let rememberedState;
	let snapshot = null;
	if (target instanceof ArrayBuffer) {
		url = toPath(window.location.href);
		if (!expectingBack && !(stack.hasOpenModals() && sameUrl(url, currentBaseUrl()))) return;
		rememberedState = rememberedStateWith(expectingBack ? state.history : []);
	} else {
		if (typeof target.component !== "string") return;
		snapshot = snapshotOf(target);
		const baseUrl = snapshot?.baseUrl ?? target.url;
		if (!(target.component === current.component && sameUrl(baseUrl, currentBaseUrl() ?? current.url)) || !expectingBack && !stack.hasOpenModals() && !snapshot) return;
		url = target.url;
		rememberedState = target.rememberedState ?? {};
	}
	event.stopImmediatePropagation();
	state.expectingBack = null;
	inertia.router.replace({
		url,
		preserveScroll: true,
		preserveState: true,
		rememberedState
	});
	if (expectingBack) return;
	if (snapshot) reconcile(snapshot);
	else {
		stack.closeAll("back", { force: true });
		state.history = [];
	}
}
/**
* Ask the before-close callbacks, such as guards, of the modals a history
* entry closes. When they keep a modal open, go forward to the entry the
* user left again. After an async confirm, dispatch the popstate again once
* the user confirmed.
*/
function allowsHistoryNavigation(event) {
	const closing = modalsClosedBy(event.state?.page);
	const allowed = closing.length > 0 ? stack.allowClose(closing, "back") : true;
	if (allowed === true) return true;
	const stay = () => {
		state.restoringEntry = true;
		window.history.go(1);
	};
	if (allowed === false) stay();
	else allowed.then((confirmed) => {
		if (!confirmed) {
			stay();
			return;
		}
		state.replayingPopstate = true;
		try {
			window.dispatchEvent(new PopStateEvent("popstate", { state: event.state }));
		} finally {
			state.replayingPopstate = false;
		}
	});
	return false;
}
/**
* The open modals that restoring a history entry closes.
*/
function modalsClosedBy(target) {
	const open = openModals();
	if (open.length === 0 || target === void 0 || target === null) return [];
	if (target instanceof ArrayBuffer || typeof target.component !== "string") return open;
	const page = target;
	if (isModalPage(page)) {
		const meta = page.props[MODAL_PROP];
		return meta.baseUrl !== null && samePath(meta.baseUrl, currentBaseUrl()) ? [] : open;
	}
	const snapshot = snapshotOf(page);
	if (!snapshot || page.component !== state.page?.component || !samePath(snapshot.baseUrl, currentBaseUrl())) return open;
	let matching = 0;
	while (matching < open.length && matching < snapshot.modals.length && open[matching].id === snapshot.modals[matching].id) matching++;
	return open.slice(matching);
}
function scheduleHistorySync() {
	if (!state.historySyncScheduled) {
		state.historySyncScheduled = true;
		queueMicrotask(syncHistory);
	}
}
/**
* Bring the history in step with the open navigate modals: go back over the
* entries of closed modals, replace the current entry when it can't go back,
* and push an entry for each new modal.
*/
function syncHistory() {
	state.historySyncScheduled = false;
	if (!state.page) return;
	const desired = stack.modals.filter((modal) => modal.isOpen && modal.navigate && modal.page);
	const links = state.history;
	let matching = 0;
	while (matching < desired.length && matching < links.length && desired[matching].id === links[matching].id) matching++;
	const dropped = links.slice(matching);
	const added = desired.slice(matching);
	if (dropped.length > 0 && added.length === 0 && dropped.every((link) => link.pushed)) {
		state.history = links.slice(0, matching);
		state.historyDirty = false;
		if (!snapshotOf(state.page) && !sameUrl(state.page.url, currentBaseUrl())) return;
		state.expectingBack = {
			page: state.page,
			steps: dropped.length
		};
		window.history.go(-dropped.length);
		return;
	}
	let next = links.slice(0, matching);
	if (dropped.length > 0 || state.historyDirty) writeHistory(next, "replace");
	added.forEach((modal) => {
		next = [...next, {
			id: modal.id,
			pushed: true
		}];
		writeHistory(next, "push");
	});
	state.history = next;
	state.historyDirty = false;
}
function writeHistory(links, method) {
	const top = links.length ? stack.find(links[links.length - 1].id) : null;
	const url = top?.url ?? currentBaseUrl() ?? state.page.url;
	if (!top && isModalPage(state.page)) {
		inertia.router.visit(url === state.page.url ? "/" : url, { replace: true });
		return;
	}
	inertia.router[method]({
		url,
		preserveScroll: true,
		preserveState: true,
		rememberedState: rememberedStateWith(links)
	});
	if (!top) state.baseUrl = stack.baseUrl;
}
function rememberedStateWith(links) {
	const { [HISTORY_KEY]: _snapshot, ...remembered } = state.page?.rememberedState ?? {};
	const modals = links.map((link) => ({
		link,
		modal: stack.find(link.id)
	})).filter(({ modal }) => modal?.page).map(({ link, modal }) => ({
		id: link.id,
		pushed: link.pushed,
		page: modal.page,
		config: storableConfig(modal.config)
	}));
	return modals.length ? {
		...remembered,
		[HISTORY_KEY]: {
			baseUrl: currentBaseUrl(),
			modals
		}
	} : remembered;
}
/**
* The config of a modal without the elements it may hold, such as a portal or a focus target, which the history can't store.
*/
function storableConfig(config) {
	return Object.fromEntries(Object.entries(config).filter(([, value]) => !(value instanceof Element)));
}
/**
* The navigate modals a history entry holds. The entry of a navigate modal
* shows the URL of its top modal. An entry with another URL is one that a
* visit from the modal replaced, such as the form it submitted, and the
* router carried the modals over to it, so it holds none.
*/
function snapshotOf(page) {
	const snapshot = page.rememberedState?.[HISTORY_KEY];
	const top = snapshot?.modals?.[snapshot.modals.length - 1];
	return snapshot && top && sameUrl(page.url, top.page.url) ? snapshot : null;
}
//#endregion
//#region ../common/dialogs.ts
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
var dialog = null;
/**
* Set the component that confirm() and alert() open, and let guards ask with
* it unless the confirm config says otherwise. The adapter's ModalRoot calls it.
*
* @internal
*/
function registerAlertDialog(component) {
	dialog = component;
	configHooks.confirm = (message) => confirm(message);
}
/**
* Ask the user in an alert dialog. Resolves to true once they confirm, and to
* false once they cancel, press Escape, or click outside the dialog.
*/
async function confirm(options) {
	const { title, description, confirmText, cancelText, variant } = typeof options === "string" ? { title: options } : options;
	const { result } = await openAlertDialog({
		title,
		description,
		actionText: confirmText ?? getConfig("confirmText"),
		cancelText: cancelText ?? getConfig("cancelText"),
		variant: variant ?? "default"
	});
	return result === true;
}
/**
* Tell the user something in an alert dialog. Resolves once they dismiss it.
*/
async function alert(options) {
	const { title, description, okText, variant } = typeof options === "string" ? { title: options } : options;
	await openAlertDialog({
		title,
		description,
		actionText: okText ?? getConfig("okText"),
		variant: variant ?? "default"
	});
}
/**
* Open the alert dialog as a component modal, and wait for it to close. Its action button resolves the modal with true.
*/
async function openAlertDialog(props) {
	if (!dialog) throw new Error("Inertia Modal is not set up. Pass withModal to the withApp option of createInertiaApp(), or render ModalRoot in your setup.");
	return (await visitModal(dialog, { props: Object.fromEntries(Object.entries(props).filter(([, value]) => value !== void 0)) })).closed;
}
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
//#region src/context.ts
/**
* The modal a component renders in, a page modal or a local modal, as the stack holds it.
*/
var ModalContext = createContext(null);
ModalContext.displayName = "InertiaUIModalContext";
/**
* The resolved config of the modal a component renders in, so its parts know the type.
*/
var ModalConfigContext = createContext(null);
ModalConfigContext.displayName = "InertiaUIModalConfigContext";
var RAW = Symbol("modal");
var views = /* @__PURE__ */ new WeakMap();
/**
* The modal behind a new object whenever one of the fields components render
* changes. It reads, writes, and calls through to the modal itself.
*/
function viewOf(modal) {
	const key = [
		modal.state,
		modal.loading,
		modal.entered,
		modal.page,
		modal.props,
		modal.config,
		modal.component,
		modal.portalContainer,
		modal.labelledBy,
		modal.describedBy,
		modal.index,
		modal.onTopOfStack
	];
	const cached = views.get(modal);
	if (cached && cached.key.every((value, index) => value === key[index])) return cached.view;
	const view = new Proxy(modal, { get: (target, property) => property === RAW ? target : Reflect.get(target, property) });
	views.set(modal, {
		key,
		view
	});
	return view;
}
/**
* The modal in the stack behind a view, to compare, store, or subscribe to.
*/
function toModal(modal) {
	return modal[RAW] ?? modal;
}
/**
* The visit's config wins over the component's props, which win over the config defaults of the type.
*/
function resolveConfig(modal, props) {
	const visit = modal.config;
	const options = rejectNullValues({ ...visit });
	const visitSlideover = "type" in visit ? visit.type ? visit.type === "slideover" : void 0 : options.slideover;
	const slideover = Boolean(visitSlideover ?? props.slideover ?? getConfig("type") === "slideover");
	const pick = (key) => options[key] ?? props[key] ?? getConfigByType(slideover, key);
	return {
		slideover,
		closeButton: pick("closeButton"),
		closeExplicitly: pick("closeExplicitly"),
		closeOnClickOutside: pick("closeOnClickOutside"),
		closeOnEscape: pick("closeOnEscape"),
		initialFocus: options.initialFocus ?? props.initialFocus ?? null,
		finalFocus: options.finalFocus ?? props.finalFocus ?? null,
		maxWidth: pick("maxWidth"),
		partClasses: {
			...getConfigByType(slideover, "partClasses"),
			...props.partClasses,
			...options.partClasses
		},
		position: pick("position"),
		blocking: options.blocking ?? props.blocking ?? true,
		portal: options.portal ?? props.portal ?? getConfig("portal"),
		stack: options.stack ?? props.stack ?? getConfig("stack"),
		role: options.role ?? props.role ?? getConfig("role"),
		scroll: pick("scroll"),
		fullscreen: pick("fullscreen"),
		fullscreenBelow: pick("fullscreenBelow"),
		swipeToClose: pick("swipeToClose"),
		sheetBelow: pick("sheetBelow")
	};
}
function shallowEqual(a, b) {
	const keys = Object.keys(a);
	return keys.length === Object.keys(b).length && keys.every((key) => Object.is(a[key], b[key]));
}
/**
* Whether two resolved configs hold the same options, so a modal keeps its config while they don't change.
*/
function sameConfig(a, b) {
	return shallowEqual({
		...a,
		partClasses: null
	}, {
		...b,
		partClasses: null
	}) && shallowEqual(a.partClasses, b.partClasses);
}
var configs = /* @__PURE__ */ new WeakMap();
/**
* Keep the config the HeadlessModal of a modal resolved, and let the components that use the modal know.
*/
function storeConfig(modal, config) {
	if (configs.get(modal) !== config) {
		configs.set(modal, config);
		stack.notify();
	}
}
var contexts = /* @__PURE__ */ new WeakMap();
/**
* The view of a modal with its resolved config, as useModal() returns it. A new
* object whenever the modal or its config changes.
*/
function contextOf(modal, config = configs.get(modal)) {
	const view = viewOf(modal);
	const cached = contexts.get(modal);
	if (cached && cached.view === view && cached.config === config) return cached.context;
	const resolved = config ?? resolveConfig(view, {});
	const context = new Proxy(view, { get: (target, property) => property === "config" ? resolved : Reflect.get(target, property) });
	contexts.set(modal, {
		view,
		config,
		context
	});
	return context;
}
var modalsSnapshot = {
	version: -1,
	modals: []
};
function stackModals() {
	if (modalsSnapshot.version !== stack.getVersion()) modalsSnapshot = {
		version: stack.getVersion(),
		modals: [...stack.modals]
	};
	return modalsSnapshot.modals;
}
/**
* The modals in the stack, in a new array whenever the stack or one of its modals changes.
*/
function useStackModals() {
	return useSyncExternalStore(stack.subscribe, stackModals, stackModals);
}
/**
* The view of a modal, which re-renders the component when the modal changes.
*/
function useModalView(modal) {
	const snapshot = () => modal ? viewOf(modal) : null;
	return useSyncExternalStore(stack.subscribe, snapshot, snapshot);
}
/**
* The modal the calling component renders in, or null outside a modal. It is
* a new object whenever the modal changes, such as after a reload.
*/
function useModal() {
	const modal = useContext(ModalContext);
	const snapshot = () => modal ? contextOf(modal) : null;
	return useSyncExternalStore(stack.subscribe, snapshot, snapshot);
}
var viewsSnapshot = [];
function stackViews() {
	const next = stack.modals.map(viewOf);
	if (next.length !== viewsSnapshot.length || next.some((view, index) => view !== viewsSnapshot[index])) viewsSnapshot = next;
	return viewsSnapshot;
}
function closeAll(force = false, reason = "programmatic") {
	return stack.closeAll(reason, {
		force,
		immediate: force
	});
}
/**
* The modal stack, from any component. It needs no provider.
*/
function useModalStack() {
	return {
		stack: useSyncExternalStore(stack.subscribe, stackViews, stackViews),
		visitModal,
		prefetch,
		flushPrefetchedModals,
		closeAll: (force) => closeAll(force)
	};
}
//#endregion
//#region src/Deferred.tsx
/**
* Read a prop with a dot notation path, such as 'user.address'.
*/
function readProp(props, path) {
	return path.split(".").reduce((value, key) => value === null || value === void 0 ? void 0 : value[key], props);
}
/**
* Inertia's Deferred, reading the props of the modal it renders in. Outside a
* modal, it is Inertia's own.
*/
function Deferred(props) {
	const modal = useModal();
	return modal ? /* @__PURE__ */ jsx(ModalDeferred, {
		modal,
		...props
	}) : /* @__PURE__ */ jsx(Deferred$1, {
		...props,
		fallback: props.fallback ?? (() => null)
	});
}
function ModalDeferred({ modal, data, children, fallback }) {
	if (!data) throw new Error("`<Deferred>` requires a `data` prop to be a string or array of strings");
	if ((Array.isArray(data) ? data : [data]).every((key) => readProp(modal.props, key) !== void 0)) return typeof children === "function" ? children({ reloading: false }) : children;
	return typeof fallback === "function" ? fallback() : fallback ?? null;
}
Deferred.displayName = "InertiaModalDeferred";
//#endregion
//#region src/HeadlessModal.tsx
var lifecycleProps = new Set([
	"onSuccess",
	"onClose",
	"onFocus",
	"onBlur",
	"onAfterEnter",
	"onAfterLeave"
]);
/**
* Props such as onUserUpdated, which listen to events the modal emits.
*/
function listenerProps(props) {
	return Object.keys(props).filter((key) => /^on[A-Z]/.test(key) && !lifecycleProps.has(key) && typeof props[key] === "function");
}
function HeadlessModalEntry({ modal, props, children, onConfig }) {
	const view = useModalView(modal);
	const resolved = resolveConfig(view, props);
	const configRef = useRef(resolved);
	if (!sameConfig(configRef.current, resolved)) configRef.current = resolved;
	const config = configRef.current;
	const propsRef = useRef(props);
	propsRef.current = props;
	onConfig(modal, config);
	useLayoutEffect(() => storeConfig(modal, config), [modal, config]);
	useLayoutEffect(() => {
		modal.mounted = true;
		return () => {
			modal.mounted = false;
			queueMicrotask(() => {
				if (modal.mounted) return;
				if (modal.state === "closed") {
					if (!modal.keepMounted) propsRef.current.onAfterLeave?.();
				} else if (modal.state === "closing") modal.afterLeave();
				else if (modal.name) modal.close("navigation", {
					force: true,
					immediate: true
				});
			});
		};
	}, [modal]);
	useLayoutEffect(() => config.blocking ? trackBlockingModal(modal) : void 0, [modal, config.blocking]);
	const listeners = listenerProps(props);
	useEffect(() => {
		const off = listeners.map((key) => modal.on(kebabCase(key).replace(/^on-/, ""), (...args) => propsRef.current[key]?.(...args)));
		return () => off.forEach((callback) => callback());
	}, [modal, listeners.join()]);
	const succeeded = useRef(false);
	const entered = useRef(false);
	const wasOpen = useRef(modal.isOpen);
	const wasOnTop = useRef(modal.onTopOfStack);
	const wasClosed = useRef(modal.state === "closed");
	useEffect(() => {
		if (modal.isOpen && (!succeeded.current || !wasOpen.current)) {
			succeeded.current = true;
			propsRef.current.onSuccess?.();
		}
		if (modal.entered && !entered.current) {
			entered.current = true;
			propsRef.current.onAfterEnter?.();
		}
		if (wasOpen.current && !modal.isOpen) propsRef.current.onClose?.(modal.closeEvent);
		if (modal.isOpen && wasOpen.current && wasOnTop.current !== modal.onTopOfStack) (modal.onTopOfStack ? propsRef.current.onFocus : propsRef.current.onBlur)?.();
		if (modal.keepMounted && !wasClosed.current && modal.state === "closed") propsRef.current.onAfterLeave?.();
		wasOpen.current = modal.isOpen;
		wasOnTop.current = modal.onTopOfStack;
		wasClosed.current = modal.state === "closed";
	});
	const renderProps = {
		...view.props,
		props: view.props,
		id: view.id,
		index: view.index,
		isOpen: view.isOpen,
		onTopOfStack: view.onTopOfStack,
		shouldRender: view.shouldRender,
		loading: view.loading,
		close: (reason, options) => view.close(typeof reason === "string" ? reason : void 0, options),
		resolve: view.resolve,
		afterEnter: view.afterEnter,
		afterLeave: view.afterLeave,
		setOpen: view.setOpen,
		reload: view.reload,
		emit: view.emit,
		getParentModal: view.getParentModal,
		getChildModal: view.getChildModal,
		config,
		modalContext: contextOf(modal, config),
		titleId: view.titleId,
		descriptionId: view.descriptionId
	};
	return /* @__PURE__ */ jsx(ModalContext, {
		value: modal,
		children: /* @__PURE__ */ jsx(ModalConfigContext, {
			value: config,
			children: typeof children === "function" ? children(renderProps) : children
		})
	});
}
/**
* Renders the modal a page modal component is in, or with a name, the local
* modals opened with visitModal('#name'). Without UI of its own: the render
* function gets the modal's state, config, and methods.
*/
var HeadlessModal = forwardRef(function HeadlessModal({ name, keepMounted = false, children, ...props }, ref) {
	const stackModals = useStackModals();
	const context = useContext(ModalContext);
	const kept = name && keepMounted ? stack.keptModal(name) : null;
	const modals = kept ? [kept] : name ? stackModals.filter((modal) => modal.name === name && modal.shouldRender) : context && stackModals.includes(context) && context.shouldRender ? [context] : [];
	const current = useRef({
		modal: null,
		config: void 0
	});
	current.current.modal = modals[modals.length - 1] ?? (name ? null : context);
	useEffect(() => name ? stack.registerLocalModal(name, { keepMounted }) : void 0, [name, keepMounted]);
	useImperativeHandle(ref, () => ({
		get id() {
			return current.current.modal?.id;
		},
		get index() {
			return current.current.modal?.index;
		},
		get isOpen() {
			return current.current.modal?.isOpen;
		},
		get onTopOfStack() {
			return current.current.modal?.onTopOfStack;
		},
		get shouldRender() {
			return current.current.modal?.shouldRender;
		},
		get config() {
			return current.current.config;
		},
		get modalContext() {
			const { modal, config } = current.current;
			return modal && contextOf(modal, config);
		},
		close: (reason, options) => current.current.modal?.close(typeof reason === "string" ? reason : void 0, options),
		resolve: (result, options) => current.current.modal?.resolve(result, options),
		afterLeave: () => current.current.modal?.afterLeave(),
		setOpen: (open) => current.current.modal?.setOpen(open),
		reload: (options) => current.current.modal?.reload(options),
		emit: (event, ...args) => current.current.modal?.emit(event, ...args),
		getParentModal: () => current.current.modal?.getParentModal(),
		getChildModal: () => current.current.modal?.getChildModal()
	}), []);
	const onConfig = (modal, config) => {
		if (modal === current.current.modal) current.current.config = config;
	};
	return modals.map((modal) => /* @__PURE__ */ jsx(HeadlessModalEntry, {
		modal,
		props,
		onConfig,
		children
	}, modal.id));
});
HeadlessModal.displayName = "HeadlessModal";
//#endregion
//#region src/InfiniteScroll.tsx
var MERGE_INTENT_HEADER = "X-Inertia-Infinite-Scroll-Merge-Intent";
/**
* Inertia's InfiniteScroll, loading the pages of a scroll prop of the modal it
* renders in. Outside a modal, it is Inertia's own.
*/
var InfiniteScroll = forwardRef(function InfiniteScroll(props, ref) {
	const modal = useContext(ModalContext);
	return modal ? /* @__PURE__ */ jsx(ModalInfiniteScroll, {
		...props,
		modal,
		forwardedRef: ref
	}) : /* @__PURE__ */ jsx(InfiniteScroll$1, {
		...props,
		ref
	});
});
InfiniteScroll.displayName = "InertiaModalInfiniteScroll";
function resolveElement(value, fallback) {
	if (typeof value === "string") return document.querySelector(value);
	return value ? value.current : fallback;
}
function renderSlot(slot, props, fallback = null) {
	if (!slot) return fallback;
	return typeof slot === "function" ? slot(props) : slot;
}
function ModalInfiniteScroll({ modal, forwardedRef, data, buffer = 0, as = "div", manual = false, manualAfter = 0, preserveUrl: _preserveUrl, reverse = false, autoScroll, onlyNext = false, onlyPrevious = false, params = {}, startElement, endElement, itemsElement, children, previous, next, loading, ...attributes }) {
	const scrollProp = useModalView(modal).page?.scrollProps?.[data];
	if (!scrollProp) throw new Error(`The modal's page does not contain a scroll prop named "${data}".`);
	const [pages, setPages] = useState({
		previous: scrollProp.previousPage,
		next: scrollProp.nextPage
	});
	const [loadingSide, setLoadingSide] = useState(null);
	const [requestCount, setRequestCount] = useState(0);
	const [elements, setElements] = useState({
		start: null,
		end: null,
		items: null
	});
	const startRef = useRef(null);
	const endRef = useRef(null);
	const itemsRef = useRef(null);
	const loadingRef = useRef(false);
	const preserveScroll = useRef(null);
	const scrollableParent = () => getScrollableParent(elements.items) ?? document.scrollingElement;
	useEffect(() => {
		const start = resolveElement(startElement, startRef.current);
		const end = resolveElement(endElement, endRef.current);
		const items = resolveElement(itemsElement, itemsRef.current);
		if (start !== elements.start || end !== elements.end || items !== elements.items) setElements({
			start,
			end,
			items
		});
	});
	useEffect(() => {
		if (scrollProp.reset) {
			setPages({
				previous: scrollProp.previousPage,
				next: scrollProp.nextPage
			});
			setRequestCount(0);
		}
	}, [scrollProp]);
	const fetchPage = (side, reloadOptions = {}) => {
		const page = pages[side];
		if (loadingRef.current || page === null || page === void 0) return;
		const options = {
			...params,
			...reloadOptions
		};
		const parent = scrollableParent();
		loadingRef.current = true;
		setLoadingSide(side);
		if (parent && side === "previous" !== reverse) preserveScroll.current = {
			parent,
			height: parent.scrollHeight
		};
		modal.reload({
			preserveErrors: true,
			...options,
			data: {
				...options.data,
				[scrollProp.pageName]: page
			},
			only: [...options.only ?? [], data],
			preserveUrl: true,
			headers: {
				[MERGE_INTENT_HEADER]: side === "previous" ? "prepend" : "append",
				...options.headers
			},
			onSuccess: (props) => {
				const loaded = modal.page?.scrollProps?.[data];
				if (loaded) setPages((current) => ({
					...current,
					[side]: side === "next" ? loaded.nextPage : loaded.previousPage
				}));
				setRequestCount((count) => count + 1);
				options.onSuccess?.(props);
			},
			onFinish: () => {
				loadingRef.current = false;
				setLoadingSide(null);
				options.onFinish?.();
			}
		});
	};
	const latestFetch = useRef(fetchPage);
	latestFetch.current = fetchPage;
	useLayoutEffect(() => {
		const preserved = preserveScroll.current;
		if (preserved && loadingSide === null) {
			preserved.parent.scrollTop += preserved.parent.scrollHeight - preserved.height;
			preserveScroll.current = null;
		}
	}, [loadingSide]);
	useEffect(() => {
		if (autoScroll ?? reverse) {
			const parent = scrollableParent();
			parent?.scrollTo({
				top: parent.scrollHeight,
				behavior: "instant"
			});
		}
	}, [elements.items]);
	const autoLoad = !manual && !(manualAfter > 0 && requestCount >= manualAfter);
	const hasPrevious = Boolean(pages.previous);
	const hasNext = Boolean(pages.next);
	useEffect(() => {
		if (!autoLoad || loadingSide) return;
		const triggers = /* @__PURE__ */ new Map();
		if (hasPrevious && !onlyNext && elements.start) triggers.set(elements.start, "previous");
		if (hasNext && !onlyPrevious && elements.end) triggers.set(elements.end, "next");
		if (triggers.size === 0) return;
		const root = getScrollableParent(elements.items);
		const observers = [...triggers].map(([element, side]) => observeVisibility(element, (visible) => visible && latestFetch.current(side), {
			root,
			rootMargin: `${buffer}px`
		}));
		return () => observers.forEach((observer) => observer.cleanup());
	}, [
		autoLoad,
		loadingSide,
		hasPrevious,
		hasNext,
		onlyNext,
		onlyPrevious,
		elements,
		buffer
	]);
	useImperativeHandle(forwardedRef, () => ({
		fetchNext: (options) => latestFetch.current("next", options),
		fetchPrevious: (options) => latestFetch.current("previous", options),
		hasPrevious: () => hasPrevious,
		hasNext: () => hasNext
	}), [hasPrevious, hasNext]);
	const loadingPrevious = loadingSide === "previous";
	const loadingNext = loadingSide === "next";
	const shared = {
		loadingPrevious,
		loadingNext,
		hasPrevious,
		hasNext
	};
	const headerAutoMode = autoLoad && !onlyNext;
	const footerAutoMode = autoLoad && !onlyPrevious;
	const previousProps = {
		...shared,
		loading: loadingPrevious,
		fetch: () => fetchPage("previous"),
		autoMode: headerAutoMode,
		manualMode: !headerAutoMode,
		hasMore: hasPrevious
	};
	const nextProps = {
		...shared,
		loading: loadingNext,
		fetch: () => fetchPage("next"),
		autoMode: footerAutoMode,
		manualMode: !footerAutoMode,
		hasMore: hasNext
	};
	const rendered = [];
	if (!startElement) rendered.push(/* @__PURE__ */ jsx("div", {
		ref: startRef,
		children: renderSlot(previous, previousProps, loadingPrevious ? renderSlot(loading, previousProps) : null)
	}, "start"));
	rendered.push(createElement(as, {
		...attributes,
		key: "items",
		ref: itemsRef
	}, typeof children === "function" ? children({
		loading: loadingPrevious || loadingNext,
		loadingPrevious,
		loadingNext
	}) : children));
	if (!endElement) rendered.push(/* @__PURE__ */ jsx("div", {
		ref: endRef,
		children: renderSlot(next, nextProps, loadingNext ? renderSlot(loading, nextProps) : null)
	}, "end"));
	return /* @__PURE__ */ jsx(Fragment, { children: reverse ? rendered.reverse() : rendered });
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
	const query = sheetQuery(config);
	const [sheet, setSheet] = useState(() => query !== null && Boolean(window.matchMedia?.(query).matches));
	const sheetRef = useRef(sheet);
	sheetRef.current = sheet;
	useLayoutEffect(() => query ? observeMediaQuery(query, setSheet) : setSheet(false), [query]);
	const [ready, setReady] = useState(false);
	const [entered, setEntered] = useState(false);
	const [controller] = useState(() => createDialogController({
		native: getConfig("useNativeDialog") !== false,
		modal: config.blocking,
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
		if (!config.blocking) return;
		blockingModals.add(modal);
		stack.notify();
		return () => {
			blockingModals.delete(modal);
		};
	}, []);
	useEffect(() => {
		if (modal.isOpen && ready && !controller.isOpen) {
			controller.open();
			controller.mount();
			focusInitialElement(panelRef.current, configRef.current.initialFocus);
			return;
		}
		if (modal.state !== "closing") return;
		returnsFocus.current = config.blocking || Boolean(dialogRef.current?.contains(document.activeElement));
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
	const { slideover, blocking } = config;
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
var Modal = forwardRef(function Modal({ children, title, description, header, footer, ...props }, ref) {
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
//#region src/ModalLink.tsx
var configProps = [
	"slideover",
	"closeButton",
	"closeExplicitly",
	"closeOnClickOutside",
	"closeOnEscape",
	"initialFocus",
	"finalFocus",
	"blocking",
	"maxWidth",
	"position",
	"portal",
	"partClasses",
	"stack",
	"role",
	"scroll",
	"fullscreen",
	"fullscreenBelow",
	"swipeToClose",
	"sheetBelow"
];
/**
* Whether the role is one of a dialog. Any other role, such as menuitem, belongs to the link itself.
*/
var isDialogRole = (role) => role === "dialog" || role === "alertdialog";
function prefetchModes(prefetch) {
	if (prefetch === true) return ["hover"];
	return prefetch === false ? [] : Array.isArray(prefetch) ? prefetch : [prefetch];
}
/**
* A link that opens its URL, or a local modal with #name, in a modal. Clicks
* with a modifier key or the middle button open the URL in a new tab.
*/
function ModalLink({ href, method = "get", data = {}, headers = {}, queryStringArrayFormat = "brackets", as = "a", navigate, replace, instant = false, progress, beforeClose, confirm: confirmation, prefetch: prefetch$1 = false, cacheFor, cacheTags, onStart, onSuccess, onError, onClose, onAfterEnter, onAfterLeave, onFocus, onBlur, onPrefetching, onPrefetched, children, ...rest }) {
	const [loading, setLoading] = useState(false);
	const [modal, setModal] = useState(null);
	const hoverTimeout = useRef(null);
	const modes = prefetchModes(prefetch$1);
	const config = {};
	const listeners = {};
	const attributes = {};
	Object.entries(rest).forEach(([key, value]) => {
		if (configProps.includes(key) && (key !== "role" || isDialogRole(value))) config[key] = value;
		else if (/^on[A-Z]/.test(key) && typeof value === "function" && !isStandardDomEvent(key)) listeners[key.substring(2)] = value;
		else attributes[key] = value;
	});
	const latest = useRef({
		onClose,
		onAfterEnter,
		onAfterLeave,
		onFocus,
		onBlur,
		listeners
	});
	latest.current = {
		onClose,
		onAfterEnter,
		onAfterLeave,
		onFocus,
		onBlur,
		listeners
	};
	const doPrefetch = () => prefetch(href, {
		method,
		data,
		headers,
		queryStringArrayFormat,
		cacheFor,
		cacheTags,
		onPrefetching,
		onPrefetched
	});
	useEffect(() => {
		if (modes.includes("mount")) doPrefetch();
		return () => {
			if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
		};
	}, []);
	useOnTopOfStack(modal, (onTop) => (onTop ? latest.current.onFocus : latest.current.onBlur)?.());
	const open = async () => {
		if (confirmation && !await confirm(confirmation)) return;
		if (!href.startsWith("#")) setLoading(true);
		let resolved = false;
		let entered = false;
		visitModal(href, {
			method,
			data,
			headers,
			queryStringArrayFormat,
			navigate: navigate ?? getConfig("navigate"),
			replace,
			instant,
			progress,
			beforeClose,
			config: rejectNullValues(config),
			listeners: Object.fromEntries(Object.keys(listeners).map((event) => [event, (...args) => latest.current.listeners[event]?.(...args)])),
			onStart,
			onClose: (event) => latest.current.onClose?.(event),
			onAfterEnter: () => {
				entered = true;
				if (resolved) latest.current.onAfterEnter?.();
			},
			onAfterLeave: () => {
				setModal(null);
				latest.current.onAfterLeave?.();
			}
		}).then((opened) => {
			if (opened.isOpen) {
				setModal(opened);
				onSuccess?.();
				resolved = true;
				if (entered) latest.current.onAfterEnter?.();
			}
		}).catch((error) => onError?.(error)).finally(() => setLoading(false));
	};
	const elementProps = {
		...attributes,
		onClick: (event) => {
			attributes.onClick?.(event);
			if (event.defaultPrevented || !href.startsWith("#") && method === "get" && !shouldIntercept(event)) return;
			event.preventDefault();
			if (!loading) open();
		},
		onMouseEnter: (event) => {
			attributes.onMouseEnter?.(event);
			if (modes.includes("hover")) hoverTimeout.current = setTimeout(doPrefetch, 75);
		},
		onMouseLeave: (event) => {
			attributes.onMouseLeave?.(event);
			if (hoverTimeout.current) {
				clearTimeout(hoverTimeout.current);
				hoverTimeout.current = null;
			}
		},
		onMouseDown: (event) => {
			attributes.onMouseDown?.(event);
			if (modes.includes("click") && event.button === 0) doPrefetch();
		}
	};
	if (typeof as !== "string" || as === "a") elementProps.href = href;
	else if (as === "button") elementProps.type ??= "button";
	return createElement(as, elementProps, typeof children === "function" ? children({ loading }) : children);
}
/**
* Call back when the modal comes back on top of the stack, or another modal opens on it.
*/
function useOnTopOfStack(modal, callback) {
	const onTop = useSyncExternalStore(stack.subscribe, () => modal?.isOpen ? modal.onTopOfStack : null, () => null);
	const previous = useRef(onTop);
	useEffect(() => {
		if (onTop !== null && previous.current !== null && onTop !== previous.current) callback(onTop);
		previous.current = onTop;
	}, [onTop]);
}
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
//#region src/renderPage.ts
function isComponent(value) {
	return typeof value === "function" || typeof value === "object" && value !== null && "$$typeof" in value;
}
function isRenderFunction(value) {
	return typeof value === "function" && value.length === 1 && typeof value.prototype === "undefined";
}
function isLayoutResolver(value) {
	return typeof value === "function" && value.length <= 1 && typeof value.prototype === "undefined";
}
/**
* Render a page with its layouts, the way Inertia's App does when it gets no
* children callback: the component's own layout, a layout callback, or the
* default layout of createInertiaApp. Layout props set with setLayoutProps()
* don't reach the layouts, as @inertiajs/react keeps them to itself.
*/
function renderPage({ Component, props, key }, page, defaultLayout) {
	const child = createElement(Component, {
		key,
		...props
	});
	const layoutValue = Component.layout;
	let effectiveLayout;
	let callbackProps = null;
	if (isLayoutResolver(layoutValue)) {
		const result = layoutValue(props);
		if (isValidElement(result)) return layoutValue(child);
		if (isPropsObjectOrCallback(result, isComponent)) {
			effectiveLayout = defaultLayout?.(page.component, page);
			callbackProps = result;
		} else effectiveLayout = result;
	} else if (isPropsObject(layoutValue, isComponent)) {
		effectiveLayout = defaultLayout?.(page.component, page);
		callbackProps = layoutValue;
	} else effectiveLayout = layoutValue ?? defaultLayout?.(page.component, page);
	let layouts = normalizeLayouts(effectiveLayout, isComponent, layoutValue && !callbackProps ? isRenderFunction : void 0);
	if (callbackProps) layouts = layouts.map((layout) => ({
		...layout,
		props: {
			...layout.props,
			...callbackProps
		}
	}));
	return layouts.reduceRight((node, layout) => createElement(layout.component, {
		...props,
		...layout.props
	}, node), child);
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
var installed = false;
/**
* Set up modals for Inertia's App: render the modal stack inside it, and the
* skeleton for a modal page that renders as the main page. Wrap the App
* element of a custom setup in it, or pass withModal to createInertiaApp's
* withApp option.
*/
function ModalRoot({ skeleton, loading, children }) {
	const app = mapInertiaApp(children, (element) => {
		const { initialPage, initialComponent, resolveComponent, defaultLayout, children: renderChildren } = element.props;
		const resolveSkeleton = () => skeleton ?? getConfig("skeleton") ?? Skeleton;
		if (!installed && typeof window !== "undefined") {
			installed = true;
			registerAlertDialog(AlertDialog);
			install({ initialPage });
		}
		return cloneElement(element, {
			initialComponent: initialComponentFor(initialPage, initialComponent, resolveSkeleton),
			resolveComponent: resolveComponent && resolveWithSkeleton(resolveComponent, resolveSkeleton),
			children: (options) => /* @__PURE__ */ jsxs(Fragment, { children: [renderChildren ? renderChildren(options) : options.renderPage ? options.renderPage() : /* @__PURE__ */ jsx(InertiaPage, {
				options,
				defaultLayout
			}), /* @__PURE__ */ jsx(ModalStack, { loading: loading ?? getConfig("loading") ?? ModalLoading })] })
		});
	});
	if (!app) throw new Error("ModalRoot didn't find Inertia's App in its children. Render it around <App {...props} />, or pass withModal to the withApp option of createInertiaApp().");
	return app;
}
/**
* Set up modals for the App element of createInertiaApp(), as its withApp option.
*/
function withModal(app) {
	return /* @__PURE__ */ jsx(ModalRoot, { children: app });
}
/**
* Replace Inertia's App inside an element, such as one wrapped in StrictMode or a provider.
*/
function mapInertiaApp(node, map) {
	if (!isValidElement(node)) return null;
	if (node.type === App || typeof node.type !== "string" && node.props.initialPage !== void 0) return map(node);
	const children = node.props.children;
	const mapped = Array.isArray(children) ? children.map((child) => mapInertiaApp(child, map)) : [mapInertiaApp(children, map)];
	if (mapped.every((child) => child === null)) return null;
	return cloneElement(node, void 0, ...Array.isArray(children) ? mapped.map((child, index) => child ?? children[index]) : mapped);
}
function InertiaPage({ options, defaultLayout }) {
	return renderPage(options, usePage(), defaultLayout);
}
var noProps = {};
/**
* The page modals and component modals of the stack, and the loading panel of
* instant modals, as a flat list, and the backdrop they share. Local modals
* render where their component declares them.
*/
function ModalStack({ loading }) {
	return /* @__PURE__ */ jsxs(Fragment, { children: [useStackModals().map((modal) => modal.loading ? /* @__PURE__ */ jsx(PageModal, {
		modal,
		component: loading,
		props: noProps
	}, modal.id) : modal.component && !modal.name ? /* @__PURE__ */ jsx(PageModal, {
		modal,
		component: modal.component,
		props: modal.props
	}, modal.id) : null), /* @__PURE__ */ jsx(Backdrop, {})] });
}
var PageModal = memo(function PageModal({ modal, component: Component, props }) {
	return /* @__PURE__ */ jsx(ModalContext, {
		value: modal,
		children: /* @__PURE__ */ jsx(Component, { ...props })
	});
});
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
//#region src/WhenVisible.tsx
/**
* Inertia's WhenVisible, reloading the props of the modal it renders in. Outside
* a modal, it is Inertia's own.
*/
function WhenVisible(props) {
	const modal = useContext(ModalContext);
	return modal ? /* @__PURE__ */ jsx(ModalWhenVisible, {
		modal,
		...props
	}) : /* @__PURE__ */ jsx(WhenVisible$1, {
		...props,
		fallback: props.fallback ?? null
	});
}
function ModalWhenVisible({ modal, children, data, params, buffer, as = "div", always = false, fallback = null }) {
	const view = useModalView(modal);
	const keys = data ? Array.isArray(data) ? data : [data] : [];
	const present = keys.length > 0 && keys.every((key) => readProp(view.props, key) !== void 0);
	const [loaded, setLoaded] = useState(present);
	const [fetching, setFetching] = useState(false);
	const fetchingRef = useRef(false);
	const ref = useRef(null);
	const reloadOptions = useRef({});
	if (!data && !params) throw new Error("You must provide either a `data` or `params` prop.");
	reloadOptions.current = data ? {
		...params,
		only: keys
	} : { ...params };
	useEffect(() => {
		if (keys.length > 0) setLoaded(present);
	}, [present]);
	useEffect(() => {
		if (!ref.current || loaded && !always) return;
		const visibility = observeVisibility(ref.current, (visible) => {
			if (!visible || fetchingRef.current) return;
			const options = reloadOptions.current;
			fetchingRef.current = true;
			setFetching(true);
			modal.reload({
				preserveErrors: true,
				...options,
				onFinish: () => {
					fetchingRef.current = false;
					setFetching(false);
					setLoaded(true);
					options.onFinish?.();
					if (!always) visibility.cleanup();
				}
			});
		}, { rootMargin: `${buffer || 0}px` });
		return () => visibility.cleanup();
	}, [
		modal,
		always,
		loaded,
		buffer
	]);
	const content = () => typeof children === "function" ? children({ fetching }) : children;
	if (always || !loaded) return createElement(as, { ref }, loaded ? content() : typeof fallback === "function" ? fallback() : fallback);
	return content();
}
WhenVisible.displayName = "InertiaModalWhenVisible";
//#endregion
export { Deferred, HeadlessModal, InfiniteScroll, Modal, ModalDescription, ModalFooter, ModalHeader, ModalLink, ModalRoot, ModalTitle, WhenVisible, alert, confirm, flushPrefetchedModals, getConfig, prefetch, putConfig, resetConfig, useModal, useModalStack, visitModal, withModal };

//# sourceMappingURL=inertiaui-modal.js.map