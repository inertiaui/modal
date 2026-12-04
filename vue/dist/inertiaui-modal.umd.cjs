(function(global, factory) {
	typeof exports === "object" && typeof module !== "undefined" ? factory(exports, require("@inertiajs/vue3"), require("@inertiaui/vanilla"), require("@inertiajs/core"), require("vue")) : typeof define === "function" && define.amd ? define([
		"exports",
		"@inertiajs/vue3",
		"@inertiaui/vanilla",
		"@inertiajs/core",
		"vue"
	], factory) : (global = typeof globalThis !== "undefined" ? globalThis : global || self, factory(global.InertiaUIModal = {}, global.InertiaVue3, global.InertiaUIVanilla, global.InertiaCore, global.Vue));
})(this, function(exports, _inertiajs_vue3, _inertiaui_vanilla, _inertiajs_core, vue) {
	Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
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
	var defaultConfig = () => ({
		type: "modal",
		navigate: false,
		useNativeDialog: true,
		progress: { delay: 250 },
		portal: "body",
		skeleton: null,
		modal: {
			closeButton: true,
			closeExplicitly: false,
			closeOnClickOutside: true,
			maxWidth: "lg",
			paddingClasses: "p-iui-modal-padding",
			panelClasses: "rounded-iui-modal border border-iui-modal-border bg-iui-modal-surface text-iui-modal-foreground shadow-iui-modal",
			position: "center"
		},
		slideover: {
			closeButton: true,
			closeExplicitly: false,
			closeOnClickOutside: true,
			maxWidth: "sm",
			paddingClasses: "p-iui-modal-slideover-padding",
			panelClasses: "min-h-full border-iui-modal-border bg-iui-modal-surface text-iui-modal-foreground shadow-iui-modal data-[position=left]:border-r data-[position=right]:border-l",
			position: "right"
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
	function generateId() {
		return generateIdUsingCallback ? generateIdUsingCallback() : (0, _inertiaui_vanilla.generateId)("inertiaui_modal_");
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
	* Determine if two URLs point to the same path and query string, ignoring the hash.
	*/
	function sameUrl(a, b) {
		if (!a || !b) return false;
		return toPath(a, { hash: false }) === toPath(b, { hash: false });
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
	//#region ../common/inertia.ts
	/**
	* The router, HTTP client, and progress bar the modal stack works with:
	* those of @inertiajs/core, which the Vue and React packages re-export.
	*/
	var inertia = {
		router: _inertiajs_core.router,
		http: _inertiajs_core.http,
		progress: _inertiajs_core.progress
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
	* Prepare a request: merge GET data into the query string, the way the router does.
	*/
	function prepareRequest(url, method = "get", data = {}, queryStringArrayFormat = "brackets") {
		const [href, payload] = (0, _inertiajs_core.mergeDataIntoQueryString)(method, url, data, queryStringArrayFormat);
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
			return handleResponse(await inertia.http.getClient().request({
				url,
				method,
				data,
				headers: {
					...request.headers,
					...inertiaHeaders(request.page, request.partial)
				}
			}), void 0, request.silent);
		} catch (error) {
			const response = error.response;
			if (!response) throw error;
			return handleResponse(response, error, request.silent);
		} finally {
			finishProgress();
		}
	}
	function handleResponse(response, error, silent = false) {
		if (silent) {
			const data = tryParsePage(response.data);
			return response.status < 400 && getHeader(response.headers, "x-inertia") !== void 0 && isPageResponse(data) ? {
				type: "page",
				page: data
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
			page: data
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
			page: data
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
	function mergePage(current, response, { partial = false, only = [], except = [] } = {}) {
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
	//#region ../common/stack.ts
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
		/** The resolved component of a page modal, as the framework adapter renders it. */
		component;
		props;
		config;
		navigate;
		state = "open";
		/** Set by the adapter while a component renders the modal and plays its transitions. */
		mounted = false;
		/** Set by the adapter: an element inside the dialog that popovers can render into, so they show above it. */
		portalContainer = null;
		listeners = /* @__PURE__ */ new Map();
		beforeCloseCallbacks = /* @__PURE__ */ new Set();
		closeCallbacks = [];
		afterLeaveCallbacks = [];
		polls = /* @__PURE__ */ new Set();
		constructor(options) {
			this.id = options.id ?? generateId();
			this.name = options.name ?? null;
			this.page = options.page ?? null;
			this.component = options.component ?? null;
			this.props = options.page ? pageProps(options.page) : options.props ?? {};
			this.config = options.config ?? {};
			this.navigate = options.navigate ?? false;
			if (options.beforeClose) this.beforeCloseCallbacks.add(options.beforeClose);
			if (options.onClose) this.closeCallbacks.push(options.onClose);
			if (options.onAfterLeave) this.afterLeaveCallbacks.push(options.onAfterLeave);
			Object.assign(this, {
				close: this.close.bind(this),
				setOpen: this.setOpen.bind(this),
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
		* Close the modal and the modals stacked on it, top first. Resolves to
		* false when a beforeClose callback kept one of them open. Without async
		* callbacks, the state changes before this returns.
		*/
		close(reason = "programmatic", options = {}) {
			return Promise.resolve(this.closeNow(typeof reason === "string" ? reason : "programmatic", options));
		}
		closeNow(reason, options) {
			if (this.state !== "open") return true;
			const child = this.getChildModal();
			if (child) return then(child.closeNow(reason, options), (closed) => closed && this.closeNow(reason, options));
			return then(this.allowsClose(reason, !options.force), (allowed) => {
				if (!allowed || this.state !== "open") return allowed;
				this.state = "closing";
				this.stopPolls();
				this.closeCallbacks.splice(0).forEach((callback) => callback());
				stack.notify();
				stackHooks.closing(this, reason);
				if (options.immediate || !this.mounted) this.afterLeave();
				return true;
			});
		}
		setOpen(open) {
			if (!open) this.close();
		}
		/**
		* Called by the adapter once the leave transition finished. Removes the modal from the stack.
		*/
		afterLeave() {
			if (this.state !== "closing") return;
			this.state = "closed";
			this.listeners.clear();
			stack.remove(this);
			this.afterLeaveCallbacks.splice(0).forEach((callback) => callback());
		}
		on(event, callback) {
			const name = (0, _inertiaui_vanilla.kebabCase)(event);
			if (!this.listeners.has(name)) this.listeners.set(name, /* @__PURE__ */ new Set());
			this.listeners.get(name).add(callback);
			return () => this.off(event, callback);
		}
		off(event, callback) {
			const name = (0, _inertiaui_vanilla.kebabCase)(event);
			if (callback) this.listeners.get(name)?.delete(callback);
			else this.listeners.delete(name);
		}
		emit(event, ...args) {
			this.listeners.get((0, _inertiaui_vanilla.kebabCase)(event))?.forEach((callback) => callback(...args));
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
					progress: false
				});
				if (result.type === "handled") {
					options.onError?.(result.error);
					return;
				}
				if (!(partial ? result.page.component === page.component : isModalPage(result.page))) {
					stackHooks.handOff(result.page);
					return;
				}
				if (this.state !== "open" || !this.page || !partial && this.page !== page) return;
				const merged = mergePage(this.page, result.page, {
					partial,
					only: options.only,
					except: options.except
				});
				this.updatePage(options.preserveUrl ? {
					...merged,
					url: this.page.url
				} : merged);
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
					timer = setInterval(() => this.reload(options), interval);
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
			Object.values(this.page?.deferredProps ?? {}).forEach((group) => this.reload({ only: group }));
		}
		updatePage(page) {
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
		/** The URL of the page beneath the modals, without the modal URL that may show in the address bar. */
		baseUrl = null;
		version = 0;
		listeners = /* @__PURE__ */ new Set();
		localModals = /* @__PURE__ */ new Map();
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
		registerLocalModal(name) {
			this.localModals.set(name, (this.localModals.get(name) ?? 0) + 1);
			return () => {
				const count = (this.localModals.get(name) ?? 1) - 1;
				if (count > 0) this.localModals.set(name, count);
				else this.localModals.delete(name);
			};
		}
		hasLocalModal(name) {
			return this.localModals.has(name);
		}
		/**
		* Remove every modal at once, without transitions or callbacks. For tests and teardown.
		*/
		reset() {
			this.modals = [];
			this.baseUrl = null;
			this.notify();
		}
	};
	var stack = new ModalStack();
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
		expectingBack: false,
		/** Router visits made by the engine itself, such as loading the page beneath a direct visit. */
		ownVisits: /* @__PURE__ */ new Set(),
		pushedVisits: /* @__PURE__ */ new Set(),
		/** The main page when each visit started, to tell whether the visit rendered a page. */
		visitPages: /* @__PURE__ */ new Map()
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
		router.on("navigate", (event) => onNavigate(event.detail.page, event.detail.type));
		router.on("success", (event) => trackPage(event.detail.page));
		router.on("error", (event) => event.detail.page && trackPage(event.detail.page));
		router.on("clientVisit", (event) => trackPage(event.detail.page));
		router.on("finish", (event) => onFinishVisit(event.detail.visit));
		router.on("flash", (event) => handleCloseFlash(event.detail.flash));
	}
	/**
	* Open a modal from a URL, or a local modal from #name.
	*/
	async function visitModal(href, options = {}) {
		if (!isBrowser) throw new Error("Modals open in the browser only, so visitModal() can't run during server-side rendering.");
		if (!state.installed) throw new Error("Inertia Modal is not set up. Pass withModal to the withApp option of createInertiaApp(), or render ModalRoot in your setup.");
		if (href.startsWith("#")) return openLocalModal(href.substring(1), options);
		const method = options.method ?? "get";
		const [url, data] = prepareRequest(href, method, options.data ?? {}, options.queryStringArrayFormat);
		const id = generateId();
		options.onStart?.();
		const cached = prefetchCache.get(ResponseCache.key(method, url, data));
		let page = cached?.response;
		if (!page) {
			const result = await requestPage({
				url,
				method,
				data,
				headers: {
					...options.headers,
					[HEADER_MODAL]: id,
					...baseUrlHeader()
				},
				page: state.page,
				progress: options.progress ?? getConfig("progress")
			}).catch((error) => ({
				type: "handled",
				error
			}));
			if (result.type === "handled") {
				options.onError?.(result.error);
				throw result.error;
			}
			page = result.page;
		}
		handleCloseFlash(page.flash);
		if (!isModalPage(page)) {
			handOff(page);
			const error = /* @__PURE__ */ new Error(`The response of ${url} is not a modal, so it was rendered as a page.`);
			options.onError?.(error);
			throw error;
		}
		options.onSuccess?.();
		const modal = await openPage(page, {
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
				[HEADER_MODAL]: generateId(),
				...baseUrlHeader()
			},
			page: state.page,
			progress: false,
			silent: true
		}).then((result) => {
			if (result.type !== "page" || !isModalPage(result.page)) throw result.type === "handled" ? result.error : /* @__PURE__ */ new Error(`The response of ${url} is not a modal.`);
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
		const meta = page.props[MODAL_PROP];
		const navigate = options.navigate ?? getConfig("navigate");
		rememberBaseUrl(meta.baseUrl);
		const modal = new Modal({
			id: options.id,
			page,
			component,
			config: options.config,
			navigate,
			beforeClose: options.beforeClose,
			onClose: options.onClose,
			onAfterLeave: options.onAfterLeave
		});
		Object.entries(options.listeners ?? {}).forEach(([event, listener]) => modal.on(event, listener));
		const replaced = options.index === void 0 && (options.replace ?? meta.replace) ? stack.top() : null;
		if (replaced && navigate && replaced.navigate) {
			state.history = state.history.map((link) => link.id === replaced.id ? {
				...link,
				id: modal.id
			} : link);
			state.historyDirty = true;
		}
		replaced?.close("replace", { force: true });
		stack.add(modal, options.index);
		modal.loadDeferredProps();
		if (navigate && options.pushHistory !== false) scheduleHistorySync();
		return modal;
	}
	function openLocalModal(name, options) {
		if (!stack.hasLocalModal(name)) return Promise.reject(/* @__PURE__ */ new Error(`The local modal "${name}" has not been registered.`));
		rememberBaseUrl(null);
		const modal = new Modal({
			name,
			props: options.props ?? {},
			config: options.config,
			beforeClose: options.beforeClose,
			onClose: options.onClose,
			onAfterLeave: options.onAfterLeave
		});
		Object.entries(options.listeners ?? {}).forEach(([event, listener]) => modal.on(event, listener));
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
		if (!isModalPage(page)) {
			const baseUrl = stack.hasOpenModals() ? currentBaseUrl() : null;
			state.previousPage = baseUrl ? {
				...page,
				url: baseUrl
			} : page;
		}
	}
	/**
	* Close modals as the server asked with closeModal().
	*/
	function handleCloseFlash(flash) {
		const close = flash?.[CLOSE_FLASH];
		if (close === "all") stack.closeAll("server", { force: true });
		else if (close === "top") stack.top()?.close("server", { force: true });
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
		state.visitPages.set(visit.id, state.page);
		if (visit.async) {
			const baseUrl = currentBaseUrl();
			if (baseUrl && state.page && !sameUrl(state.page.url, baseUrl) && sameUrl(visit.url, state.page.url)) {
				visit.url = toUrl(baseUrl);
				visit.preserveUrl = true;
			}
			return;
		}
		if (stack.modals.some((modal) => modal.isOpen && modal.navigate)) visit.replace = true;
		if (!visit.replace && !sameUrl(visit.url, window.location.href)) state.pushedVisits.add(visit.id);
	}
	/**
	* After a visit by the router: open the modal it landed on, keep the modals
	* when it landed back on the page beneath them, or close them when it left.
	*/
	function onFinishVisit(visit) {
		const own = state.ownVisits.delete(visit.id);
		const pushed = state.pushedVisits.delete(visit.id);
		const pageAtStart = state.visitPages.get(visit.id);
		state.visitPages.delete(visit.id);
		if (visit.completed && visit.invalidateCacheTags?.length) prefetchCache.flush(visit.invalidateCacheTags);
		if (own || visit.async || !visit.completed || !state.page || state.page === pageAtStart) return;
		const page = state.page;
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
	* The router rendered a modal page as the main page, on a direct visit or a
	* visit by the router. The adapter renders the skeleton for it, while the
	* modal opens on top and the page beneath it loads.
	*/
	function landOnModalPage(page, { pushed }) {
		const meta = page.props[MODAL_PROP];
		if (!(stack.hasOpenModals() && meta.baseUrl !== null && samePath(meta.baseUrl, currentBaseUrl()))) {
			stack.closeAll("navigation", {
				force: true,
				immediate: true
			});
			stack.baseUrl = state.baseUrl = meta.baseUrl;
			state.history = [];
		}
		const id = generateId();
		const previous = state.previousPage;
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
			if (previous && samePath(previous.url, meta.baseUrl)) restoreBasePage(previous, page.url);
			else loadBasePage(meta.baseUrl, page.url, [toPath(page.url, { hash: false })]);
		});
	}
	/**
	* Render the page that was beneath the modals again, without a request, with the modal URL in the address bar.
	*/
	function restoreBasePage(base, url) {
		const { flash: _flash, ...page } = base;
		state.historyDirty = false;
		inertia.router.replace({
			...page,
			url,
			deferredProps: void 0,
			preserveScroll: true,
			preserveState: false,
			rememberedState: rememberedStateWith(state.history)
		});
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
				const id = generateId();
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
		state.expectingBack = false;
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
		const target = event.state?.page;
		const current = state.page;
		const expectingBack = state.expectingBack;
		if (!target || target instanceof ArrayBuffer || typeof target.component !== "string" || !current || isModalPage(current)) return;
		const snapshot = snapshotOf(target);
		const baseUrl = snapshot?.baseUrl ?? target.url;
		if (!(target.component === current.component && sameUrl(baseUrl, currentBaseUrl() ?? current.url)) || !expectingBack && !stack.hasOpenModals() && !snapshot) return;
		event.stopImmediatePropagation();
		state.expectingBack = false;
		inertia.router.replace({
			url: target.url,
			preserveScroll: true,
			preserveState: true,
			rememberedState: target.rememberedState ?? {}
		});
		if (snapshot) reconcile(snapshot);
		else {
			stack.closeAll("back", { force: true });
			state.history = [];
		}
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
			state.expectingBack = true;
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
			config: modal.config
		}));
		return modals.length ? {
			...remembered,
			[HISTORY_KEY]: {
				baseUrl: currentBaseUrl(),
				modals
			}
		} : remembered;
	}
	function snapshotOf(page) {
		const snapshot = page.rememberedState?.[HISTORY_KEY];
		return snapshot?.modals?.length ? snapshot : null;
	}
	//#endregion
	//#region ../common/setup.ts
	/**
	* Wrap the app's page resolver so a modal page rendered as the main page,
	* on a direct visit to a modal URL, renders the skeleton while the modal
	* opens on top and the page beneath it loads. Resolving a modal component
	* without a page, as the modal stack does, still returns the component.
	*/
	function resolveWithSkeleton(resolve, skeleton) {
		return (name, page) => page && isModalPage(page) ? skeleton() : resolve(name, page);
	}
	/**
	* The component to render first: the skeleton when the initial page is a modal page.
	*/
	function initialComponentFor(page, initialComponent, skeleton) {
		return isModalPage(page) ? skeleton() : initialComponent;
	}
	//#endregion
	//#region src/context.ts
	var modalKey = Symbol("inertiaui-modal");
	var version = (0, vue.shallowRef)(0);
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
		const classes = (key) => {
			const value = pick(key);
			return value === false ? "" : value;
		};
		return {
			slideover,
			closeButton: pick("closeButton"),
			closeExplicitly: pick("closeExplicitly"),
			closeOnClickOutside: pick("closeOnClickOutside"),
			blocking: options.blocking ?? component.blocking ?? true,
			maxWidth: pick("maxWidth"),
			position: pick("position"),
			paddingClasses: classes("paddingClasses"),
			panelClasses: classes("panelClasses"),
			portal: options.portal ?? component.portal ?? getConfig("portal")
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
		const live = (read) => (0, vue.computed)(() => (version.value, read()));
		const declared = (0, vue.shallowRef)(() => ({}));
		const context = {
			id: modal.id,
			name: modal.name,
			instance: (0, vue.markRaw)(modal),
			props: live(() => modal.props),
			config: (0, vue.computed)(() => resolveConfig(declared.value(), modal.config)),
			index: live(() => modal.index),
			isOpen: live(() => modal.isOpen),
			onTopOfStack: live(() => modal.onTopOfStack),
			shouldRender: live(() => modal.shouldRender),
			portalContainer: live(() => modal.portalContainer),
			declared,
			close: (reason, options) => modal.close(reason, isOptions(options) ? options : {}),
			setOpen: (open) => modal.setOpen(open),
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
		return (0, vue.inject)(modalKey, null);
	}
	/**
	* The modal stack, from any component.
	*/
	function useModalStack() {
		const version = useStackVersion();
		return {
			stack: (0, vue.computed)(() => (version.value, [...stack.modals])),
			visitModal,
			prefetch,
			flushPrefetchedModals,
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
		return Object.fromEntries(Object.keys(attrs).filter((key) => /^on[A-Z]/.test(key) && !(0, _inertiaui_vanilla.isStandardDomEvent)(key)).map((key) => [key.slice(2), (...args) => {
			const handler = attrs[key];
			(Array.isArray(handler) ? handler : [handler]).forEach((callback) => typeof callback === "function" && callback(...args));
		}]));
	}
	/**
	* The attributes that stay on the element: everything except the modal event listeners.
	*/
	function elementAttrs(attrs) {
		return Object.fromEntries(Object.entries(attrs).filter(([key]) => !/^on[A-Z]/.test(key) || (0, _inertiaui_vanilla.isStandardDomEvent)(key)));
	}
	/**
	* What the ref of a Modal or HeadlessModal exposes: the methods and current
	* state of the modal it renders, or of the last one opened for a local modal.
	*/
	function exposeFor(current) {
		return {
			afterLeave: () => current()?.afterLeave(),
			close: (reason, options) => current()?.close(reason, options) ?? Promise.resolve(true),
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
	* Call the callbacks as a modal moves through its states: blur when another
	* modal opens on top of it, focus when it is on top again, close when it
	* starts closing, and afterLeave once it has left the stack.
	*/
	function watchModal(modal, callbacks) {
		let open = modal.isOpen;
		let top = modal.onTopOfStack;
		const unsubscribe = stack.subscribe(() => {
			if (modal.isOpen && top !== modal.onTopOfStack) (modal.onTopOfStack ? callbacks.focus : callbacks.blur)?.();
			top = modal.onTopOfStack;
			if (open && !modal.isOpen) {
				open = false;
				callbacks.close?.();
			}
			if (modal.state === "closed") {
				unsubscribe();
				callbacks.afterLeave?.();
			}
		});
		return unsubscribe;
	}
	//#endregion
	//#region src/Deferred.ts
	/**
	* Renders the fallback slot until the given props have loaded. Inside a modal
	* it waits for the modal's deferred props, and outside one it renders
	* Inertia's Deferred component.
	*/
	var Deferred_default = (0, vue.defineComponent)({
		name: "Deferred",
		props: { data: {
			type: [String, Array],
			required: true
		} },
		setup(props, { slots, attrs }) {
			const modal = useModal();
			if (!modal) return () => (0, vue.h)(_inertiajs_vue3.Deferred, {
				...attrs,
				data: props.data
			}, slots);
			const loaded = (0, vue.computed)(() => (Array.isArray(props.data) ? props.data : [props.data]).every((key) => getPath(modal.props.value, key) !== void 0));
			return () => loaded.value ? (0, vue.h)(vue.Fragment, { key: "default" }, slots.default?.({ reloading: false }) ?? []) : (0, vue.h)(vue.Fragment, { key: "fallback" }, slots.fallback?.({}) ?? []);
		}
	});
	//#endregion
	//#region src/ModalScope.ts
	/**
	* Provides a modal to the components it renders, so useModal(), Modal, and
	* HeadlessModal find it.
	*/
	var ModalScope_default = (0, vue.defineComponent)({
		name: "ModalScope",
		props: { modal: {
			type: Object,
			required: true
		} },
		setup(props, { slots }) {
			(0, vue.provide)(modalKey, contextFor(props.modal));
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
		paddingClasses: {
			type: [String, Boolean],
			default: void 0
		},
		panelClasses: {
			type: [String, Boolean],
			default: void 0
		},
		portal: {
			type: [String, Object],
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
	var declarations = (0, vue.reactive)(/* @__PURE__ */ new Map());
	var HeadlessModal_default = (0, vue.defineComponent)({
		name: "HeadlessModal",
		inheritAttrs: false,
		props: {
			/** Declares a local modal, opened with visitModal('#name') or a ModalLink to #name. */
			name: String,
			...modalOptionProps
		},
		emits: [
			"focus",
			"blur",
			"close",
			"success",
			"after-leave"
		],
		slots: Object,
		setup(props, { slots, attrs, emit, expose }) {
			const events = {
				onFocus: () => emit("focus"),
				onBlur: () => emit("blur"),
				onClose: () => emit("close"),
				onSuccess: () => emit("success"),
				onAfterLeave: () => emit("after-leave")
			};
			if (props.name) {
				const name = props.name;
				const self = (0, vue.getCurrentInstance)().type;
				const declaration = (0, vue.markRaw)({});
				const version = useStackVersion();
				let unregister = null;
				(0, vue.onMounted)(() => {
					unregister = stack.registerLocalModal(name);
					declarations.set(name, [...declarations.get(name) ?? [], declaration]);
				});
				(0, vue.onBeforeUnmount)(() => {
					declarations.set(name, (declarations.get(name) ?? []).filter((other) => other !== declaration));
					unregister?.();
					if (!stack.hasLocalModal(name)) stack.modals.filter((modal) => modal.name === name && modal.isOpen).forEach((modal) => modal.close("navigation", {
						force: true,
						immediate: true
					}));
				});
				const modals = (0, vue.computed)(() => {
					version.value;
					const declared = declarations.get(name) ?? [];
					return declared[declared.length - 1] === declaration ? stack.modals.filter((modal) => modal.name === name && modal.shouldRender) : [];
				});
				expose(exposeFor(() => modals.value.length ? contextFor(modals.value[modals.value.length - 1]) : null));
				return () => modals.value.map((modal) => (0, vue.h)(ModalScope_default, {
					key: modal.id,
					modal
				}, () => (0, vue.h)(self, {
					...modalOptions(props),
					...attrs,
					...events
				}, slots)));
			}
			const context = (0, vue.inject)(modalKey, null);
			expose(exposeFor(() => context));
			if (!context) return () => null;
			const modal = context.instance;
			let cleanups = [];
			context.declared.value = () => modalOptions(props);
			(0, vue.onMounted)(() => {
				modal.mounted = true;
				cleanups = [...Object.entries(modalListeners(attrs)).map(([event, listener]) => modal.on(event, listener)), watchModal(modal, {
					focus: events.onFocus,
					blur: events.onBlur,
					close: events.onClose,
					afterLeave: events.onAfterLeave
				})];
				if (modal.isOpen) emit("success");
			});
			(0, vue.onBeforeUnmount)(() => {
				cleanups.forEach((cleanup) => cleanup());
				modal.mounted = false;
				if (modal.state === "closing") modal.afterLeave();
			});
			return () => context.shouldRender.value ? slots.default?.({
				...context.props.value,
				id: context.id,
				index: context.index.value,
				isOpen: context.isOpen.value,
				onTopOfStack: context.onTopOfStack.value,
				shouldRender: context.shouldRender.value,
				config: context.config.value,
				modalContext: context,
				afterLeave: context.afterLeave,
				close: context.close,
				emit: context.emit,
				getChildModal: context.getChildModal,
				getParentModal: context.getParentModal,
				reload: context.reload,
				setOpen: context.setOpen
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
	var props = {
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
	};
	/**
	* Inertia's InfiniteScroll, loading the pages of a scroll prop of the modal it
	* renders in. Outside a modal, it is Inertia's own.
	*/
	var InfiniteScroll_default = (0, vue.defineComponent)({
		name: "InfiniteScroll",
		inheritAttrs: false,
		props,
		setup(componentProps, { slots, attrs, expose }) {
			const modal = useModal();
			if (!modal) {
				const inertia = (0, vue.ref)(null);
				expose({
					fetchNext: (options) => (inertia.value?.fetchNext)?.(options),
					fetchPrevious: (options) => (inertia.value?.fetchPrevious)?.(options),
					hasPrevious: () => (inertia.value?.hasPrevious)?.() ?? false,
					hasNext: () => (inertia.value?.hasNext)?.() ?? false
				});
				return () => (0, vue.h)(_inertiajs_vue3.InfiniteScroll, {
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
		const scrollProp = (0, vue.computed)(() => (modal.props.value, modal.instance.page?.scrollProps?.[props.data]));
		if (!scrollProp.value) throw new Error(`The modal's page does not contain a scroll prop named "${props.data}".`);
		const pages = (0, vue.ref)({
			previous: scrollProp.value.previousPage,
			next: scrollProp.value.nextPage
		});
		const loadingSide = (0, vue.ref)(null);
		const requestCount = (0, vue.ref)(0);
		const startRef = (0, vue.ref)(null);
		const endRef = (0, vue.ref)(null);
		const itemsRef = (0, vue.ref)(null);
		const startElement = (0, vue.computed)(() => resolveElement(props.startElement, startRef.value));
		const endElement = (0, vue.computed)(() => resolveElement(props.endElement, endRef.value));
		const itemsElement = (0, vue.computed)(() => resolveElement(props.itemsElement, itemsRef.value));
		const scrollableParent = () => (0, _inertiajs_core.getScrollableParent)(itemsElement.value) ?? document.scrollingElement;
		const hasPrevious = (0, vue.computed)(() => Boolean(pages.value.previous));
		const hasNext = (0, vue.computed)(() => Boolean(pages.value.next));
		const autoLoad = (0, vue.computed)(() => !props.manual && !(props.manualAfter > 0 && requestCount.value >= props.manualAfter));
		(0, vue.watch)(scrollProp, (loaded) => {
			if (loaded?.reset) {
				pages.value = {
					previous: loaded.previousPage,
					next: loaded.nextPage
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
			modal.reload({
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
				onFinish: () => {
					loadingSide.value = null;
					options.onFinish?.();
					if (preserved) (0, vue.nextTick)(() => preserved.parent.scrollTop += preserved.parent.scrollHeight - preserved.height);
				}
			});
		}
		(0, vue.onMounted)(() => {
			if (props.autoScroll ?? props.reverse) {
				const parent = scrollableParent();
				parent?.scrollTo({
					top: parent.scrollHeight,
					behavior: "instant"
				});
			}
		});
		let observer = null;
		(0, vue.watchEffect)((onCleanup) => {
			if (!autoLoad.value || loadingSide.value || typeof IntersectionObserver === "undefined") return;
			const triggers = /* @__PURE__ */ new Map();
			if (hasPrevious.value && !props.onlyNext && startElement.value) triggers.set(startElement.value, "previous");
			if (hasNext.value && !props.onlyPrevious && endElement.value) triggers.set(endElement.value, "next");
			if (triggers.size === 0) return;
			observer = new IntersectionObserver((entries) => {
				const entry = entries.find((entry) => entry.isIntersecting);
				if (entry) fetchPage(triggers.get(entry.target));
			}, {
				root: (0, _inertiajs_core.getScrollableParent)(itemsElement.value),
				rootMargin: `${props.buffer}px`
			});
			triggers.forEach((_, element) => observer.observe(element));
			onCleanup(() => observer?.disconnect());
		});
		(0, vue.onUnmounted)(() => observer?.disconnect());
		expose({
			fetchNext: (options) => fetchPage("next", options),
			fetchPrevious: (options) => fetchPage("previous", options),
			hasPrevious: () => hasPrevious.value,
			hasNext: () => hasNext.value
		});
		return () => {
			const loadingPrevious = loadingSide.value === "previous";
			const loadingNext = loadingSide.value === "next";
			const shared = {
				loadingPrevious,
				loadingNext,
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
					fetch: () => fetchPage("previous"),
					autoMode: headerAutoMode,
					manualMode: !headerAutoMode,
					hasMore: hasPrevious.value
				};
				rendered.push((0, vue.h)("div", { ref: startRef }, slots.previous ? slots.previous(previous) : loadingPrevious ? slots.loading?.(previous) : void 0));
			}
			rendered.push((0, vue.h)(props.as, {
				...attrs,
				ref: itemsRef
			}, slots.default?.({
				loading: loadingPrevious || loadingNext,
				loadingPrevious,
				loadingNext
			})));
			if (!props.endElement) {
				const next = {
					...shared,
					loading: loadingNext,
					fetch: () => fetchPage("next"),
					autoMode: footerAutoMode,
					manualMode: !footerAutoMode,
					hasMore: hasNext.value
				};
				rendered.push((0, vue.h)("div", { ref: endRef }, slots.next ? slots.next(next) : loadingNext ? slots.loading?.(next) : void 0));
			}
			return (0, vue.h)(vue.Fragment, props.reverse ? rendered.reverse() : rendered);
		};
	}
	//#endregion
	//#region src/backdrop.ts
	/**
	* The open blocking modals that show the backdrop. The whole stack shares
	* one backdrop, beneath the modals.
	*/
	var owners = (0, vue.reactive)(/* @__PURE__ */ new Set());
	var removals = /* @__PURE__ */ new Map();
	var visible = (0, vue.computed)(() => owners.size > 0);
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
	function renderBackdrop() {
		return (0, vue.h)(vue.Teleport, { to: getConfig("portal") ?? "body" }, [(0, vue.h)(vue.Transition, {
			enterActiveClass: "transition-opacity duration-150 ease-out",
			enterFromClass: "opacity-0",
			leaveActiveClass: "transition-opacity duration-150 ease-in",
			leaveToClass: "opacity-0"
		}, () => visible.value ? (0, vue.h)("div", {
			class: "im-backdrop bg-iui-modal-backdrop fixed inset-0 z-50",
			"aria-hidden": "true"
		}) : null)]);
	}
	//#endregion
	//#region \0plugin-vue:export-helper
	var _plugin_vue_export_helper_default = (sfc, props) => {
		const target = sfc.__vccOpts || sfc;
		for (const [key, val] of props) target[key] = val;
		return target;
	};
	//#endregion
	//#region src/CloseButton.vue
	var _sfc_main = {};
	var _hoisted_1$1 = {
		type: "button",
		class: "im-close-button text-iui-modal-close hover:text-iui-modal-close-hover focus-visible:ring-iui-modal-ring focus-visible:ring-offset-iui-modal-ring-offset absolute top-4 right-4 rounded-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden"
	};
	function _sfc_render(_ctx, _cache) {
		return (0, vue.openBlock)(), (0, vue.createElementBlock)("button", _hoisted_1$1, [..._cache[0] || (_cache[0] = [(0, vue.createElementVNode)("svg", {
			class: "size-4",
			xmlns: "http://www.w3.org/2000/svg",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			"stroke-width": "2",
			"stroke-linecap": "round",
			"stroke-linejoin": "round",
			"aria-hidden": "true"
		}, [(0, vue.createElementVNode)("path", { d: "M18 6 6 18" }), (0, vue.createElementVNode)("path", { d: "m6 6 12 12" })], -1), (0, vue.createElementVNode)("span", { class: "sr-only" }, "Close", -1)])]);
	}
	var CloseButton_default = /* @__PURE__ */ _plugin_vue_export_helper_default(_sfc_main, [["render", _sfc_render]]);
	//#endregion
	//#region src/dialogController.ts
	var supportsDialog = typeof HTMLDialogElement !== "undefined" && typeof HTMLDialogElement.prototype.showModal === "function";
	/**
	* createDialogController() of @inertiaui/vanilla, with the native and modal
	* options of its next release. The default, a native modal dialog, already
	* uses vanilla's controller. Until the release, the div fallback and
	* non-modal dialogs use the copy below, which leaves initial focus to the
	* component. Delete this file and import vanilla's controller once it ships.
	*/
	function createDialogController(options) {
		if (options.native !== false && options.modal !== false && supportsDialog) return (0, _inertiaui_vanilla.createDialogController)(options);
		return createFallbackDialogController(options);
	}
	var dialogs = [];
	function createFallbackDialogController(options) {
		const native = options.native !== false && supportsDialog;
		const modal = options.modal !== false;
		const entry = {};
		let open = false;
		let closing = false;
		let revision = 0;
		let mounted = null;
		let previousFocus = null;
		let cleanups = [];
		function cleanup() {
			revision++;
			closing = false;
			const top = dialogs[dialogs.length - 1] === entry;
			const index = dialogs.indexOf(entry);
			if (index !== -1) dialogs.splice(index, 1);
			cleanups.forEach((callback) => callback());
			cleanups = [];
			if (native && mounted?.open) mounted.close();
			if (!native && modal && top && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
			previousFocus = null;
			mounted = null;
		}
		function show() {
			revision++;
			if (closing) {
				closing = false;
				options.transition?.(true);
			}
			if (open) return;
			open = true;
			options.onOpenChange?.(true);
		}
		async function close() {
			if (!open || closing) return;
			closing = true;
			const current = ++revision;
			await options.transition?.(false);
			if (current !== revision) return;
			open = false;
			cleanup();
			options.onOpenChange?.(false);
		}
		function mount() {
			const dialog = options.dialog();
			const panel = options.panel();
			if (!open || !dialog || !panel) return;
			cleanup();
			mounted = dialog;
			previousFocus = dialog.ownerDocument.activeElement;
			if (modal) {
				dialogs.push(entry);
				cleanups.push((0, _inertiaui_vanilla.lockScroll)());
			}
			if (native) if (modal) {
				const cancel = (event) => {
					event.preventDefault();
					options.onCancel?.();
				};
				dialog.addEventListener("cancel", cancel);
				cleanups.push(() => dialog.removeEventListener("cancel", cancel));
				dialog.showModal();
			} else dialog.show();
			else if (modal) {
				for (let current = dialog; current?.parentElement; current = current.parentElement) {
					for (const sibling of Array.from(current.parentElement.children)) if (sibling !== current && sibling instanceof HTMLElement) cleanups.push((0, _inertiaui_vanilla.markInert)(sibling));
					if (current.parentElement === dialog.ownerDocument.body) break;
				}
				cleanups.push((0, _inertiaui_vanilla.createFocusTrap)(panel, {
					initialFocus: false,
					returnFocus: false
				}));
			}
			if (!native || !modal) cleanups.push((0, _inertiaui_vanilla.onEscapeKey)((event) => {
				if (event.defaultPrevented) return;
				if (modal ? dialogs[dialogs.length - 1] !== entry : !dialog.contains(dialog.ownerDocument.activeElement)) return;
				event.preventDefault();
				event.stopPropagation();
				options.onCancel?.();
			}));
			options.transition?.(true);
		}
		return {
			native,
			get isOpen() {
				return open;
			},
			open: show,
			close,
			mount,
			cleanup
		};
	}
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
		"7xl": "sm:max-w-iui-modal-7xl"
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
		left: "justify-start",
		right: "justify-end"
	};
	function positionClass(slideover, position) {
		return slideover ? slideoverPositions[position] ?? slideoverPositions.right : modalPositions[position] ?? modalPositions.center;
	}
	/**
	* The keyframes, duration, and easing of a modal or slideover moving in or out:
	* the modal fades and zooms from 0.95, and the slideover slides in from its side.
	*/
	function motion(slideover, fromStart, show) {
		const hidden = slideover ? { transform: `translateX(${fromStart ? "-100%" : "100%"})` } : {
			opacity: 0,
			transform: "scale(0.95)"
		};
		const shown = slideover ? { transform: "translateX(0)" } : {
			opacity: 1,
			transform: "scale(1)"
		};
		return {
			keyframes: show ? [hidden, shown] : [shown, hidden],
			duration: slideover ? show ? 500 : 300 : 200,
			easing: slideover ? "ease-in-out" : "ease"
		};
	}
	//#endregion
	//#region src/ModalDialog.vue?vue&type=script&setup=true&lang.ts
	var _hoisted_1 = ["data-position", "data-inertiaui-modal-entered"];
	/**
	* The mounted dialogs, so a modal that opens beneath others, such as the page
	* beneath a direct visit, can move them back above it.
	*/
	var mountedDialogs = /* @__PURE__ */ new Map();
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
	var ModalDialog_default = /* @__PURE__ */ (0, vue.defineComponent)({
		__name: "ModalDialog",
		props: { context: {} },
		setup(__props) {
			const context = __props.context;
			const modal = context.instance;
			const config = context.config;
			const slideover = (0, vue.computed)(() => config.value.slideover);
			const type = (0, vue.computed)(() => slideover.value ? "slideover" : "modal");
			const blocking = config.value.blocking;
			const portalTarget = (0, vue.computed)(() => {
				const portal = config.value.portal;
				return typeof portal === "string" ? document.querySelector(portal) ?? document.body : portal;
			});
			const dialogEl = (0, vue.shallowRef)(null);
			const wrapperEl = (0, vue.shallowRef)(null);
			const panelEl = (0, vue.shallowRef)(null);
			const ready = (0, vue.ref)(false);
			const entered = (0, vue.ref)(false);
			const controller = createDialogController({
				dialog: () => dialogEl.value,
				panel: () => panelEl.value,
				native: getConfig("useNativeDialog") === false ? false : void 0,
				modal: blocking,
				onCancel,
				onOpenChange: (open) => !open && context.afterLeave(),
				transition
			});
			const native = controller.native;
			let transitions = 0;
			let deferred = false;
			let quiet = false;
			async function transition(visible) {
				const wrapper = wrapperEl.value;
				const run = ++transitions;
				entered.value = false;
				if (wrapper && (0, _inertiaui_vanilla.supportsWebAnimations)()) {
					(0, _inertiaui_vanilla.cancelAnimations)(wrapper);
					if (!(0, _inertiaui_vanilla.prefersReducedMotion)() && !quiet) {
						const { keyframes, duration, easing } = motion(slideover.value, config.value.position === "left", visible);
						await (0, _inertiaui_vanilla.animate)(wrapper, keyframes, {
							duration,
							easing,
							fill: visible ? "none" : "forwards"
						});
					}
				}
				quiet = false;
				if (!visible) await afterModalsAbove();
				else if (run === transitions && modal.isOpen) entered.value = true;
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
			* Focus the panel's first control, unless focus is already inside, such as
			* on a field a component focused. An element with autofocus wins (#293).
			*/
			function focusInitialElement() {
				const panel = panelEl.value;
				const active = panel?.ownerDocument.activeElement;
				if (!panel || active !== panel && panel.contains(active ?? null)) return;
				(panel.querySelector("[autofocus]") ?? panel.querySelector(focusableSelector) ?? panel).focus({ preventScroll: true });
			}
			function onCancel() {
				if ((modal.onTopOfStack || !blocking) && !config.value.closeExplicitly) modal.close("escape");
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
				if (outside && blocking && modal.isOpen && modal.onTopOfStack && config.value.closeOnClickOutside && !config.value.closeExplicitly) modal.close("outside");
			}
			function onNativeClose() {
				const dialog = dialogEl.value;
				if (!dialog?.isConnected || dialog.open || !blocking || !modal.isOpen || !controller.isOpen) return;
				dialog.showModal();
				onCancel();
			}
			/**
			* Move a native dialog back to the top of the top layer.
			*/
			function raise() {
				const dialog = dialogEl.value;
				if (native && blocking && dialog?.open) {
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
			(0, vue.onMounted)(() => {
				if (!modal.isOpen) {
					context.afterLeave();
					return;
				}
				if (blocking) toggleBackdrop(modal.id, true);
				controller.open();
				const opensBeneath = blocking && !modal.onTopOfStack;
				if (opensBeneath && !native) {
					deferred = true;
					transition(true);
				} else controller.mount();
				mountedDialogs.set(modal, raise);
				if (opensBeneath) stack.modals.slice(stack.modals.indexOf(modal) + 1).forEach((above) => mountedDialogs.get(above)?.());
				ready.value = true;
				(0, vue.nextTick)(() => modal.isOpen && (modal.onTopOfStack || !blocking) && focusInitialElement());
			});
			(0, vue.watch)(context.onTopOfStack, (onTop) => {
				if (onTop && deferred && controller.isOpen) {
					deferred = false;
					quiet = true;
					controller.mount();
					(0, vue.nextTick)(focusInitialElement);
				}
			});
			(0, vue.watch)(context.isOpen, (open) => {
				if (!open) {
					toggleBackdrop(modal.id, false);
					controller.close();
				}
			});
			(0, vue.onBeforeUnmount)(() => {
				controller.cleanup();
				toggleBackdrop(modal.id, false);
				mountedDialogs.delete(modal);
			});
			return (_ctx, _cache) => {
				return (0, vue.openBlock)(), (0, vue.createBlock)(vue.Teleport, { to: portalTarget.value }, [((0, vue.openBlock)(), (0, vue.createBlock)((0, vue.resolveDynamicComponent)((0, vue.unref)(native) ? "dialog" : "div"), {
					ref_key: "dialogEl",
					ref: dialogEl,
					role: (0, vue.unref)(native) ? void 0 : "dialog",
					"aria-modal": !(0, vue.unref)(native) && (0, vue.unref)(blocking) ? "true" : void 0,
					class: (0, vue.normalizeClass)([`im-dialog im-${type.value}-dialog fixed inset-0 z-50 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-inherit outline-none backdrop:bg-transparent`, !(0, vue.unref)(blocking) && "pointer-events-none"]),
					style: (0, vue.normalizeStyle)({ zIndex: 50 + Math.max((0, vue.unref)(context).index.value, 0) }),
					"data-inertiaui-modal-id": (0, vue.unref)(modal).id,
					"data-inertiaui-modal-index": (0, vue.unref)(context).index.value,
					onPointerdown,
					onPointerup,
					onClick,
					onClose: onNativeClose
				}, {
					default: (0, vue.withCtx)(() => [(0, vue.createElementVNode)("div", { class: (0, vue.normalizeClass)(slideover.value ? "im-slideover-container fixed inset-0 overflow-x-hidden overflow-y-auto" : "im-modal-container fixed inset-0 overflow-y-auto p-4") }, [(0, vue.createElementVNode)("div", { class: (0, vue.normalizeClass)([`im-${type.value}-positioner flex min-h-full`, (0, vue.unref)(positionClass)(slideover.value, (0, vue.unref)(config).position)]) }, [(0, vue.createElementVNode)("div", {
						ref_key: "wrapperEl",
						ref: wrapperEl,
						class: (0, vue.normalizeClass)([
							`im-${type.value}-wrapper transition-[filter] duration-300`,
							slideover.value ? "flex w-3/4" : "w-full",
							(0, vue.unref)(maxWidthClass)((0, vue.unref)(config).maxWidth, slideover.value ? "sm" : "lg"),
							!(0, vue.unref)(blocking) && "pointer-events-auto",
							!(0, vue.unref)(context).onTopOfStack.value && "blur-xs"
						])
					}, [(0, vue.createElementVNode)("div", {
						ref_key: "panelEl",
						ref: panelEl,
						tabindex: "-1",
						class: (0, vue.normalizeClass)([
							`im-${type.value}-content relative outline-none`,
							slideover.value && "w-full",
							(0, vue.unref)(config).paddingClasses,
							(0, vue.unref)(config).panelClasses
						]),
						"data-position": (0, vue.unref)(config).position,
						"data-inertiaui-modal-entered": entered.value
					}, [ready.value ? ((0, vue.openBlock)(), (0, vue.createElementBlock)(vue.Fragment, { key: 0 }, [(0, vue.renderSlot)(_ctx.$slots, "default"), (0, vue.unref)(config).closeButton ? ((0, vue.openBlock)(), (0, vue.createBlock)(CloseButton_default, {
						key: 0,
						onClick: _cache[0] || (_cache[0] = ($event) => (0, vue.unref)(modal).close("close-button"))
					})) : (0, vue.createCommentVNode)("", true)], 64)) : (0, vue.createCommentVNode)("", true)], 10, _hoisted_1)], 2)], 2)], 2), (0, vue.createElementVNode)("div", {
						ref: setPortalContainer,
						class: (0, vue.normalizeClass)(["im-modal-portal", !(0, vue.unref)(blocking) && "pointer-events-auto"])
					}, null, 2)]),
					_: 3
				}, 40, [
					"role",
					"aria-modal",
					"class",
					"style",
					"data-inertiaui-modal-id",
					"data-inertiaui-modal-index"
				]))], 8, ["to"]);
			};
		}
	});
	//#endregion
	//#region src/Modal.ts
	/**
	* The styled modal: a dialog in the look of the shadcn/ui Dialog, or of the
	* Sheet when it's a slideover. Its slot receives the props of HeadlessModal.
	*/
	var Modal_default = (0, vue.defineComponent)({
		name: "Modal",
		inheritAttrs: false,
		props: {
			/** Declares a local modal, opened with visitModal('#name') or a ModalLink to #name. */
			name: String,
			...modalOptionProps
		},
		slots: Object,
		setup(props, { slots, attrs, expose }) {
			const headless = (0, vue.shallowRef)(null);
			expose(exposeFor(() => headless.value?.modalContext ?? null));
			return () => (0, vue.h)(HeadlessModal_default, {
				...attrs,
				...modalOptions(props),
				name: props.name,
				ref: headless
			}, { default: (slotProps) => (0, vue.h)(ModalDialog_default, {
				key: slotProps.id,
				context: slotProps.modalContext
			}, () => slots.default?.(slotProps)) });
		}
	});
	//#endregion
	//#region src/ModalLink.ts
	/**
	* A link that opens its URL in a modal, or a local modal when it starts with #.
	*/
	var ModalLink_default = (0, vue.defineComponent)({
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
			progress: {
				type: [Boolean, Object],
				default: void 0
			},
			beforeClose: {
				type: Function,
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
			...modalOptionProps
		},
		emits: [
			"after-leave",
			"blur",
			"close",
			"error",
			"focus",
			"start",
			"success",
			"prefetching",
			"prefetched"
		],
		setup(props, { slots, attrs, emit }) {
			const loading = (0, vue.ref)(false);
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
			function open() {
				if (loading.value) return;
				if (!props.href.startsWith("#")) {
					loading.value = true;
					emit("start");
				}
				visitModal(props.href, {
					method: props.method,
					data: props.data,
					headers: props.headers,
					queryStringArrayFormat: props.queryStringArrayFormat,
					config: modalOptions(props),
					navigate: props.navigate,
					replace: props.replace,
					progress: props.progress,
					beforeClose: props.beforeClose,
					listeners: modalListeners(attrs)
				}).then((modal) => {
					unwatch?.();
					unwatch = watchModal(modal, {
						focus: () => emit("focus"),
						blur: () => emit("blur"),
						close: () => emit("close"),
						afterLeave: () => {
							unwatch = null;
							emit("after-leave");
						}
					});
					emit("success");
				}).catch((error) => {
					console.error(error);
					emit("error", error);
				}).finally(() => loading.value = false);
			}
			function onClick(event) {
				const href = props.href;
				if (event?.currentTarget instanceof Element && !href.startsWith("#") && props.method === "get" && !(0, _inertiajs_core.shouldIntercept)(event)) return;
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
			(0, vue.onMounted)(() => {
				if (prefetchModes().includes("mount")) startPrefetch();
			});
			(0, vue.onBeforeUnmount)(() => {
				clearTimeout(hoverTimeout);
				unwatch?.();
			});
			return () => (0, vue.h)(props.as, (0, vue.mergeProps)(elementAttrs(attrs), {
				...props.as === "a" || typeof props.as !== "string" ? { href: props.href } : {},
				onClick,
				onMouseenter,
				onMouseleave,
				onMousedown
			}), { default: () => slots.default?.({ loading: loading.value }) });
		}
	});
	//#endregion
	//#region src/ModalRoot.ts
	/**
	* The default page beneath a modal opened by a direct visit, while the page
	* beneath it loads: an empty screen, which the backdrop covers.
	*/
	var ModalSkeleton = (0, vue.markRaw)((0, vue.defineComponent)({
		name: "ModalSkeleton",
		render: () => (0, vue.h)("div", { class: "im-skeleton min-h-screen" })
	}));
	/**
	* The props a page modal's component receives: the page props it declares.
	*/
	function componentProps(modal) {
		const declared = modal.component.props;
		return Object.fromEntries((Array.isArray(declared) ? declared : Object.keys(declared ?? {})).filter((key) => key in modal.props).map((key) => [key, modal.props[key]]));
	}
	/**
	* Renders the backdrop and the modals opened from the server, as a flat list.
	* Local modals render where they're declared.
	*/
	var ModalRenderer = (0, vue.defineComponent)({
		name: "ModalRenderer",
		setup() {
			const version = useStackVersion();
			const mounted = (0, vue.ref)(false);
			(0, vue.onMounted)(() => mounted.value = true);
			return () => {
				version.value;
				if (!mounted.value) return null;
				return [renderBackdrop(), ...stack.modals.filter((modal) => modal.page && modal.component && modal.shouldRender).map((modal) => (0, vue.h)(ModalScope_default, {
					key: modal.id,
					modal
				}, () => (0, vue.h)(modal.component, componentProps(modal))))];
			};
		}
	});
	/**
	* Wraps the Inertia App: connects the modal stack to the router, renders the
	* skeleton for a modal page that is the main page, and renders the modals.
	*/
	var ModalRoot = (0, vue.defineComponent)({
		name: "ModalRoot",
		props: { 
		/** The component to render beneath a modal on a direct visit. Defaults to the skeleton config. */
skeleton: {
			type: [Object, Function],
			default: void 0
		} },
		setup(props, { slots }) {
			const slotSkeleton = (0, vue.markRaw)((0, vue.defineComponent)({
				name: "ModalSkeletonSlot",
				render: () => slots.skeleton?.()
			}));
			const skeleton = () => props.skeleton ?? (slots.skeleton ? slotSkeleton : null) ?? getConfig("skeleton") ?? ModalSkeleton;
			const resolvers = /* @__PURE__ */ new WeakMap();
			let installed = false;
			const withSkeleton = (vnode) => {
				const { initialPage, initialComponent, resolveComponent } = vnode.props ?? {};
				if (!initialPage) return insideOf(vnode);
				if (!installed && typeof window !== "undefined") {
					installed = true;
					install({ initialPage });
				}
				if (resolveComponent && !resolvers.has(resolveComponent)) resolvers.set(resolveComponent, resolveWithSkeleton(resolveComponent, skeleton));
				return (0, vue.cloneVNode)(vnode, {
					initialComponent: initialComponentFor(initialPage, initialComponent, skeleton),
					resolveComponent: resolveComponent && resolvers.get(resolveComponent)
				});
			};
			const insideOf = (vnode) => {
				const children = vnode.children;
				const slot = children && typeof children === "object" ? children.default : void 0;
				if (!Array.isArray(children) && !slot) return vnode;
				const clone = (0, vue.cloneVNode)(vnode);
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
			const findApp = (node) => Array.isArray(node) ? node.map(findApp) : (0, vue.isVNode)(node) ? withSkeleton(node) : node;
			(0, vue.onMounted)(() => {
				if (!installed) throw new Error("Inertia Modal's ModalRoot didn't find Inertia's App among its children.");
			});
			return () => [findApp(slots.default?.() ?? []), (0, vue.h)(ModalRenderer)];
		}
	});
	/**
	* Set up Inertia Modal from the withApp option of createInertiaApp(), as
	* withApp: withModal, or by calling it from your own withApp callback.
	*/
	function withModal(app, _options) {
		const root = app._component;
		const render = root.render;
		if (!render || root.__inertiauiModal) return;
		root.__inertiauiModal = true;
		root.render = (...args) => (0, vue.h)(ModalRoot, null, { default: () => render(...args) });
	}
	//#endregion
	//#region src/WhenVisible.ts
	/**
	* Loads the given props once the element scrolls into view. Inside a modal
	* it reloads the modal, and outside one it renders Inertia's WhenVisible component.
	*/
	var WhenVisible_default = (0, vue.defineComponent)({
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
			if (!modal) return () => (0, vue.h)(_inertiajs_vue3.WhenVisible, {
				...attrs,
				...props
			}, slots);
			const loaded = (0, vue.ref)(false);
			const fetching = (0, vue.ref)(false);
			const element = (0, vue.ref)(null);
			let observer = null;
			const keys = (0, vue.computed)(() => props.data ? Array.isArray(props.data) ? props.data : [props.data] : []);
			function reloadOptions() {
				if (props.data) return {
					...props.params,
					only: keys.value
				};
				if (!props.params) throw new Error("You must provide either a `data` or `params` prop.");
				return props.params;
			}
			function observe() {
				observer?.disconnect();
				if (typeof IntersectionObserver === "undefined" || !element.value) return;
				observer = new IntersectionObserver((entries) => {
					if (!entries[0]?.isIntersecting || fetching.value || !props.always && loaded.value) return;
					const options = reloadOptions();
					fetching.value = true;
					modal.reload({
						...options,
						onStart: () => {
							fetching.value = true;
							options.onStart?.();
						},
						onFinish: () => {
							loaded.value = true;
							fetching.value = false;
							options.onFinish?.();
							if (!props.always) observer?.disconnect();
						}
					});
				}, { rootMargin: `${props.buffer}px` });
				observer.observe(element.value);
			}
			(0, vue.watch)(() => keys.value.map((key) => getPath(modal.props.value, key)), () => {
				const exists = keys.value.length > 0 && keys.value.every((key) => getPath(modal.props.value, key) !== void 0);
				loaded.value = exists;
				if (!exists || props.always) (0, vue.nextTick)(observe);
			}, { immediate: true });
			(0, vue.onUnmounted)(() => observer?.disconnect());
			return () => [props.always || !loaded.value ? (0, vue.h)(props.as, { ref: element }) : null, loaded.value ? slots.default?.({ fetching: fetching.value }) : slots.fallback?.({})];
		}
	});
	//#endregion
	//#region src/inertiauiModal.ts
	configureInertia({
		router: _inertiajs_vue3.router,
		http: _inertiajs_vue3.http,
		progress: _inertiajs_vue3.progress
	});
	//#endregion
	exports.Deferred = Deferred_default;
	exports.HeadlessModal = HeadlessModal_default;
	exports.InfiniteScroll = InfiniteScroll_default;
	exports.Modal = Modal_default;
	exports.ModalLink = ModalLink_default;
	exports.ModalRoot = ModalRoot;
	exports.WhenVisible = WhenVisible_default;
	exports.flushPrefetchedModals = flushPrefetchedModals;
	exports.getConfig = getConfig;
	exports.prefetch = prefetch;
	exports.putConfig = putConfig;
	exports.resetConfig = resetConfig;
	exports.useModal = useModal;
	exports.useModalStack = useModalStack;
	exports.visitModal = visitModal;
	exports.withModal = withModal;
});

//# sourceMappingURL=inertiaui-modal.umd.cjs.map