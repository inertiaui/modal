(function(global, factory) {
	typeof exports === "object" && typeof module !== "undefined" ? factory(exports, require("@inertiaui/vanilla"), require("@inertiajs/core"), require("react"), require("@inertiajs/react"), require("react/jsx-runtime"), require("react-dom")) : typeof define === "function" && define.amd ? define([
		"exports",
		"@inertiaui/vanilla",
		"@inertiajs/core",
		"react",
		"@inertiajs/react",
		"react/jsx-runtime",
		"react-dom"
	], factory) : (global = typeof globalThis !== "undefined" ? globalThis : global || self, factory(global.InertiaUIModal = {}, global.InertiaUIVanilla, global.InertiaCore, global.React, global.InertiaReact, global.ReactJSXRuntime, global.ReactDOM));
})(this, function(exports, _inertiaui_vanilla, _inertiajs_core, react, _inertiajs_react, react_jsx_runtime, react_dom) {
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
	var Modal$1 = class {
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
	var ModalStack$1 = class {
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
	var stack = new ModalStack$1();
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
		pushedVisits: /* @__PURE__ */ new Set()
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
		const modal = new Modal$1({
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
		const modal = new Modal$1({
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
		if (visit.completed && visit.invalidateCacheTags?.length) prefetchCache.flush(visit.invalidateCacheTags);
		if (own || visit.async || !visit.completed || !state.page) return;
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
	/**
	* The modal a component renders in: a page modal, or a local modal.
	*/
	var ModalContext = (0, react.createContext)(null);
	ModalContext.displayName = "InertiaUIModalContext";
	/**
	* Re-render whenever the stack or one of its modals changes.
	*/
	function useStackVersion() {
		return (0, react.useSyncExternalStore)(stack.subscribe, stack.getVersion, stack.getVersion);
	}
	/**
	* The modal the calling component renders in, or null outside a modal.
	*/
	function useModal() {
		useStackVersion();
		return (0, react.useContext)(ModalContext);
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
		useStackVersion();
		return {
			stack: [...stack.modals],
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
		const modal = (0, react.useContext)(ModalContext);
		return modal ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModalDeferred, {
			modal,
			...props
		}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_inertiajs_react.Deferred, {
			...props,
			fallback: props.fallback ?? (() => null)
		});
	}
	function ModalDeferred({ modal, data, children, fallback }) {
		useStackVersion();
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
		"onAfterLeave"
	]);
	/**
	* Props such as onUserUpdated, which listen to events the modal emits.
	*/
	function listenerProps(props) {
		return Object.keys(props).filter((key) => /^on[A-Z]/.test(key) && !lifecycleProps.has(key) && typeof props[key] === "function");
	}
	/**
	* The visit's config wins over the component's props, which win over the config defaults of the type.
	*/
	function resolveConfig(modal, props) {
		const visit = modal.config;
		const options = (0, _inertiaui_vanilla.rejectNullValues)({ ...visit });
		const visitSlideover = "type" in visit ? visit.type ? visit.type === "slideover" : void 0 : options.slideover;
		const slideover = Boolean(visitSlideover ?? props.slideover ?? getConfig("type") === "slideover");
		const pick = (key) => options[key] ?? props[key] ?? getConfigByType(slideover, key);
		return {
			slideover,
			closeButton: pick("closeButton"),
			closeExplicitly: pick("closeExplicitly"),
			closeOnClickOutside: pick("closeOnClickOutside"),
			maxWidth: pick("maxWidth"),
			paddingClasses: pick("paddingClasses"),
			panelClasses: pick("panelClasses"),
			position: pick("position"),
			blocking: options.blocking ?? props.blocking ?? true,
			portal: options.portal ?? props.portal ?? getConfig("portal")
		};
	}
	function HeadlessModalEntry({ modal, props, children, onConfig }) {
		const config = resolveConfig(modal, props);
		const propsRef = (0, react.useRef)(props);
		propsRef.current = props;
		onConfig(modal, config);
		(0, react.useLayoutEffect)(() => {
			modal.mounted = true;
			return () => {
				modal.mounted = false;
				queueMicrotask(() => {
					if (modal.mounted) return;
					if (modal.state === "closed") propsRef.current.onAfterLeave?.();
					else if (modal.state === "closing") modal.afterLeave();
					else if (modal.name) modal.close("navigation", {
						force: true,
						immediate: true
					});
				});
			};
		}, [modal]);
		const listeners = listenerProps(props);
		(0, react.useEffect)(() => {
			const off = listeners.map((key) => modal.on((0, _inertiaui_vanilla.kebabCase)(key).replace(/^on-/, ""), (...args) => propsRef.current[key]?.(...args)));
			return () => off.forEach((callback) => callback());
		}, [modal, listeners.join()]);
		const succeeded = (0, react.useRef)(false);
		const wasOpen = (0, react.useRef)(modal.isOpen);
		const wasOnTop = (0, react.useRef)(modal.onTopOfStack);
		(0, react.useEffect)(() => {
			if (modal.isOpen && !succeeded.current) {
				succeeded.current = true;
				propsRef.current.onSuccess?.();
			}
			if (wasOpen.current && !modal.isOpen) propsRef.current.onClose?.();
			if (modal.isOpen && wasOnTop.current !== modal.onTopOfStack) (modal.onTopOfStack ? propsRef.current.onFocus : propsRef.current.onBlur)?.();
			wasOpen.current = modal.isOpen;
			wasOnTop.current = modal.onTopOfStack;
		});
		const renderProps = {
			...modal.props,
			id: modal.id,
			index: modal.index,
			isOpen: modal.isOpen,
			onTopOfStack: modal.onTopOfStack,
			shouldRender: modal.shouldRender,
			close: modal.close,
			afterLeave: modal.afterLeave,
			setOpen: modal.setOpen,
			reload: modal.reload,
			emit: modal.emit,
			getParentModal: modal.getParentModal,
			getChildModal: modal.getChildModal,
			config,
			modalContext: modal
		};
		return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModalContext, {
			value: modal,
			children: typeof children === "function" ? children(renderProps) : children
		});
	}
	/**
	* Renders the modal a page modal component is in, or with a name, the local
	* modals opened with visitModal('#name'). Without UI of its own: the render
	* function gets the modal's state, config, and methods.
	*/
	var HeadlessModal = (0, react.forwardRef)(function HeadlessModal({ name, children, ...props }, ref) {
		useStackVersion();
		const context = (0, react.useContext)(ModalContext);
		const modals = name ? stack.modals.filter((modal) => modal.name === name && modal.shouldRender) : context?.shouldRender ? [context] : [];
		const current = (0, react.useRef)({
			modal: null,
			config: void 0
		});
		current.current.modal = modals[modals.length - 1] ?? (name ? null : context);
		(0, react.useEffect)(() => name ? stack.registerLocalModal(name) : void 0, [name]);
		(0, react.useImperativeHandle)(ref, () => ({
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
				return current.current.modal;
			},
			close: () => current.current.modal?.close(),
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
		return modals.map((modal) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(HeadlessModalEntry, {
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
	var InfiniteScroll = (0, react.forwardRef)(function InfiniteScroll(props, ref) {
		const modal = (0, react.useContext)(ModalContext);
		return modal ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModalInfiniteScroll, {
			...props,
			modal,
			forwardedRef: ref
		}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_inertiajs_react.InfiniteScroll, {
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
		useStackVersion();
		const scrollProp = modal.page?.scrollProps?.[data];
		if (!scrollProp) throw new Error(`The modal's page does not contain a scroll prop named "${data}".`);
		const [pages, setPages] = (0, react.useState)({
			previous: scrollProp.previousPage,
			next: scrollProp.nextPage
		});
		const [loadingSide, setLoadingSide] = (0, react.useState)(null);
		const [requestCount, setRequestCount] = (0, react.useState)(0);
		const [elements, setElements] = (0, react.useState)({
			start: null,
			end: null,
			items: null
		});
		const startRef = (0, react.useRef)(null);
		const endRef = (0, react.useRef)(null);
		const itemsRef = (0, react.useRef)(null);
		const loadingRef = (0, react.useRef)(false);
		const preserveScroll = (0, react.useRef)(null);
		const scrollableParent = () => (0, _inertiajs_core.getScrollableParent)(elements.items) ?? document.scrollingElement;
		(0, react.useEffect)(() => {
			const start = resolveElement(startElement, startRef.current);
			const end = resolveElement(endElement, endRef.current);
			const items = resolveElement(itemsElement, itemsRef.current);
			if (start !== elements.start || end !== elements.end || items !== elements.items) setElements({
				start,
				end,
				items
			});
		});
		(0, react.useEffect)(() => {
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
		const latestFetch = (0, react.useRef)(fetchPage);
		latestFetch.current = fetchPage;
		(0, react.useLayoutEffect)(() => {
			const preserved = preserveScroll.current;
			if (preserved && loadingSide === null) {
				preserved.parent.scrollTop += preserved.parent.scrollHeight - preserved.height;
				preserveScroll.current = null;
			}
		}, [loadingSide]);
		(0, react.useEffect)(() => {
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
		(0, react.useEffect)(() => {
			if (!autoLoad || loadingSide) return;
			const triggers = /* @__PURE__ */ new Map();
			if (hasPrevious && !onlyNext && elements.start) triggers.set(elements.start, "previous");
			if (hasNext && !onlyPrevious && elements.end) triggers.set(elements.end, "next");
			if (triggers.size === 0) return;
			const root = (0, _inertiajs_core.getScrollableParent)(elements.items);
			const observer = new IntersectionObserver((entries) => {
				const entry = entries.find((entry) => entry.isIntersecting);
				if (entry) latestFetch.current(triggers.get(entry.target));
			}, {
				root,
				rootMargin: `${buffer}px`
			});
			triggers.forEach((_, element) => observer.observe(element));
			return () => observer.disconnect();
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
		(0, react.useImperativeHandle)(forwardedRef, () => ({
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
		if (!startElement) rendered.push(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			ref: startRef,
			children: renderSlot(previous, previousProps, loadingPrevious ? renderSlot(loading, previousProps) : null)
		}, "start"));
		rendered.push((0, react.createElement)(as, {
			...attributes,
			key: "items",
			ref: itemsRef
		}, typeof children === "function" ? children({
			loading: loadingPrevious || loadingNext,
			loadingPrevious,
			loadingNext
		}) : children));
		if (!endElement) rendered.push(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			ref: endRef,
			children: renderSlot(next, nextProps, loadingNext ? renderSlot(loading, nextProps) : null)
		}, "end"));
		return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(react_jsx_runtime.Fragment, { children: reverse ? rendered.reverse() : rendered });
	}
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
	//#region src/ModalDialog.tsx
	/**
	* The open modals whose dialog blocks the page, which share one backdrop.
	*/
	var blockingModals = /* @__PURE__ */ new Set();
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
		"7xl": "sm:max-w-iui-modal-7xl"
	};
	var modalPositionClasses = {
		top: "items-start",
		center: "items-center",
		bottom: "items-end"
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
	* Focus the panel's first control, unless focus is already inside, such as on
	* an element with autoFocus. An element with the autofocus attribute wins.
	*/
	function focusInitialElement(panel) {
		const active = panel.ownerDocument.activeElement;
		if (active !== panel && panel.contains(active)) return;
		(panel.querySelector("[autofocus]") ?? panel.querySelector(focusableSelector) ?? panel).focus({ preventScroll: true });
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
	function ModalDialog({ modal, config, children }) {
		const dialogRef = (0, react.useRef)(null);
		const wrapperRef = (0, react.useRef)(null);
		const panelRef = (0, react.useRef)(null);
		const pointerDownOutside = (0, react.useRef)(false);
		const configRef = (0, react.useRef)(config);
		configRef.current = config;
		const [ready, setReady] = (0, react.useState)(false);
		const [entered, setEntered] = (0, react.useState)(false);
		const [controller] = (0, react.useState)(() => createDialogController({
			native: getConfig("useNativeDialog") !== false,
			modal: config.blocking,
			dialog: () => dialogRef.current,
			panel: () => panelRef.current,
			onCancel: () => {
				if (!configRef.current.closeExplicitly) modal.close("escape");
			},
			onOpenChange: (open) => {
				if (!open) modal.afterLeave();
			},
			transition: (visible) => {
				const wrapper = wrapperRef.current;
				if (!wrapper) return;
				(0, _inertiaui_vanilla.cancelAnimations)(wrapper);
				if (!visible) setEntered(false);
				if ((0, _inertiaui_vanilla.prefersReducedMotion)()) {
					setEntered(visible);
					return visible ? void 0 : afterModalsAbove(modal);
				}
				const { slideover, position } = configRef.current;
				const hidden = slideover ? { transform: `translateX(${position === "left" ? "-100%" : "100%"})` } : {
					opacity: 0,
					transform: "scale(0.95)"
				};
				const shown = slideover ? { transform: "translateX(0)" } : {
					opacity: 1,
					transform: "scale(1)"
				};
				const animation = (0, _inertiaui_vanilla.animate)(wrapper, visible ? [hidden, shown] : [shown, hidden], {
					duration: slideover ? visible ? 500 : 300 : 200,
					easing: slideover ? "ease-in-out" : "ease",
					fill: visible ? "none" : "forwards"
				});
				if (!visible) return Promise.all([animation, afterModalsAbove(modal)]);
				return animation.then(() => {
					if (modal.isOpen) setEntered(true);
				});
			}
		}));
		(0, react.useLayoutEffect)(() => {
			if (!modal.isOpen) return;
			controller.open();
			controller.mount();
			setReady(true);
			return () => controller.cleanup();
		}, []);
		(0, react.useLayoutEffect)(() => {
			if (ready && panelRef.current && modal.isOpen) focusInitialElement(panelRef.current);
		}, [ready]);
		(0, react.useLayoutEffect)(() => {
			if (!config.blocking) return;
			blockingModals.add(modal);
			stack.notify();
			return () => {
				blockingModals.delete(modal);
			};
		}, []);
		(0, react.useEffect)(() => {
			if (modal.state !== "closing") return;
			if (controller.isOpen) controller.close();
			else modal.afterLeave();
		}, [modal.state]);
		const isOutside = (target) => target instanceof Node && Boolean(dialogRef.current?.contains(target)) && !panelRef.current?.contains(target) && !modal.portalContainer?.contains(target);
		const setPortalContainer = (element) => {
			if (element && modal.portalContainer !== element) {
				modal.portalContainer = element;
				stack.notify();
			}
		};
		const { slideover, position, blocking } = config;
		const type = slideover ? "slideover" : "modal";
		return (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)(controller.native ? "dialog" : "div", {
			ref: (element) => void (dialogRef.current = element),
			className: cx(`im-dialog im-${type}-dialog fixed inset-0 z-50 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 outline-none backdrop:bg-transparent`, !blocking && "pointer-events-none"),
			role: controller.native ? void 0 : "dialog",
			"aria-modal": !controller.native && blocking ? true : void 0,
			"data-inertiaui-modal-id": modal.id,
			"data-inertiaui-modal-index": modal.index,
			onPointerDown: (event) => {
				pointerDownOutside.current = isOutside(event.target);
			},
			onClick: (event) => {
				const outside = pointerDownOutside.current && isOutside(event.target);
				const { closeOnClickOutside, closeExplicitly } = configRef.current;
				pointerDownOutside.current = false;
				if (outside && blocking && closeOnClickOutside && !closeExplicitly && modal.isOpen && modal.onTopOfStack) modal.close("outside");
			},
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: slideover ? "im-slideover-container fixed inset-0 overflow-x-hidden overflow-y-auto" : "im-modal-container fixed inset-0 overflow-y-auto p-4",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: cx(`im-${type}-positioner flex min-h-full`, slideover ? position === "left" ? "justify-start" : "justify-end" : cx("justify-center", modalPositionClasses[position] ?? "items-center")),
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						ref: wrapperRef,
						className: cx(`im-${type}-wrapper transition-[filter] duration-300`, slideover ? "flex w-3/4" : "w-full", maxWidthClasses[config.maxWidth] ?? maxWidthClasses[slideover ? "sm" : "lg"], !blocking && "pointer-events-auto", !modal.onTopOfStack && "blur-xs"),
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							ref: panelRef,
							tabIndex: -1,
							className: cx(`im-${type}-content relative outline-none`, slideover && "w-full", config.paddingClasses, config.panelClasses),
							"data-position": position,
							"data-inertiaui-modal-entered": entered,
							children: [ready && children, ready && config.closeButton && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CloseButton, { onClick: () => modal.close("close-button") })]
						})
					})
				})
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				ref: setPortalContainer,
				className: "im-modal-portal"
			})]
		}), portalTarget(config.portal));
	}
	function CloseButton({ onClick }) {
		return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
			type: "button",
			className: "im-close-button text-iui-modal-close hover:text-iui-modal-close-hover focus-visible:ring-iui-modal-ring focus-visible:ring-offset-iui-modal-ring-offset absolute top-4 right-4 rounded-xs transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden",
			onClick,
			children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				className: "size-4",
				xmlns: "http://www.w3.org/2000/svg",
				viewBox: "0 0 24 24",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "2",
				strokeLinecap: "round",
				strokeLinejoin: "round",
				"aria-hidden": "true",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M18 6 6 18" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "m6 6 12 12" })]
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: "sr-only",
				children: "Close"
			})]
		});
	}
	//#endregion
	//#region src/Modal.tsx
	/**
	* The styled modal: the shadcn/ui Dialog, or the Sheet when it's a slideover.
	*/
	var Modal = (0, react.forwardRef)(function Modal({ children, ...props }, ref) {
		return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(HeadlessModal, {
			ref,
			...props,
			children: (renderProps) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModalDialog, {
				modal: renderProps.modalContext,
				config: renderProps.config,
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
		"blocking",
		"maxWidth",
		"position",
		"portal",
		"paddingClasses",
		"panelClasses"
	];
	function prefetchModes(prefetch) {
		if (prefetch === true) return ["hover"];
		return prefetch === false ? [] : Array.isArray(prefetch) ? prefetch : [prefetch];
	}
	/**
	* A link that opens its URL, or a local modal with #name, in a modal. Clicks
	* with a modifier key or the middle button open the URL in a new tab.
	*/
	function ModalLink({ href, method = "get", data = {}, headers = {}, queryStringArrayFormat = "brackets", as = "a", navigate, replace, progress, beforeClose, prefetch: prefetch$1 = false, cacheFor, cacheTags, onStart, onSuccess, onError, onClose, onAfterLeave, onFocus, onBlur, onPrefetching, onPrefetched, children, ...rest }) {
		const [loading, setLoading] = (0, react.useState)(false);
		const [modal, setModal] = (0, react.useState)(null);
		const hoverTimeout = (0, react.useRef)(null);
		const modes = prefetchModes(prefetch$1);
		const config = {};
		const listeners = {};
		const attributes = {};
		Object.entries(rest).forEach(([key, value]) => {
			if (configProps.includes(key)) config[key] = value;
			else if (/^on[A-Z]/.test(key) && typeof value === "function" && !(0, _inertiaui_vanilla.isStandardDomEvent)(key)) listeners[key.substring(2)] = value;
			else attributes[key] = value;
		});
		const latest = (0, react.useRef)({
			onClose,
			onAfterLeave,
			onFocus,
			onBlur,
			listeners
		});
		latest.current = {
			onClose,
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
		(0, react.useEffect)(() => {
			if (modes.includes("mount")) doPrefetch();
			return () => {
				if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
			};
		}, []);
		useOnTopOfStack(modal, (onTop) => (onTop ? latest.current.onFocus : latest.current.onBlur)?.());
		const open = () => {
			if (!href.startsWith("#")) setLoading(true);
			visitModal(href, {
				method,
				data,
				headers,
				queryStringArrayFormat,
				navigate: navigate ?? getConfig("navigate"),
				replace,
				progress,
				beforeClose,
				config: (0, _inertiaui_vanilla.rejectNullValues)(config),
				listeners: Object.fromEntries(Object.keys(listeners).map((event) => [event, (...args) => latest.current.listeners[event]?.(...args)])),
				onStart,
				onClose: () => latest.current.onClose?.(),
				onAfterLeave: () => {
					setModal(null);
					latest.current.onAfterLeave?.();
				}
			}).then((opened) => {
				setModal(opened);
				onSuccess?.();
			}).catch((error) => onError?.(error)).finally(() => setLoading(false));
		};
		const elementProps = {
			...attributes,
			onClick: (event) => {
				attributes.onClick?.(event);
				if (!(0, _inertiajs_core.shouldIntercept)(event)) return;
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
		return (0, react.createElement)(as, elementProps, typeof children === "function" ? children({ loading }) : children);
	}
	/**
	* Call back when the modal comes back on top of the stack, or another modal opens on it.
	*/
	function useOnTopOfStack(modal, callback) {
		const onTop = (0, react.useSyncExternalStore)(stack.subscribe, () => modal?.isOpen ? modal.onTopOfStack : null, () => null);
		const previous = (0, react.useRef)(onTop);
		(0, react.useEffect)(() => {
			if (onTop !== null && previous.current !== null && onTop !== previous.current) callback(onTop);
			previous.current = onTop;
		}, [onTop]);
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
		const child = (0, react.createElement)(Component, {
			key,
			...props
		});
		const layoutValue = Component.layout;
		let effectiveLayout;
		let callbackProps = null;
		if (isLayoutResolver(layoutValue)) {
			const result = layoutValue(props);
			if ((0, react.isValidElement)(result)) return layoutValue(child);
			if ((0, _inertiajs_core.isPropsObjectOrCallback)(result, isComponent)) {
				effectiveLayout = defaultLayout?.(page.component, page);
				callbackProps = result;
			} else effectiveLayout = result;
		} else if ((0, _inertiajs_core.isPropsObject)(layoutValue, isComponent)) {
			effectiveLayout = defaultLayout?.(page.component, page);
			callbackProps = layoutValue;
		} else effectiveLayout = layoutValue ?? defaultLayout?.(page.component, page);
		let layouts = (0, _inertiajs_core.normalizeLayouts)(effectiveLayout, isComponent, layoutValue && !callbackProps ? isRenderFunction : void 0);
		if (callbackProps) layouts = layouts.map((layout) => ({
			...layout,
			props: {
				...layout.props,
				...callbackProps
			}
		}));
		return layouts.reduceRight((node, layout) => (0, react.createElement)(layout.component, {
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
		return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { className: "im-skeleton min-h-screen" });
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
	function ModalRoot({ skeleton, children }) {
		const app = mapInertiaApp(children, (element) => {
			const { initialPage, initialComponent, resolveComponent, defaultLayout, children: renderChildren } = element.props;
			const resolveSkeleton = () => skeleton ?? getConfig("skeleton") ?? Skeleton;
			if (!installed && typeof window !== "undefined") {
				installed = true;
				install({ initialPage });
			}
			return (0, react.cloneElement)(element, {
				initialComponent: initialComponentFor(initialPage, initialComponent, resolveSkeleton),
				resolveComponent: resolveComponent && resolveWithSkeleton(resolveComponent, resolveSkeleton),
				children: (options) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [renderChildren ? renderChildren(options) : options.renderDefault ? options.renderDefault() : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(InertiaPage, {
					options,
					defaultLayout
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModalStack, {})] })
			});
		});
		if (!app) throw new Error("ModalRoot didn't find Inertia's App in its children. Render it around <App {...props} />, or pass withModal to the withApp option of createInertiaApp().");
		return app;
	}
	/**
	* Set up modals for the App element of createInertiaApp(), as its withApp option.
	*/
	function withModal(app) {
		return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModalRoot, { children: app });
	}
	/**
	* Replace Inertia's App inside an element, such as one wrapped in StrictMode or a provider.
	*/
	function mapInertiaApp(node, map) {
		if (!(0, react.isValidElement)(node)) return null;
		if (node.type === _inertiajs_react.App || typeof node.type !== "string" && node.props.initialPage !== void 0) return map(node);
		const children = node.props.children;
		const mapped = Array.isArray(children) ? children.map((child) => mapInertiaApp(child, map)) : [mapInertiaApp(children, map)];
		if (mapped.every((child) => child === null)) return null;
		return (0, react.cloneElement)(node, void 0, ...Array.isArray(children) ? mapped.map((child, index) => child ?? children[index]) : mapped);
	}
	function InertiaPage({ options, defaultLayout }) {
		return renderPage(options, (0, _inertiajs_react.usePage)(), defaultLayout);
	}
	/**
	* The page modals of the stack, as a flat list, and the backdrop they share.
	* Local modals render where their component declares them.
	*/
	function ModalStack() {
		useStackVersion();
		return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [stack.modals.map((modal) => modal.page && modal.component ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PageModal, {
			modal,
			component: modal.component,
			props: modal.props
		}, modal.id) : null), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Backdrop, {})] });
	}
	var PageModal = (0, react.memo)(function PageModal({ modal, component: Component, props }) {
		return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModalContext, {
			value: modal,
			children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Component, { ...props })
		});
	});
	/**
	* One backdrop for the whole stack, shown while a modal that blocks the page is open.
	*/
	function Backdrop() {
		useStackVersion();
		const [mounted, setMounted] = (0, react.useState)(false);
		const [shown, setShown] = (0, react.useState)(false);
		const ref = (0, react.useRef)(null);
		const visible = stack.modals.some((modal) => modal.isOpen && blockingModals.has(modal));
		const visibleRef = (0, react.useRef)(visible);
		visibleRef.current = visible;
		if (visible && !shown) setShown(true);
		(0, react.useEffect)(() => setMounted(true), []);
		(0, react.useLayoutEffect)(() => {
			const element = ref.current;
			if (!element || !shown) return;
			(0, _inertiaui_vanilla.cancelAnimations)(element);
			if ((0, _inertiaui_vanilla.prefersReducedMotion)()) {
				setShown(visible);
				return;
			}
			(0, _inertiaui_vanilla.animate)(element, visible ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], {
				duration: 150,
				easing: "ease",
				fill: visible ? "none" : "forwards"
			}).then(() => {
				if (!visibleRef.current) setShown(false);
			});
		}, [
			visible,
			shown,
			mounted
		]);
		return mounted ? (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
			ref,
			className: "im-backdrop bg-iui-modal-backdrop fixed inset-0 z-50",
			hidden: !shown,
			"aria-hidden": "true"
		}), document.body) : null;
	}
	//#endregion
	//#region src/WhenVisible.tsx
	/**
	* Inertia's WhenVisible, reloading the props of the modal it renders in. Outside
	* a modal, it is Inertia's own.
	*/
	function WhenVisible(props) {
		const modal = (0, react.useContext)(ModalContext);
		return modal ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModalWhenVisible, {
			modal,
			...props
		}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_inertiajs_react.WhenVisible, {
			...props,
			fallback: props.fallback ?? null
		});
	}
	function ModalWhenVisible({ modal, children, data, params, buffer, as = "div", always = false, fallback = null }) {
		useStackVersion();
		const keys = data ? Array.isArray(data) ? data : [data] : [];
		const present = keys.length > 0 && keys.every((key) => readProp(modal.props, key) !== void 0);
		const [loaded, setLoaded] = (0, react.useState)(present);
		const [fetching, setFetching] = (0, react.useState)(false);
		const fetchingRef = (0, react.useRef)(false);
		const ref = (0, react.useRef)(null);
		const reloadOptions = (0, react.useRef)({});
		if (!data && !params) throw new Error("You must provide either a `data` or `params` prop.");
		reloadOptions.current = data ? {
			...params,
			only: keys
		} : { ...params };
		(0, react.useEffect)(() => {
			if (keys.length > 0) setLoaded(present);
		}, [present]);
		(0, react.useEffect)(() => {
			if (!ref.current || loaded && !always) return;
			const observer = new IntersectionObserver((entries) => {
				if (!entries[0].isIntersecting || fetchingRef.current) return;
				const options = reloadOptions.current;
				fetchingRef.current = true;
				setFetching(true);
				modal.reload({
					...options,
					onFinish: () => {
						fetchingRef.current = false;
						setFetching(false);
						setLoaded(true);
						options.onFinish?.();
						if (!always) observer.disconnect();
					}
				});
			}, { rootMargin: `${buffer || 0}px` });
			observer.observe(ref.current);
			return () => observer.disconnect();
		}, [
			modal,
			always,
			loaded,
			buffer
		]);
		const content = () => typeof children === "function" ? children({ fetching }) : children;
		if (always || !loaded) return (0, react.createElement)(as, { ref }, loaded ? content() : typeof fallback === "function" ? fallback() : fallback);
		return content();
	}
	WhenVisible.displayName = "InertiaModalWhenVisible";
	//#endregion
	exports.Deferred = Deferred;
	exports.HeadlessModal = HeadlessModal;
	exports.InfiniteScroll = InfiniteScroll;
	exports.Modal = Modal;
	exports.ModalLink = ModalLink;
	exports.ModalRoot = ModalRoot;
	exports.WhenVisible = WhenVisible;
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