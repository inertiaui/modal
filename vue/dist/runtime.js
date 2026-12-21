import { Deferred, InfiniteScroll, WhenVisible } from "@inertiajs/vue3";
import { generateId, isStandardDomEvent, kebabCase, observeVisibility } from "@inertiaui/vanilla";
import { getScrollableParent, http as http$1, mergeDataIntoQueryString, progress as progress$1, router as router$1, shouldIntercept } from "@inertiajs/core";
import { Fragment, cloneVNode, computed, defineComponent, getCurrentInstance, h, inject, isVNode, markRaw, mergeProps, nextTick, onBeforeUnmount, onMounted, onUnmounted, provide, reactive, ref, shallowRef, watch, watchEffect } from "vue";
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
//#region ../common/config.ts
/**
* What the confirm option asks with by default. The adapter's ModalRoot sets
* it to confirm(), and the browser's own dialog asks before.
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
	alertDialog: null,
	confirm: (message, context) => configHooks.confirm(message, context),
	stack: "cascade",
	role: "dialog",
	reloadOnClose: false,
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
function isSameOrigin(url) {
	return !isBrowser || toUrl(url).origin === window.location.origin;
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
	router: router$1,
	http: http$1,
	progress: progress$1
};
/**
* Point the modal stack to another router, HTTP client, or progress bar, such as fakes in tests.
*/
function configureInertia(implementation) {
	Object.assign(inertia, implementation);
}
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
* The session storage key for the page beneath the modals during a full page visit to a modal URL.
*/
var LOCATION_VISIT_KEY = "inertiauiModalLocationVisit";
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
* Whether Inertia's progress bar can show. It can't when createInertiaApp()
* didn't set it up, with progress: false, as starting it then throws.
*/
var progressBar = true;
/**
* Show the progress bar once a request takes longer than the delay.
*/
function startProgress(option) {
	if (option === false || !isBrowser) return () => {};
	let started = false;
	const timeout = setTimeout(() => {
		if (!progressBar) return;
		try {
			inertia.progress.start();
			started = true;
		} catch {
			progressBar = false;
		}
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
		return await handleResponse(request, url, await inertia.http.getClient().request({
			url,
			method,
			data,
			headers: {
				...request.headers,
				...inertiaHeaders(request.page, request.partial)
			}
		}));
	} catch (error) {
		const response = error.response;
		if (!response) throw error;
		return await handleResponse(request, url, response, error);
	} finally {
		finishProgress();
	}
}
async function handleResponse(request, url, response, error) {
	if (request.silent || request.cancelled?.()) {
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
		const version = getHeader(response.headers, "x-inertia-version");
		locationVisit(toUrl(location), Boolean(version) && version !== request.page?.version, getHeader(request.headers, HEADER_BASE_URL));
		return { type: "handled" };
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
	if (response.status >= 400 && await request.onHttpException?.(response.status)) return { type: "handled" };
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
/**
* Load the URL with a full page visit, like the router does. A modal URL on this site remembers the
* page beneath the modals, so that page loads beneath the modal again instead of the base URL the
* server gives a direct visit.
*/
function locationVisit(url, versionChange, baseUrl) {
	if (!document.dispatchEvent(new CustomEvent("inertia:location", {
		cancelable: true,
		detail: {
			url,
			versionChange
		}
	}))) return;
	try {
		if (baseUrl && isSameOrigin(url)) sessionStorage.setItem(LOCATION_VISIT_KEY, JSON.stringify({
			url: url.href,
			baseUrl
		}));
		else sessionStorage.removeItem(LOCATION_VISIT_KEY);
	} catch {}
	if (url.href.split("#")[0] === window.location.href.split("#")[0]) window.location.reload();
	else window.location.href = url.href;
}
/**
* The URL of the page that was beneath the modals before the full page visit to this URL. It's read once.
*/
function takeLocationVisitBaseUrl(url) {
	try {
		const visit = JSON.parse(sessionStorage.getItem(LOCATION_VISIT_KEY) ?? "null");
		sessionStorage.removeItem(LOCATION_VISIT_KEY);
		return typeof visit?.url === "string" && typeof visit.baseUrl === "string" && isSameOrigin(visit.url) && sameUrl(visit.url, url) ? visit.baseUrl : null;
	} catch {
		return null;
	}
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
var Modal = class {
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
	/**
	* A close that waits for an async beforeClose callback of this modal, or of a modal stacked on it, to decide.
	*
	* @internal
	*/
	pendingClose = null;
	listeners = /* @__PURE__ */ new Map();
	beforeCloseCallbacks = /* @__PURE__ */ new Set();
	closeCallbacks = [];
	afterEnterCallbacks = [];
	afterLeaveCallbacks = [];
	/** A function for each running poll that stops it. */
	polls = /* @__PURE__ */ new Set();
	guards = /* @__PURE__ */ new Set();
	guardRemovals = /* @__PURE__ */ new Set();
	/** Removes the callbacks and listeners of the visit that opened the modal. */
	visitCleanups = [];
	/** Counts the pages that replaced the modal's outside its reloads, such as a form that redirected to the modal's URL. */
	pageRevision = 0;
	/** Numbers reloads in the order they started, so a late response doesn't undo a newer one. */
	reloads = 0;
	shownFullReload = 0;
	shownReload = 0;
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
		const closed = child ? then(child.closeNow(reason, {
			...options,
			result: void 0
		}), (childClosed) => childClosed && this.closeNow(reason, options)) : this.closeSelf(reason, options);
		if (closed instanceof Promise) {
			const settle = () => {
				if (this.pendingClose === closed) this.pendingClose = null;
			};
			this.pendingClose = closed;
			closed.then(settle, settle);
		}
		return closed;
	}
	/**
	* Close this modal on its own, leaving the modals stacked on it open, such
	* as the modal an instant modal replaces once its page arrives.
	*
	* @internal
	*/
	closeSelf(reason, options = {}, cancelled) {
		return then(this.allowsClose(reason, !options.force), (allowed) => {
			if (cancelled?.()) return false;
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
		const sequence = ++this.reloads;
		const outdated = () => this.pageRevision !== revision || sequence < this.shownFullReload;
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
				cancelled: left,
				onHttpException: async (status) => {
					if (!options.closeOnError?.includes(status)) return false;
					const cancelled = () => left() || outdated() || sequence < this.shownReload;
					if (!cancelled()) await this.closeSelf("error", { force: true }, cancelled);
					return true;
				}
			});
			if (!this.page || left()) return;
			if (result.type === "handled") {
				if (result.error !== void 0) options.onError?.(result.error);
				return;
			}
			if (!(partial ? result.page.component === page.component : result.modal)) {
				stackHooks.handOff(result.page);
				return;
			}
			if (!partial && outdated()) return;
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
			if (!partial) this.shownFullReload = sequence;
			this.shownReload = Math.max(this.shownReload, sequence);
			this.setPage(reloadedPage);
			const deferred = partial ? void 0 : this.loadDeferredProps(options.closeOnError);
			options.onSuccess?.(this.props);
			if (options.closeOnError?.length) await deferred;
		} catch (error) {
			options.onError?.(error);
		} finally {
			options.onFinish?.();
		}
	}
	/**
	* Reload the modal's props on an interval while it is open. With the pause
	* option, it skips its reloads while the browser tab is in the background,
	* and once the tab shows again, makes the reload it skipped at once.
	*/
	poll(interval, options = {}, { autoStart = true, background = "continue" } = {}) {
		const reload = () => this.reload({
			preserveErrors: true,
			...options
		});
		let cleanup = null;
		const stop = () => {
			if (cleanup) {
				cleanup();
				this.polls.delete(cleanup);
				cleanup = null;
			}
		};
		const start = () => {
			stop();
			if (this.state !== "open" || !isBrowser) return;
			let skipped = false;
			const timer = setInterval(() => {
				if (background === "pause" && document.hidden) skipped = true;
				else reload();
			}, interval);
			const onVisibilityChange = () => {
				if (skipped && !document.hidden) {
					start();
					reload();
				}
			};
			if (background === "pause") document.addEventListener("visibilitychange", onVisibilityChange);
			cleanup = () => {
				clearInterval(timer);
				document.removeEventListener("visibilitychange", onVisibilityChange);
			};
			this.polls.add(cleanup);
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
	async loadDeferredProps(closeOnError) {
		await Promise.all(Object.values(this.page?.deferredProps ?? {}).map((group) => this.reload({
			only: group,
			preserveErrors: true,
			closeOnError
		})));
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
		this.polls.forEach((stop) => stop());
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
var ModalStack = class {
	modals = [];
	base = null;
	version = 0;
	listeners = /* @__PURE__ */ new Set();
	localModals = /* @__PURE__ */ new Map();
	/** The modal of each kept local modal, which opens again instead of a new one. */
	keptModals = /* @__PURE__ */ new Map();
	subscribe = (listener) => {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	};
	/** The URL of the page beneath the modals, without the modal URL that may show in the address bar. */
	get baseUrl() {
		return this.base;
	}
	set baseUrl(url) {
		if (url !== this.base) {
			this.base = url;
			this.notify();
		}
	}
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
			this.base = null;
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
		this.base = null;
		this.keptModals.clear();
		this.notify();
	}
};
var stack = new ModalStack();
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
var blockingModals = /* @__PURE__ */ new Set();
var unsubscribe = null;
var removal;
/**
* Count the modal as blocking the page, until the returned function is
* called. The document element has data-inertiaui-modal-open while one of
* the blocking modals is open.
*/
function trackBlockingModal(modal) {
	blockingModals.add(modal);
	unsubscribe ??= stack.subscribe(syncOpenState);
	syncOpenState();
	return () => {
		blockingModals.delete(modal);
		syncOpenState();
		if (blockingModals.size === 0) {
			unsubscribe?.();
			unsubscribe = null;
		}
	};
}
/**
* Whether no other open modal blocks the page, so the backdrop leaves along with this one.
*/
function isLastBlockingModal(modal) {
	return blockingModals.has(modal) && ![...blockingModals].some((other) => other !== modal && other.isOpen);
}
function syncOpenState() {
	clearTimeout(removal);
	if ([...blockingModals].some((modal) => modal.isOpen)) {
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
	return async (name, page) => {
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
/**
* The ways the user closes a modal, after which its reloadOnClose option reloads what's beneath it.
*/
var USER_CLOSES = [
	"escape",
	"outside",
	"close-button",
	"swipe",
	"back",
	"programmatic"
];
/**
* How the component that renders each modal resolves its reloadOnClose option, see trackReloadOnClose().
*/
var reloadOptions = /* @__PURE__ */ new WeakMap();
var state = {
	installed: false,
	/** Whether an instant modal has a loading panel to show, which the ModalRoot decides. */
	hasLoadingPanel: () => true,
	/** The main page, as the router last rendered it. */
	page: null,
	/** The last main page that wasn't a modal page. */
	previousPage: null,
	/** The base page's identity, kept across prop reloads and modal history updates, until the user leaves it. */
	basePage: null,
	/** The URL of the page beneath the modals, kept until the history is in step after they close. */
	baseUrl: null,
	/** The navigate modals the current history entry holds. */
	history: [],
	historyDirty: false,
	historySyncScheduled: false,
	/** The pushes and replaces that writeHistory() asked the router for, until they finished. */
	pendingWrites: 0,
	/** A step back over the entries of closed modals that waits for those, see syncHistory(). */
	historySyncHeld: false,
	/** The step back over the entries of closed modals that the browser hasn't taken yet, and the page it leaves. */
	expectingBack: null,
	/** Reloads of the page beneath that started before the history was in step with the modals that closed, see holdUntilHistoryInStep(). */
	heldVisits: [],
	/** The reloads of the modals the user just closed, with the modals that were open beneath each, see reloadBeneath(). */
	reloadsOnClose: [],
	/** Router visits made by the engine itself, such as loading the page beneath a direct visit. */
	ownVisits: /* @__PURE__ */ new WeakSet(),
	pushedVisits: /* @__PURE__ */ new Set(),
	/** The main page when each visit started, to tell whether the visit rendered a page. */
	visitPages: /* @__PURE__ */ new Map(),
	/** The form submission in flight, and the modal page it landed on while the page it was submitted from kept rendering, see keepPageBeneath(). */
	submission: null,
	/** A visit the user confirmed to leave guarded modals for, made again after an async confirm. */
	approvedVisit: false,
	/** Going forward again after the user chose to stay on Back, so the popstate it causes is skipped. */
	restoringEntry: false,
	/** The popstate whose history entry restoreEntry() restores, until the router shows it. Until then, it shows the modal's. */
	restoring: null,
	/** The replacement of the entry of modals that closed, with the base URL their held reloads use. */
	replacing: null,
	/** A popstate the user confirmed after an async confirm, dispatched again for the router. */
	replayingPopstate: false,
	/** The history entries the engine wrote for navigate modals, with the URL of the page beneath them. */
	modalEntries: [],
	/** The popstate whose encrypted entry the router decrypts, until the next popstate. */
	decrypting: null
};
/**
* Connect the modal stack to the router: follow the main page, keep history
* in step with navigate modals, open modals from modal pages, and close them
* when the user leaves the page beneath them. Runs once, in the browser,
* before the router initializes, so it sees the initial navigate event and
* handles popstate before the router does.
*/
function install({ initialPage, hasLoadingPanel }) {
	trackPage(initialPage);
	if (hasLoadingPanel) state.hasLoadingPanel = hasLoadingPanel;
	if (state.installed || !isBrowser) return;
	state.installed = true;
	const { router, http } = inertia;
	stackHooks.closing = (modal, reason) => {
		if (modal.navigate && reason !== "back" && reason !== "navigation") scheduleHistorySync();
		scheduleReloadOnClose(modal, reason);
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
	const loading = !page && options.instant && state.hasLoadingPanel() ? openLoadingModal(id, options) : null;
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
		if (result.type === "handled" && result.error === void 0) {
			const modal = loading ?? new Modal({
				id,
				config: options.config
			});
			modal.closeSelf("navigation", { force: true });
			return modal;
		}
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
* Reload the page beneath and every open URL-backed modal, without leaving the stack.
*/
function reloadAll(options = {}) {
	reloadBase(options, openModals().map((modal) => modal.reload(options)));
}
/**
* Reload what's beneath the modal once the user closes it, as its reloadOnClose option asks. The component that
* renders the modal resolves the option from the visit, its own props, and the config, at the moment the modal
* closes. Until a component renders it, the visit and the config decide.
*/
function trackReloadOnClose(modal, resolve) {
	reloadOptions.set(modal, resolve);
}
function scheduleReloadOnClose(modal, reason) {
	if (!USER_CLOSES.includes(reason)) return;
	const resolve = reloadOptions.get(modal);
	const option = resolve ? resolve() : modal.config.reloadOnClose ?? getConfig("reloadOnClose");
	if (!option) return;
	if (state.reloadsOnClose.length === 0) queueMicrotask(reloadBeneath);
	state.reloadsOnClose.push({
		beneath: stack.modals.slice(0, Math.max(modal.index, 0)).filter((other) => other.isOpen),
		options: option === true ? {} : option === "all" ? { all: true } : option
	});
}
/**
* Reload the modal that stays open beneath the modals the user closed, or the page when none does. A reload of the
* page goes to the page beneath the modals once the history is in step, see holdUntilHistoryInStep().
*/
function reloadBeneath() {
	const deciding = state.reloadsOnClose.flatMap(({ beneath }) => beneath).find((modal) => modal.pendingClose);
	if (deciding) {
		deciding.pendingClose.then(reloadBeneath, reloadBeneath);
		return;
	}
	const reloads = /* @__PURE__ */ new Map();
	state.reloadsOnClose.splice(0).forEach(({ beneath, options }) => {
		const { all, ...props } = options;
		(all ? [...openModals().filter((modal) => modal.page), null] : [beneath.filter((modal) => modal.isOpen).at(-1) ?? null]).forEach((target) => {
			const other = reloads.get(target);
			reloads.set(target, other ? mergeReloads(other, props) : props);
		});
	});
	const pending = [...reloads].flatMap(([target, options]) => target ? [target.reload(options)] : []);
	const base = reloads.get(null);
	if (base) reloadBase(base, pending);
}
/**
* Wait for modals that may close on an error to settle the URL, without reloading another page the user visited meanwhile.
*/
function reloadBase(options, pending) {
	const { closeOnError: _closeOnError, ...props } = options;
	const page = state.basePage;
	if (!pending.length) {
		inertia.router.reload(props);
		return;
	}
	Promise.all(pending).then(() => {
		if (page && page === state.basePage) inertia.router.reload(props);
	});
}
/**
* The props that two closes reload together: the props each of them reloads, or all of them.
*/
function mergeReloads(first, second) {
	const errors = first.closeOnError || second.closeOnError ? { closeOnError: [...new Set([...first.closeOnError ?? [], ...second.closeOnError ?? []])] } : {};
	if (first.only?.length && second.only?.length) {
		const only = ({ only = [], except = [] }) => only.filter((prop) => !except.includes(prop));
		return {
			...errors,
			only: [...new Set([...only(first), ...only(second)])]
		};
	}
	if (first.except?.length && second.except?.length) return {
		...errors,
		except: first.except.filter((prop) => second.except.includes(prop))
	};
	return errors;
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
	const modal = new Modal({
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
	return stack.add(new Modal({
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
	const modal = kept ?? new Modal({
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
	const modal = new Modal({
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
	stack.baseUrl = (state.expectingBack ? state.baseUrl : state.page && !isModalPage(state.page) ? state.page.url : null) ?? fromServer;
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
	if (isModalPage(page)) {
		if (!samePath(page.props["_inertiaui_modal"].baseUrl, state.basePage?.url)) state.basePage = null;
	} else {
		const landed = submission?.landed;
		const baseUrl = landed ? landed.props[MODAL_PROP].baseUrl : stack.hasOpenModals() ? currentBaseUrl() : null;
		const url = landed ? baseUrl : snapshotOf(page)?.baseUrl ?? page.url;
		if (page.component !== state.basePage?.component || !sameUrl(url, state.basePage?.url)) state.basePage = {
			component: page.component,
			url: url ?? page.url
		};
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
	if (state.ownVisits.has(visit.url)) return;
	if (visit.deferredProps && mainPage.isModal) return false;
	if (leavesModals(visit)) {
		const allowed = stack.allowClose(openModals(), "navigation");
		if (allowed instanceof Promise) {
			allowed.then((confirmed) => confirmed && replayVisit(visit));
			return false;
		}
		if (!allowed) return false;
	}
	if (holdUntilHistoryInStep(visit)) return false;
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
	if (visit.async || visit.prefetch || visit.preserveState !== true || ["get", "query"].includes(visit.method) || state.ownVisits.has(visit.url)) return;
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
/**
* Hold a reload of the history entry of a navigate modal that closed, such as router.reload() from its close
* event, until the browser went back over that entry and the router shows the entry it went to. The reload
* then goes to the page beneath the modals instead of the modal URL, and its response can't land on the
* entry of the modal. After Back, the reload goes to the URL the browser went to, while the router still
* shows the modal's entry. When the engine can't go back over the entry, such as the entry of a modal that a
* direct visit or a form submission landed on, it replaces the entry, and the reload waits for that.
*/
function holdUntilHistoryInStep(visit) {
	const replacing = state.replacing !== null;
	const baseUrl = state.replacing?.baseUrl ?? currentBaseUrl();
	const closed = state.history.filter((link) => !stack.find(link.id)?.isOpen);
	const steppingBack = replacing || state.expectingBack !== null || state.restoring !== null || closed.length > 0;
	if (!visit.async || !["get", "query"].includes(visit.method) || !baseUrl || !steppingBack || !state.page) return false;
	if (!(samePath(visit.url, state.page.url) || samePath(visit.url, window.location.href)) || !(replacing || state.pendingWrites > 0 || closed.some((link) => !link.pushed) || wroteModalEntry(state.page.url, baseUrl))) return false;
	const location = toUrl(window.location.href);
	const source = samePath(visit.url, location) ? location : toUrl(state.page.url);
	const url = sameUrl(source, baseUrl) ? toUrl(visit.url) : toUrl(baseUrl);
	if (visit.method === "get" && !sameUrl(source, baseUrl)) new Set([...source.searchParams.keys(), ...visit.url.searchParams.keys()].map((key) => key.split("[")[0])).forEach((field) => {
		const entries = (params) => {
			const values = /* @__PURE__ */ new Map();
			const indices = /* @__PURE__ */ new Map();
			[...params].filter(([key]) => key.split("[")[0] === field).forEach(([key, value]) => {
				const indexed = key.replace(/\[\]/g, (_match, offset) => {
					const prefix = key.slice(0, offset);
					const index = indices.get(prefix) ?? 0;
					indices.set(prefix, index + 1);
					return `[${index}]`;
				});
				values.set(indexed, value);
			});
			return [...values].sort(([a], [b]) => a.localeCompare(b));
		};
		if (JSON.stringify(entries(source.searchParams)) === JSON.stringify(entries(visit.url.searchParams))) return;
		[...url.searchParams.keys()].filter((key) => key.split("[")[0] === field).forEach((key) => url.searchParams.delete(key));
		[...visit.url.searchParams].filter(([key]) => key.split("[")[0] === field).forEach(([key, value]) => url.searchParams.append(key, value));
	});
	state.heldVisits.push({
		...visit,
		url,
		onBefore: void 0
	});
	return true;
}
/**
* Make the held reloads once the router shows the history entry the engine went back to or wrote. Inertia drops the
* response of a reload when the page's URL changed after the reload started.
*/
function replayHeldVisits() {
	const replacing = state.replacing;
	state.replacing = null;
	if (replacing) {
		syncHistory();
		return;
	}
	const preserveUrl = openModals().some((modal) => modal.navigate);
	state.heldVisits.splice(0).forEach((visit) => {
		if (!visit.url.hash && state.page && sameUrl(visit.url, state.page.url)) visit.url.hash = toUrl(state.page.url).hash;
		replayVisit({
			...visit,
			preserveUrl: visit.preserveUrl || preserveUrl
		});
	});
}
/**
* Drop the held reloads when the browser went to another page instead of the page beneath the modals.
*/
function dropHeldVisits() {
	state.replacing = null;
	state.heldVisits = [];
	state.reloadsOnClose = [];
}
function openModals() {
	return stack.modals.filter((modal) => modal.isOpen);
}
/**
* After a visit by the router: open the modal it landed on, keep the modals
* when it landed back on the page beneath them, or close them when it left.
*/
function onFinishVisit(visit) {
	const own = state.ownVisits.delete(visit.url);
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
	if (type === "initial") {
		const baseUrl = takeLocationVisitBaseUrl(page.url);
		if (isModalPage(page)) {
			const meta = page.props[MODAL_PROP];
			landOnModalPage(baseUrl ? {
				...page,
				props: {
					...page.props,
					[MODAL_PROP]: {
						...meta,
						baseUrl
					}
				}
			} : page, { pushed: false });
		}
	} else if (type === "history") restoreFromHistory(page);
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
			state.ownVisits.add(visit.url);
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
	dropHeldVisits();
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
	state.decrypting = null;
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
		dropHeldVisits();
		window.history.go(back.steps);
		return;
	}
	const target = event.state?.page;
	const closedByModalEntry = target instanceof ArrayBuffer && !state.expectingBack ? modalsClosedByStepTo(toPath(window.location.href)) : null;
	if (!state.expectingBack && !state.replayingPopstate && !allowsHistoryNavigation(event, closedByModalEntry ?? modalsClosedBy(target))) {
		event.stopImmediatePropagation();
		return;
	}
	if (closedByModalEntry !== null) {
		event.stopImmediatePropagation();
		state.decrypting = event;
		inertia.router.decryptHistory().catch(() => null).then((page) => {
			if (state.decrypting !== event) return;
			state.decrypting = null;
			if (!page || !restoreEntry(event, page)) inertia.router.visit(window.location.href, {
				preserveState: true,
				preserveScroll: true,
				replace: true
			});
		});
		return;
	}
	restoreEntry(event, target);
}
/**
* The open modals that a step to the encrypted history entry at the URL
* closes, when it's the entry of a navigate modal over the page beneath, as
* the engine tells without reading the entry: Back to an open modal closes
* the modals above it, and Forward to an entry the engine wrote closes the
* modals the current entry doesn't hold. Null for any other entry.
*/
function modalsClosedByStepTo(url) {
	const current = state.page;
	const baseUrl = stack.hasOpenModals() ? currentBaseUrl() : current?.url;
	if (!current || isModalPage(current) || sameUrl(url, baseUrl)) return null;
	const open = openModals();
	const index = open.findIndex((modal) => modal.navigate && sameUrl(modal.url, url));
	if (index !== -1) return open.slice(index + 1);
	if (!wroteModalEntry(url, baseUrl)) return null;
	return open.filter((modal) => !state.history.some((link) => link.id === modal.id));
}
/**
* Whether the engine wrote a history entry at the URL for navigate modals over the page beneath at the base URL.
*/
function wroteModalEntry(url, baseUrl) {
	return state.modalEntries.some((entry) => sameUrl(entry.url, url) && sameUrl(entry.baseUrl, baseUrl));
}
/**
* Restore the history entry the browser went to when it holds the page
* beneath the modals. Returns false when the router restores it instead.
*/
function restoreEntry(event, target) {
	const current = state.page;
	const expectingBack = state.expectingBack;
	if (!target || !current || isModalPage(current)) return false;
	let url;
	let rememberedState;
	let snapshot = null;
	if (target instanceof ArrayBuffer) {
		url = toPath(window.location.href);
		if (!expectingBack && !(stack.hasOpenModals() && sameUrl(url, currentBaseUrl()))) return false;
		rememberedState = rememberedStateWith(expectingBack ? state.history : []);
	} else {
		if (typeof target.component !== "string") return false;
		snapshot = snapshotOf(target);
		const baseUrl = snapshot?.baseUrl ?? target.url;
		if (!(target.component === current.component && sameUrl(baseUrl, currentBaseUrl() ?? current.url)) || !expectingBack && !stack.hasOpenModals() && !snapshot) return false;
		url = target.url;
		rememberedState = target.rememberedState ?? {};
	}
	event.stopImmediatePropagation();
	state.expectingBack = null;
	state.restoring = event;
	inertia.router.replace({
		url,
		preserveScroll: true,
		preserveState: true,
		rememberedState,
		onFinish: () => {
			if (state.restoring === event) {
				state.restoring = null;
				if (expectingBack) scheduleHistorySync();
				else replayHeldVisits();
			}
		}
	});
	if (expectingBack) return true;
	if (snapshot) reconcile(snapshot);
	else {
		stack.closeAll("back", { force: true });
		state.history = [];
	}
	return true;
}
/**
* Ask the before-close callbacks, such as guards, of the modals a history
* entry closes. When they keep a modal open, go forward to the entry the
* user left again. After an async confirm, dispatch the popstate again once
* the user confirmed.
*/
function allowsHistoryNavigation(event, closing) {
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
	if (!state.page || state.replacing || state.expectingBack) return;
	const desired = stack.modals.filter((modal) => modal.isOpen && modal.navigate && modal.page);
	const links = state.history;
	let matching = 0;
	while (matching < desired.length && matching < links.length && desired[matching].id === links[matching].id) matching++;
	const dropped = links.slice(matching);
	const added = desired.slice(matching);
	if (dropped.length > 0 && dropped.every((link) => link.pushed)) {
		if (state.pendingWrites > 0) {
			state.historySyncHeld = true;
			return;
		}
		state.history = links.slice(0, matching);
		state.historyDirty = false;
		if (!snapshotOf(state.page) && !sameUrl(state.page.url, currentBaseUrl())) {
			dropHeldVisits();
			return;
		}
		state.expectingBack = {
			page: state.page,
			steps: dropped.length
		};
		window.history.go(-dropped.length);
		return;
	}
	let next = links.slice(0, matching);
	const replaces = dropped.length > 0 || state.historyDirty;
	if (replaces) {
		if (dropped.length > 0 && added.length === 0) state.replacing = { baseUrl: currentBaseUrl() };
		writeHistory(next, "replace", added.length === 0 ? replayHeldVisits : void 0);
	}
	added.forEach((modal, index) => {
		next = [...next, {
			id: modal.id,
			pushed: true
		}];
		writeHistory(next, "push", index === added.length - 1 ? replayHeldVisits : void 0);
	});
	if (!replaces && added.length === 0) replayHeldVisits();
	state.history = next;
	state.historyDirty = false;
}
function writeHistory(links, method, onFinish) {
	const top = links.length ? stack.find(links[links.length - 1].id) : null;
	const url = top?.url ?? currentBaseUrl() ?? state.page.url;
	const replacing = state.replacing;
	if (!top && isModalPage(state.page)) {
		const target = url === state.page.url ? "/" : url;
		let current = {
			url: toUrl(target),
			started: false
		};
		const drop = () => {
			if (state.replacing === replacing) dropHeldVisits();
		};
		const finish = () => {
			if (state.replacing !== replacing) return;
			if (sameUrl(state.page?.url, target)) onFinish?.();
			else dropHeldVisits();
		};
		inertia.router.visit(target, {
			replace: true,
			onBefore: (visit) => {
				state.ownVisits.add(visit.url);
				const leg = current = {
					url: visit.url,
					started: false
				};
				let before = null;
				const remove = inertia.router.on("before", (event) => {
					if (event.detail.visit.url === leg.url) before = event;
				});
				queueMicrotask(() => {
					remove();
					if (current === leg && before?.defaultPrevented) drop();
				});
			},
			onStart: (visit) => {
				const leg = current;
				leg.started = true;
				if (visit.url === leg.url) return;
				let location = false;
				let exception = null;
				const removeLocation = inertia.router.on("location", () => {
					location = true;
				});
				const removeException = inertia.router.on("httpException", (event) => {
					exception = event;
					location = getHeader(event.detail.response.headers, "X-Inertia") === void 0;
				});
				queueMicrotask(() => {
					removeLocation();
					removeException();
					if (current === leg && (location || exception?.defaultPrevented)) drop();
				});
			},
			onCancel: () => {
				if (current.started) drop();
			},
			onSuccess: finish,
			onError: finish,
			onFinish: (visit) => {
				if (visit.url === current.url) drop();
			}
		});
		return;
	}
	state.pendingWrites++;
	let written = false;
	const markWritten = () => {
		written = true;
	};
	try {
		inertia.router[method]({
			url,
			preserveScroll: true,
			preserveState: true,
			rememberedState: rememberedStateWith(links),
			onSuccess: markWritten,
			onError: markWritten,
			onFinish: () => {
				state.pendingWrites--;
				if (!written && method === "push") state.history = state.history.filter((link) => link.id !== top?.id);
				if (state.replacing === replacing) onFinish?.();
				if (state.pendingWrites === 0 && state.historySyncHeld) {
					state.historySyncHeld = false;
					scheduleHistorySync();
				}
			}
		});
	} catch (error) {
		state.pendingWrites--;
		throw error;
	}
	const baseUrl = currentBaseUrl();
	if (!top) state.baseUrl = stack.baseUrl;
	else if (baseUrl && !wroteModalEntry(url, baseUrl)) state.modalEntries.push({
		url,
		baseUrl
	});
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
var dialog = null;
var registered = false;
/**
* Set the component that confirm() and alert() open unless the alertDialog
* config says otherwise, or null to ask with the browser's own dialog, and
* let guards ask with confirm() unless the confirm config says otherwise.
* The adapter's ModalRoot calls it.
*
* @internal
*/
function registerAlertDialog(component) {
	dialog = component;
	registered = true;
	configHooks.confirm = (message) => alertDialog() ? confirm(message) : window.confirm(message);
}
/**
* The component confirm() and alert() open: the alertDialog config, or the one
* the adapter registered. Null when there's neither.
*/
function alertDialog() {
	if (!registered) throw new Error("Inertia Modal is not set up. Pass withModal to the withApp option of createInertiaApp(), or render ModalRoot in your setup.");
	return getConfig("alertDialog") ?? dialog;
}
/**
* The text of the browser's own dialog, which has no description of its own.
*/
var browserMessage = (title, description) => description ? `${title}\n\n${description}` : title;
/**
* Ask the user in an alert dialog. Resolves to true once they confirm, and to
* false once they cancel, press Escape, or click outside the dialog.
*/
async function confirm(options) {
	const { title, description, confirmText, cancelText, variant } = typeof options === "string" ? { title: options } : options;
	const component = alertDialog();
	if (!component) return window.confirm(browserMessage(title, description));
	const { result } = await openAlertDialog(component, {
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
	const component = alertDialog();
	if (!component) {
		window.alert(browserMessage(title, description));
		return;
	}
	await openAlertDialog(component, {
		title,
		description,
		actionText: okText ?? getConfig("okText"),
		variant: variant ?? "default"
	});
}
/**
* Open the alert dialog as a component modal, and wait for it to close. Its action button resolves the modal with true.
*/
async function openAlertDialog(component, props) {
	return (await visitModal(component, { props: Object.fromEntries(Object.entries(props).filter(([, value]) => value !== void 0)) })).closed;
}
//#endregion
//#region src/context.ts
var modalKey = Symbol("inertiaui-modal");
var version = shallowRef(0);
var subscribed = false;
/**
* A ref that changes whenever the stack or one of its modals changes. Only
* the browser subscribes, so server-side rendering leaves the stack alone.
*/
function useStackVersion() {
	if (!subscribed && typeof window !== "undefined") {
		subscribed = true;
		stack.subscribe(() => {
			version.value = stack.getVersion();
		});
	}
	return version;
}
/**
* Keep the given values, leaving out the ones that are undefined or null.
*/
function definedValues(values) {
	return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== void 0 && value !== null));
}
/**
* Combine the options of a modal: the link or visit wins over the
* component, and the component wins over the config of its type.
*/
function resolveConfig(declared, visit) {
	const options = definedValues(visit);
	const component = definedValues(declared);
	const visitSlideover = "type" in visit ? visit.type ? visit.type === "slideover" : void 0 : options.slideover;
	const slideover = Boolean(visitSlideover ?? component.slideover ?? getConfig("type") === "slideover");
	const pick = (key) => options[key] ?? component[key] ?? getConfigByType(slideover, key);
	return {
		slideover,
		closeButton: pick("closeButton"),
		closeExplicitly: pick("closeExplicitly"),
		closeOnClickOutside: pick("closeOnClickOutside"),
		closeOnEscape: pick("closeOnEscape"),
		initialFocus: options.initialFocus ?? component.initialFocus ?? null,
		finalFocus: options.finalFocus ?? component.finalFocus ?? null,
		blocking: options.blocking ?? component.blocking ?? true,
		maxWidth: pick("maxWidth"),
		position: pick("position"),
		partClasses: {
			...getConfigByType(slideover, "partClasses"),
			...component.partClasses,
			...options.partClasses
		},
		portal: options.portal ?? component.portal ?? getConfig("portal"),
		stack: options.stack ?? component.stack ?? getConfig("stack"),
		role: options.role ?? component.role ?? getConfig("role"),
		scroll: pick("scroll"),
		fullscreen: pick("fullscreen"),
		fullscreenBelow: pick("fullscreenBelow"),
		swipeToClose: pick("swipeToClose"),
		sheetBelow: pick("sheetBelow"),
		reloadOnClose: options.reloadOnClose ?? component.reloadOnClose ?? getConfig("reloadOnClose")
	};
}
var contexts = /* @__PURE__ */ new WeakMap();
/**
* The context of a modal, created once per modal.
*/
function contextFor(modal) {
	const existing = contexts.get(modal);
	if (existing) return existing;
	const version = useStackVersion();
	const live = (read) => computed(() => (version.value, read()));
	const declared = shallowRef(() => ({}));
	const visit = live(() => modal.config);
	const context = {
		id: modal.id,
		name: modal.name,
		titleId: modal.titleId,
		descriptionId: modal.descriptionId,
		instance: markRaw(modal),
		props: live(() => modal.props),
		config: computed(() => resolveConfig(declared.value(), visit.value)),
		index: live(() => modal.index),
		isOpen: live(() => modal.isOpen),
		onTopOfStack: live(() => modal.onTopOfStack),
		shouldRender: live(() => modal.shouldRender),
		loading: live(() => modal.loading),
		get closed() {
			return modal.closed;
		},
		portalContainer: live(() => modal.portalContainer),
		declared,
		close: (reason, options) => modal.close(typeof reason === "string" ? reason : void 0, isOptions(options) ? options : {}),
		resolve: (result, options) => modal.resolve(result, options),
		closeOnSuccess: (options) => modal.closeOnSuccess(options),
		guard: (isDirty, message) => {
			const remove = modal.guard(isDirty, message);
			if (getCurrentInstance()) onBeforeUnmount(remove);
			return remove;
		},
		setOpen: (open) => modal.setOpen(open),
		afterEnter: () => modal.afterEnter(),
		afterLeave: () => modal.afterLeave(),
		reload: (options) => modal.reload(isOptions(options) ? options : {}),
		poll: (interval, options, pollOptions) => modal.poll(interval, options, pollOptions),
		emit: (event, ...args) => modal.emit(event, ...args),
		on: (event, callback) => modal.on(event, callback),
		off: (event, callback) => modal.off(event, callback),
		onBeforeClose: (callback) => modal.onBeforeClose(callback),
		getParentModal: () => modal.getParentModal(),
		getChildModal: () => modal.getChildModal()
	};
	contexts.set(modal, context);
	return context;
}
function isOptions(value) {
	return value !== null && typeof value === "object" && !(typeof Event !== "undefined" && value instanceof Event);
}
/**
* The modal the component renders in: a modal page, or a local modal. Null outside a modal.
*/
function useModal() {
	return inject(modalKey, null);
}
/**
* The modal stack, from any component.
*/
function useModalStack() {
	const version = useStackVersion();
	return {
		stack: computed(() => (version.value, [...stack.modals])),
		baseUrl: computed(() => (version.value, stack.modals.length > 0 ? stack.baseUrl : null)),
		visitModal,
		prefetch,
		flushPrefetchedModals,
		reloadAll,
		closeAll: (force = false) => stack.closeAll("programmatic", {
			force,
			immediate: force
		})
	};
}
/**
* The listeners among a component's attributes that listen to modal events,
* such as @user-greets, keyed by event name. Listeners of DOM events stay on
* the element. Each listener reads the attribute when it fires, so it follows
* changes to the handler.
*/
function modalListeners(attrs) {
	return Object.fromEntries(Object.keys(attrs).filter((key) => /^on[A-Z]/.test(key) && !isStandardDomEvent(key)).map((key) => [key.slice(2), (...args) => {
		const handler = attrs[key];
		(Array.isArray(handler) ? handler : [handler]).forEach((callback) => typeof callback === "function" && callback(...args));
	}]));
}
/**
* The attributes that stay on the element: everything except the modal event listeners.
*/
function elementAttrs(attrs) {
	return Object.fromEntries(Object.entries(attrs).filter(([key]) => !/^on[A-Z]/.test(key) || isStandardDomEvent(key)));
}
/**
* What the ref of a Modal or HeadlessModal exposes: the methods and current
* state of the modal it renders, or of the last one opened for a local modal.
*/
function exposeFor(current) {
	return {
		afterLeave: () => current()?.afterLeave(),
		close: (reason, options) => current()?.close(reason, options) ?? Promise.resolve(true),
		resolve: (result, options) => current()?.resolve(result, options) ?? Promise.resolve(true),
		emit: (event, ...args) => current()?.emit(event, ...args),
		getChildModal: () => current()?.getChildModal() ?? null,
		getParentModal: () => current()?.getParentModal() ?? null,
		reload: (options) => current()?.reload(options) ?? Promise.resolve(),
		setOpen: (open) => current()?.setOpen(open),
		get config() {
			return current()?.config.value;
		},
		get id() {
			return current()?.id;
		},
		get index() {
			return current()?.index.value;
		},
		get isOpen() {
			return current()?.isOpen.value ?? false;
		},
		get modalContext() {
			return current();
		},
		get onTopOfStack() {
			return current()?.onTopOfStack.value ?? false;
		},
		get props() {
			return current()?.props.value;
		},
		get shouldRender() {
			return current()?.shouldRender.value ?? false;
		}
	};
}
/**
* Call the callbacks as a modal moves through its states: afterEnter once it
* finished its enter transition, blur when another modal opens on top of it,
* focus when it is on top again, close when it starts closing, and afterLeave
* once it has left the stack. A kept local modal goes through them each time
* it opens, which calls open.
*/
function watchModal(modal, callbacks) {
	let state = modal.state;
	let top = modal.onTopOfStack;
	let entered = false;
	let watching = true;
	const enter = () => {
		if (watching && !entered && modal.isOpen && modal.entered) {
			entered = true;
			callbacks.afterEnter?.();
		}
	};
	const unsubscribe = stack.subscribe(() => {
		const previous = state;
		state = modal.state;
		if (state === "open" && previous !== "open") {
			top = modal.onTopOfStack;
			entered = false;
			callbacks.open?.();
		}
		enter();
		if (state === "open" && top !== modal.onTopOfStack) if (modal.onTopOfStack) queueMicrotask(() => watching && modal.isOpen && modal.onTopOfStack && callbacks.focus?.());
		else callbacks.blur?.();
		top = modal.onTopOfStack;
		if (previous === "open" && state !== "open") callbacks.close?.(modal.closeEvent);
		if (state === "closed" && previous !== "closed") {
			if (!modal.keepMounted) stop();
			callbacks.afterLeave?.();
		}
	});
	const stop = () => {
		watching = false;
		unsubscribe();
	};
	queueMicrotask(enter);
	return stop;
}
//#endregion
//#region src/Deferred.ts
/**
* Renders the fallback slot until the given props have loaded. Inside a modal
* it waits for the modal's deferred props, and outside one it renders
* Inertia's Deferred component.
*/
var Deferred_default = defineComponent({
	name: "Deferred",
	props: { data: {
		type: [String, Array],
		required: true
	} },
	setup(props, { slots, attrs }) {
		const modal = useModal();
		if (!modal) return () => h(Deferred, {
			...attrs,
			data: props.data
		}, slots);
		const loaded = computed(() => (Array.isArray(props.data) ? props.data : [props.data]).every((key) => getPath(modal.props.value, key) !== void 0));
		return () => loaded.value ? h(Fragment, { key: "default" }, slots.default?.({ reloading: false }) ?? []) : h(Fragment, { key: "fallback" }, slots.fallback?.({}) ?? []);
	}
});
//#endregion
//#region src/ModalScope.ts
/**
* Provides a modal to the components it renders, so useModal(), Modal, and
* HeadlessModal find it.
*/
var ModalScope_default = defineComponent({
	name: "ModalScope",
	props: { modal: {
		type: Object,
		required: true
	} },
	setup(props, { slots }) {
		provide(modalKey, contextFor(props.modal));
		return () => slots.default?.();
	}
});
//#endregion
//#region src/props.ts
/**
* The modal options that Modal, HeadlessModal, and ModalLink accept as props.
* Each defaults to undefined, so an option that isn't passed falls back to
* the next source instead of becoming false.
*/
var modalOptionProps = {
	slideover: {
		type: Boolean,
		default: void 0
	},
	closeButton: {
		type: Boolean,
		default: void 0
	},
	closeExplicitly: {
		type: Boolean,
		default: void 0
	},
	closeOnClickOutside: {
		type: Boolean,
		default: void 0
	},
	closeOnEscape: {
		type: Boolean,
		default: void 0
	},
	initialFocus: {
		type: [String, Object],
		default: void 0
	},
	finalFocus: {
		type: [String, Object],
		default: void 0
	},
	blocking: {
		type: Boolean,
		default: void 0
	},
	maxWidth: {
		type: String,
		default: void 0
	},
	position: {
		type: String,
		default: void 0
	},
	partClasses: {
		type: Object,
		default: void 0
	},
	portal: {
		type: [String, Object],
		default: void 0
	},
	stack: {
		type: String,
		default: void 0
	},
	role: {
		type: String,
		default: void 0
	},
	scroll: {
		type: String,
		default: void 0
	},
	fullscreen: {
		type: Boolean,
		default: void 0
	},
	fullscreenBelow: {
		type: [String, Boolean],
		default: void 0
	},
	swipeToClose: {
		type: Boolean,
		default: void 0
	},
	sheetBelow: {
		type: [String, Boolean],
		default: void 0
	},
	reloadOnClose: {
		type: [
			Boolean,
			String,
			Object
		],
		default: void 0
	}
};
/**
* The modal options among the given props that were passed.
*/
function modalOptions(props) {
	return Object.fromEntries(Object.keys(modalOptionProps).flatMap((key) => props[key] === void 0 ? [] : [[key, props[key]]]));
}
//#endregion
//#region src/HeadlessModal.ts
/**
* The components that declare each local modal, by name. The last one
* mounted renders its modals, so a name declared twice doesn't render twice.
*/
var declarations = reactive(/* @__PURE__ */ new Map());
var HeadlessModal_default = defineComponent({
	name: "HeadlessModal",
	inheritAttrs: false,
	props: {
		/** Declares a local modal, opened with visitModal('#name') or a ModalLink to #name. */
		name: String,
		/** Keeps the content of a local modal mounted, and hidden, while it's closed. */
		keepMounted: {
			type: Boolean,
			default: false
		},
		...modalOptionProps
	},
	emits: [
		"focus",
		"blur",
		"close",
		"close-prevented",
		"success",
		"after-enter",
		"after-leave"
	],
	slots: Object,
	setup(props, { slots, attrs, emit, expose }) {
		const events = {
			onFocus: () => emit("focus"),
			onBlur: () => emit("blur"),
			onClose: (event) => emit("close", event),
			onClosePrevented: (event) => emit("close-prevented", event),
			onSuccess: () => emit("success"),
			onAfterEnter: () => emit("after-enter"),
			onAfterLeave: () => emit("after-leave")
		};
		if (props.name) {
			const name = props.name;
			const self = getCurrentInstance().type;
			const declaration = markRaw({});
			const version = useStackVersion();
			let unregister = null;
			onMounted(() => {
				unregister = stack.registerLocalModal(name, { keepMounted: props.keepMounted });
				declarations.set(name, [...declarations.get(name) ?? [], declaration]);
			});
			onBeforeUnmount(() => {
				declarations.set(name, (declarations.get(name) ?? []).filter((other) => other !== declaration));
				unregister?.();
				if (!stack.hasLocalModal(name)) stack.modals.filter((modal) => modal.name === name && modal.isOpen).forEach((modal) => modal.close("navigation", {
					force: true,
					immediate: true
				}));
			});
			const modals = computed(() => {
				version.value;
				const declared = declarations.get(name) ?? [];
				const kept = stack.keptModal(name);
				if (declared[declared.length - 1] !== declaration) return [];
				return kept ? [kept] : stack.modals.filter((modal) => modal.name === name && modal.shouldRender);
			});
			expose(exposeFor(() => modals.value.length ? contextFor(modals.value[modals.value.length - 1]) : null));
			return () => modals.value.map((modal) => h(ModalScope_default, {
				key: modal.id,
				modal
			}, () => h(self, {
				...modalOptions(props),
				...attrs,
				...events
			}, slots)));
		}
		const context = inject(modalKey, null);
		expose(exposeFor(() => context));
		if (!context) return () => null;
		const modal = context.instance;
		let cleanups = [];
		context.declared.value = () => modalOptions(props);
		trackReloadOnClose(modal, () => context.config.value.reloadOnClose);
		onMounted(() => {
			modal.mounted = true;
			let untrackBlocking = () => {};
			const trackBlocking = () => {
				untrackBlocking();
				untrackBlocking = context.config.value.blocking ? trackBlockingModal(modal) : () => {};
			};
			trackBlocking();
			cleanups = [
				...Object.entries(modalListeners(attrs)).map(([event, listener]) => modal.on(event, listener)),
				modal.on("close-prevented", events.onClosePrevented),
				watchModal(modal, {
					open: events.onSuccess,
					focus: events.onFocus,
					blur: events.onBlur,
					close: events.onClose,
					afterEnter: events.onAfterEnter,
					afterLeave: events.onAfterLeave
				}),
				watch(context.isOpen, (open) => {
					if (open) trackBlocking();
				}),
				() => untrackBlocking()
			];
			if (modal.isOpen) emit("success");
		});
		onBeforeUnmount(() => {
			cleanups.forEach((cleanup) => cleanup());
			modal.mounted = false;
			if (modal.state === "closing") modal.afterLeave();
		});
		return () => context.shouldRender.value || modal.keepMounted ? slots.default?.({
			...context.props.value,
			props: context.props.value,
			id: context.id,
			index: context.index.value,
			isOpen: context.isOpen.value,
			onTopOfStack: context.onTopOfStack.value,
			shouldRender: context.shouldRender.value,
			loading: context.loading.value,
			config: context.config.value,
			modalContext: context,
			afterEnter: context.afterEnter,
			afterLeave: context.afterLeave,
			close: context.close,
			resolve: context.resolve,
			emit: context.emit,
			getChildModal: context.getChildModal,
			getParentModal: context.getParentModal,
			reload: context.reload,
			setOpen: context.setOpen,
			titleId: context.titleId,
			descriptionId: context.descriptionId
		}) : null;
	}
});
//#endregion
//#region src/InfiniteScroll.ts
var MERGE_INTENT_HEADER = "X-Inertia-Infinite-Scroll-Merge-Intent";
function resolveElement(value, fallback) {
	if (!value) return fallback;
	if (typeof value === "string") return document.querySelector(value);
	return typeof value === "function" ? value() : value;
}
/**
* Inertia's InfiniteScroll, loading the pages of a scroll prop of the modal it
* renders in. Outside a modal, it is Inertia's own.
*/
var InfiniteScroll_default = defineComponent({
	name: "InfiniteScroll",
	inheritAttrs: false,
	props: {
		/** The name of the scroll prop, such as one from Inertia::scroll(). */
		data: {
			type: String,
			required: true
		},
		/** How many pixels before the start or end of the list the next page loads. */
		buffer: {
			type: Number,
			default: 0
		},
		as: {
			type: String,
			default: "div"
		},
		/** Load pages with a button only. */
		manual: {
			type: Boolean,
			default: false
		},
		/** Switch to loading with a button after this many pages. */
		manualAfter: {
			type: Number,
			default: 0
		},
		/** Keep the URL as it is. Inside a modal, the URL never changes. */
		preserveUrl: {
			type: Boolean,
			default: false
		},
		/** The list grows upward, such as a chat. */
		reverse: {
			type: Boolean,
			default: false
		},
		/** Scroll to the bottom when the list mounts. Defaults to reverse. */
		autoScroll: {
			type: Boolean,
			default: void 0
		},
		onlyNext: {
			type: Boolean,
			default: false
		},
		onlyPrevious: {
			type: Boolean,
			default: false
		},
		params: {
			type: Object,
			default: () => ({})
		},
		itemsElement: {
			type: [
				String,
				Function,
				Object
			],
			default: null
		},
		startElement: {
			type: [
				String,
				Function,
				Object
			],
			default: null
		},
		endElement: {
			type: [
				String,
				Function,
				Object
			],
			default: null
		}
	},
	setup(componentProps, { slots, attrs, expose }) {
		const modal = useModal();
		if (!modal) {
			const inertia = ref(null);
			expose({
				fetchNext: (options) => (inertia.value?.fetchNext)?.(options),
				fetchPrevious: (options) => (inertia.value?.fetchPrevious)?.(options),
				hasPrevious: () => (inertia.value?.hasPrevious)?.() ?? false,
				hasNext: () => (inertia.value?.hasNext)?.() ?? false
			});
			return () => h(InfiniteScroll, {
				...attrs,
				...componentProps,
				ref: inertia
			}, slots);
		}
		return useModalInfiniteScroll(modal, componentProps, {
			slots,
			attrs,
			expose
		});
	}
});
function useModalInfiniteScroll(modal, props, { slots, attrs, expose }) {
	const scrollProp = computed(() => (modal.props.value, modal.instance.page?.scrollProps?.[props.data]));
	if (!scrollProp.value) throw new Error(`The modal's page does not contain a scroll prop named "${props.data}".`);
	const pages = ref({
		previous: scrollProp.value.previousPage,
		next: scrollProp.value.nextPage
	});
	const loadingSide = ref(null);
	const failed = ref({
		previous: false,
		next: false
	});
	const requestCount = ref(0);
	const startRef = ref(null);
	const endRef = ref(null);
	const itemsRef = ref(null);
	const startElement = computed(() => resolveElement(props.startElement, startRef.value));
	const endElement = computed(() => resolveElement(props.endElement, endRef.value));
	const itemsElement = computed(() => resolveElement(props.itemsElement, itemsRef.value));
	const scrollableParent = () => getScrollableParent(itemsElement.value) ?? document.scrollingElement;
	const hasPrevious = computed(() => Boolean(pages.value.previous));
	const hasNext = computed(() => Boolean(pages.value.next));
	const autoLoad = computed(() => !props.manual && !(props.manualAfter > 0 && requestCount.value >= props.manualAfter));
	watch(scrollProp, (loaded) => {
		if (loaded?.reset) {
			pages.value = {
				previous: loaded.previousPage,
				next: loaded.nextPage
			};
			failed.value = {
				previous: false,
				next: false
			};
			requestCount.value = 0;
		}
	});
	function fetchPage(side, reloadOptions = {}) {
		const page = pages.value[side];
		if (loadingSide.value || page === null || page === void 0) return;
		const options = {
			...props.params,
			...reloadOptions
		};
		const parent = scrollableParent();
		const preserved = parent && side === "previous" !== props.reverse ? {
			parent,
			height: parent.scrollHeight
		} : null;
		loadingSide.value = side;
		failed.value[side] = false;
		modal.reload({
			preserveErrors: true,
			...options,
			data: {
				...options.data,
				[scrollProp.value.pageName]: page
			},
			only: [...options.only ?? [], props.data],
			preserveUrl: true,
			headers: {
				[MERGE_INTENT_HEADER]: side === "previous" ? "prepend" : "append",
				...options.headers
			},
			onSuccess: (loadedProps) => {
				const loaded = modal.instance.page?.scrollProps?.[props.data];
				if (loaded) pages.value = {
					...pages.value,
					[side]: side === "next" ? loaded.nextPage : loaded.previousPage
				};
				requestCount.value++;
				options.onSuccess?.(loadedProps);
			},
			onError: (error) => {
				failed.value[side] = true;
				options.onError?.(error);
			},
			onFinish: () => {
				loadingSide.value = null;
				options.onFinish?.();
				if (preserved) nextTick(() => preserved.parent.scrollTop += preserved.parent.scrollHeight - preserved.height);
			}
		});
	}
	onMounted(() => {
		if (props.autoScroll ?? props.reverse) {
			const parent = scrollableParent();
			parent?.scrollTo({
				top: parent.scrollHeight,
				behavior: "instant"
			});
		}
	});
	watchEffect((onCleanup) => {
		if (!autoLoad.value || loadingSide.value) return;
		const triggers = /* @__PURE__ */ new Map();
		if (hasPrevious.value && !failed.value.previous && !props.onlyNext && startElement.value) triggers.set(startElement.value, "previous");
		if (hasNext.value && !failed.value.next && !props.onlyPrevious && endElement.value) triggers.set(endElement.value, "next");
		if (triggers.size === 0) return;
		const root = getScrollableParent(itemsElement.value);
		const observers = [...triggers].map(([element, side]) => observeVisibility(element, (visible) => visible && fetchPage(side), {
			root,
			rootMargin: `${props.buffer}px`
		}));
		onCleanup(() => observers.forEach((observer) => observer.cleanup()));
	});
	expose({
		fetchNext: (options) => fetchPage("next", options),
		fetchPrevious: (options) => fetchPage("previous", options),
		hasPrevious: () => hasPrevious.value,
		hasNext: () => hasNext.value
	});
	return () => {
		const loadingPrevious = loadingSide.value === "previous";
		const loadingNext = loadingSide.value === "next";
		const failedPrevious = failed.value.previous;
		const failedNext = failed.value.next;
		const shared = {
			loadingPrevious,
			loadingNext,
			failedPrevious,
			failedNext,
			hasPrevious: hasPrevious.value,
			hasNext: hasNext.value
		};
		const headerAutoMode = autoLoad.value && !props.onlyNext;
		const footerAutoMode = autoLoad.value && !props.onlyPrevious;
		const rendered = [];
		if (!props.startElement) {
			const previous = {
				...shared,
				loading: loadingPrevious,
				failed: failedPrevious,
				fetch: () => fetchPage("previous"),
				autoMode: headerAutoMode,
				manualMode: !headerAutoMode,
				hasMore: hasPrevious.value
			};
			rendered.push(h("div", { ref: startRef }, slots.previous ? slots.previous(previous) : loadingPrevious ? slots.loading?.(previous) : void 0));
		}
		rendered.push(h(props.as, {
			...attrs,
			ref: itemsRef
		}, slots.default?.({
			...shared,
			loading: loadingPrevious || loadingNext,
			failed: failedPrevious || failedNext
		})));
		if (!props.endElement) {
			const next = {
				...shared,
				loading: loadingNext,
				failed: failedNext,
				fetch: () => fetchPage("next"),
				autoMode: footerAutoMode,
				manualMode: !footerAutoMode,
				hasMore: hasNext.value
			};
			rendered.push(h("div", { ref: endRef }, slots.next ? slots.next(next) : loadingNext ? slots.loading?.(next) : void 0));
		}
		return h(Fragment, props.reverse ? rendered.reverse() : rendered);
	};
}
//#endregion
//#region src/ModalLink.ts
/**
* Whether the role is one of a dialog. Any other role, such as menuitem, belongs to the link itself.
*/
var isDialogRole = (role) => role === "dialog" || role === "alertdialog";
/**
* A link that opens its URL in a modal, or a local modal when it starts with #.
*/
var ModalLink_default = defineComponent({
	name: "ModalLink",
	inheritAttrs: false,
	props: {
		href: {
			type: String,
			required: true
		},
		method: {
			type: String,
			default: "get"
		},
		data: {
			type: Object,
			default: () => ({})
		},
		as: {
			type: [
				String,
				Object,
				Function
			],
			default: "a"
		},
		headers: {
			type: Object,
			default: () => ({})
		},
		queryStringArrayFormat: {
			type: String,
			default: "brackets"
		},
		/** Show the modal's URL in the address bar and give it a history entry. Defaults to the navigate config. */
		navigate: {
			type: Boolean,
			default: void 0
		},
		/** Replace the modal on top of the stack instead of stacking on it. */
		replace: {
			type: Boolean,
			default: void 0
		},
		/** Open the modal at once, with a loading panel, and show the page once the server responds. */
		instant: {
			type: Boolean,
			default: false
		},
		progress: {
			type: [Boolean, Object],
			default: void 0
		},
		beforeClose: {
			type: Function,
			default: void 0
		},
		/** Ask with confirm() first, as a title or the options, and leave the modal closed when the user cancels. */
		confirm: {
			type: [String, Object],
			default: void 0
		},
		prefetch: {
			type: [
				Boolean,
				String,
				Array
			],
			default: false
		},
		cacheFor: {
			type: [
				Number,
				String,
				Array
			],
			default: 3e4
		},
		cacheTags: {
			type: [String, Array],
			default: void 0
		},
		...modalOptionProps,
		role: {
			type: String,
			default: void 0
		}
	},
	emits: [
		"after-enter",
		"after-leave",
		"blur",
		"close",
		"close-prevented",
		"error",
		"focus",
		"start",
		"success",
		"prefetching",
		"prefetched"
	],
	setup(props, { slots, attrs, emit }) {
		const loading = ref(false);
		let hoverTimeout;
		let unwatch = null;
		const prefetchModes = () => {
			const option = props.prefetch;
			return option === true ? ["hover"] : option === false ? [] : Array.isArray(option) ? option : [option];
		};
		const startPrefetch = () => prefetch(props.href, {
			method: props.method,
			data: props.data,
			headers: props.headers,
			queryStringArrayFormat: props.queryStringArrayFormat,
			cacheFor: props.cacheFor,
			cacheTags: props.cacheTags,
			onPrefetching: () => emit("prefetching"),
			onPrefetched: () => emit("prefetched")
		});
		async function open() {
			if (loading.value || props.confirm && !await confirm(props.confirm)) return;
			if (!props.href.startsWith("#")) {
				loading.value = true;
				emit("start");
			}
			const { role, ...options } = modalOptions(props);
			visitModal(props.href, {
				method: props.method,
				data: props.data,
				headers: props.headers,
				queryStringArrayFormat: props.queryStringArrayFormat,
				config: isDialogRole(role) ? {
					...options,
					role
				} : options,
				navigate: props.navigate,
				replace: props.replace,
				instant: props.instant,
				progress: props.progress,
				beforeClose: props.beforeClose,
				listeners: modalListeners(attrs),
				onClose: (event) => emit("close", event),
				onAfterLeave: () => {
					unwatch?.();
					unwatch = null;
					emit("after-leave");
				},
				onClosePrevented: (event) => emit("close-prevented", event)
			}).then((modal) => {
				if (!modal.isOpen) return;
				unwatch?.();
				unwatch = watchModal(modal, {
					focus: () => emit("focus"),
					blur: () => emit("blur"),
					afterEnter: () => emit("after-enter")
				});
				emit("success");
			}).catch((error) => {
				console.error(error);
				emit("error", error);
			}).finally(() => loading.value = false);
		}
		function onClick(event) {
			const href = props.href;
			if (event?.currentTarget instanceof Element && !href.startsWith("#") && props.method === "get" && !shouldIntercept(event)) return;
			event?.preventDefault?.();
			open();
		}
		function onMouseenter() {
			if (prefetchModes().includes("hover")) hoverTimeout = setTimeout(startPrefetch, 75);
		}
		function onMouseleave() {
			clearTimeout(hoverTimeout);
		}
		function onMousedown(event) {
			if (prefetchModes().includes("click") && event.button === 0) startPrefetch();
		}
		onMounted(() => {
			if (prefetchModes().includes("mount")) startPrefetch();
		});
		onBeforeUnmount(() => {
			clearTimeout(hoverTimeout);
			unwatch?.();
		});
		return () => h(props.as, mergeProps(elementAttrs(attrs), {
			...props.as === "a" || typeof props.as !== "string" ? { href: props.href } : {},
			...props.role && !isDialogRole(props.role) ? { role: props.role } : {},
			onClick,
			onMouseenter,
			onMouseleave,
			onMousedown
		}), Object.fromEntries(Object.entries(slots).map(([name, slot]) => [name, (slotProps) => slot?.({
			...slotProps,
			loading: loading.value
		})])));
	}
});
//#endregion
//#region src/root.ts
/**
* The props a page modal's or component modal's component receives: the props it declares.
*/
function componentProps(modal) {
	const declared = modal.component.props;
	return Object.fromEntries((Array.isArray(declared) ? declared : Object.keys(declared ?? {})).filter((key) => key in modal.props).map((key) => [key, modal.props[key]]));
}
/**
* Renders the backdrop, the modals opened from the server or from a component,
* and the loading panel of instant modals, as a flat list. Local modals render
* where they're declared.
*/
var ModalRenderer = defineComponent({
	name: "ModalRenderer",
	props: {
		loading: {
			type: Function,
			required: true
		},
		backdrop: {
			type: Function,
			default: void 0
		}
	},
	setup(props) {
		const version = useStackVersion();
		const mounted = ref(false);
		onMounted(() => mounted.value = true);
		return () => {
			version.value;
			if (!mounted.value) return null;
			return [props.backdrop?.(), ...stack.modals.filter((modal) => (modal.loading || modal.component && !modal.name) && modal.shouldRender).map((modal) => h(ModalScope_default, {
				key: modal.id,
				modal
			}, () => {
				const component = modal.loading ? props.loading() : modal.component;
				return component && h(component, modal.loading ? null : componentProps(modal));
			}))];
		};
	}
});
/**
* Define the component that wraps the Inertia App: connects the modal stack
* to the router, renders the skeleton for a modal page that is the main page,
* and renders the modals, with the given defaults.
*/
function defineModalRoot(defaults) {
	return defineComponent({
		name: "ModalRoot",
		props: {
			/** The component to render beneath a modal on a direct visit. Defaults to the skeleton config. */
			skeleton: {
				type: [Object, Function],
				default: void 0
			},
			/** The component an instant modal renders while it loads, with a Modal or HeadlessModal at its root. Defaults to the loading config. */
			loading: {
				type: [Object, Function],
				default: void 0
			}
		},
		setup(props, { slots }) {
			const slotSkeleton = markRaw(defineComponent({
				name: "ModalSkeletonSlot",
				render: () => slots.skeleton?.()
			}));
			const skeleton = () => props.skeleton ?? (slots.skeleton ? slotSkeleton : null) ?? getConfig("skeleton") ?? defaults.skeleton;
			const slotLoading = defaults.loadingSlot(() => slots.loading?.());
			const loading = () => props.loading ?? (slots.loading ? slotLoading : null) ?? getConfig("loading") ?? defaults.loading;
			const resolvers = /* @__PURE__ */ new WeakMap();
			let installed = false;
			const withSkeleton = (vnode) => {
				const { initialPage, initialComponent, resolveComponent } = vnode.props ?? {};
				if (!initialPage) return insideOf(vnode);
				if (!installed && typeof window !== "undefined") {
					installed = true;
					registerAlertDialog(defaults.alertDialog);
					install({
						initialPage,
						hasLoadingPanel: () => loading() !== null
					});
				}
				if (resolveComponent && !resolvers.has(resolveComponent)) resolvers.set(resolveComponent, resolveWithSkeleton(resolveComponent, skeleton));
				return cloneVNode(vnode, {
					initialComponent: initialComponentFor(initialPage, initialComponent, skeleton),
					resolveComponent: resolveComponent && resolvers.get(resolveComponent)
				});
			};
			const insideOf = (vnode) => {
				const children = vnode.children;
				const slot = children && typeof children === "object" ? children.default : void 0;
				if (!Array.isArray(children) && !slot) return vnode;
				const clone = cloneVNode(vnode);
				if (Array.isArray(children)) clone.children = children.map(findApp);
				else {
					const { _: _compiled, ...rest } = children;
					clone.children = {
						...rest,
						default: (...args) => findApp(slot(...args))
					};
				}
				return clone;
			};
			const findApp = (node) => Array.isArray(node) ? node.map(findApp) : isVNode(node) ? withSkeleton(node) : node;
			onMounted(() => {
				if (!installed) throw new Error("Inertia Modal's ModalRoot didn't find Inertia's App among its children.");
			});
			return () => [findApp(slots.default?.() ?? []), h(ModalRenderer, {
				loading,
				backdrop: defaults.backdrop ?? void 0
			})];
		}
	});
}
/**
* Render the root component of the app inside the ModalRoot, once.
*/
function wrapApp(app, ModalRoot) {
	const root = app._component;
	const render = root.render;
	if (!render || root.__inertiauiModal) return;
	root.__inertiauiModal = true;
	root.render = (...args) => h(ModalRoot, null, { default: () => render(...args) });
}
//#endregion
//#region src/WhenVisible.ts
/**
* Loads the given props once the element scrolls into view. Inside a modal
* it reloads the modal, and outside one it renders Inertia's WhenVisible component.
*/
var WhenVisible_default = defineComponent({
	name: "WhenVisible",
	props: {
		data: {
			type: [String, Array],
			default: void 0
		},
		params: {
			type: Object,
			default: void 0
		},
		buffer: {
			type: Number,
			default: 0
		},
		as: {
			type: String,
			default: "div"
		},
		always: {
			type: Boolean,
			default: false
		}
	},
	setup(props, { slots, attrs }) {
		const modal = useModal();
		if (!modal) return () => h(WhenVisible, {
			...attrs,
			...props
		}, slots);
		const loaded = ref(false);
		const fetching = ref(false);
		const element = ref(null);
		let visibility = null;
		const keys = computed(() => props.data ? Array.isArray(props.data) ? props.data : [props.data] : []);
		function reloadOptions() {
			if (props.data) return {
				...props.params,
				only: keys.value
			};
			if (!props.params) throw new Error("You must provide either a `data` or `params` prop.");
			return props.params;
		}
		function observe() {
			visibility?.cleanup();
			if (!element.value) return;
			visibility = observeVisibility(element.value, (visible) => {
				if (!visible || fetching.value || !props.always && loaded.value) return;
				const options = reloadOptions();
				fetching.value = true;
				modal.reload({
					preserveErrors: true,
					...options,
					onStart: () => {
						fetching.value = true;
						options.onStart?.();
					},
					onFinish: () => {
						loaded.value = true;
						fetching.value = false;
						options.onFinish?.();
						if (!props.always) visibility?.cleanup();
					}
				});
			}, { rootMargin: `${props.buffer}px` });
		}
		watch(() => keys.value.map((key) => getPath(modal.props.value, key)), () => {
			const exists = keys.value.length > 0 && keys.value.every((key) => getPath(modal.props.value, key) !== void 0);
			loaded.value = exists;
			if (!exists || props.always) nextTick(observe);
		}, { immediate: true });
		onUnmounted(() => visibility?.cleanup());
		return () => [props.always || !loaded.value ? h(props.as, { ref: element }) : null, loaded.value ? slots.default?.({ fetching: fetching.value }) : slots.fallback?.({})];
	}
});
//#endregion
export { stack as C, resetConfig as D, putConfig as E, isLastBlockingModal as S, getConfig as T, prefetch as _, InfiniteScroll_default as a, focusAfterLeave as b, modalOptions as c, useModal as d, useModalStack as f, flushPrefetchedModals as g, confirm as h, ModalLink_default as i, Deferred_default as l, alert as m, defineModalRoot as n, HeadlessModal_default as o, useStackVersion as p, wrapApp as r, modalOptionProps as s, WhenVisible_default as t, exposeFor as u, visitModal as v, configureInertia as w, focusTarget as x, dismiss as y };

//# sourceMappingURL=runtime.js.map