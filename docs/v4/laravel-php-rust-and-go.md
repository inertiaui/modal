# Laravel PHP, Rust, and Go

Inertia Modal for Laravel PHP, Inertia Modal for Laravel Rust, and Inertia Modal for Laravel Go send the same props to the same Vue and React components. All three pick the base URL of a modal by the same rules, redirect back to the page beneath the open modals, and close modals from the server with Inertia flash data. This page compares their setup, their syntax, and the features each one has.

::: warning Beta
Inertia Modal for Laravel Rust and Inertia Modal for Laravel Go are in beta, like Laravel Rust and Laravel Go themselves. Releases before 1.0 may include breaking changes.
:::

## Setup

| | Laravel PHP | Laravel Rust | Laravel Go |
| --- | --- | --- | --- |
| Package | `inertiaui/modal` | `inertiaui-modal` | `github.com/inertiaui/modal/go` |
| Status | 4.x | Beta, 0.1.0-beta.1 | Beta, v0.1.0-beta.1 |
| Install | `composer require inertiaui/modal:^4.0.0` | `cargo add inertiaui-modal@0.1.0-beta.1` | `go get github.com/inertiaui/modal/go@v0.1.0-beta.1` |
| Register | Package discovery registers the `ModalServiceProvider` | Add the `ModalServiceProvider` to `with_providers` | Add `modal.New()` to the `Packages` of `laravel.Options` |
| Frontend | `@inertiaui/modal-vue` or `@inertiaui/modal-react` | `@inertiaui/modal-vue` or `@inertiaui/modal-react` | `@inertiaui/modal-vue` or `@inertiaui/modal-react` |

See [Installation](/v4/installation) for every backend.

## Syntax

| Task | Laravel PHP | Laravel Rust | Laravel Go |
| --- | --- | --- | --- |
| [Render a modal](/v4/base-route-url#define-a-base-route) | `Inertia::modal('Users/Edit', $props)` | `modal("Users/Edit", props)` | `modal.Render("Users/Edit", props)` |
| Set the base route | `->baseRoute('users.index')` | `.base_route(users::index, ())` | `modal.BaseRoute("users.index")` |
| Set the base URL | `->baseUrl('/users')` | `.base_url("/users")` | `modal.BaseURL("/users")` |
| [Replace the modal beneath](/v4/nested-stacked-modals#replacing-from-the-server) | `->replace()` | `.replace(true)` | `modal.Replace()` |
| [Close the top modal](/v4/close-modal#closing-from-the-server) | `back()->closeModal()` | `Redirect::back().close_modal()` | `modal.Close(r)` |
| Close every modal | `back()->closeModal(all: true)` | `Redirect::back().close_all_modals()` | `modal.CloseAll(r)` |
| Close several modals | `back()->closeModal(levels: 2)` | `Redirect::back().close_modals(2)` | `modal.CloseLevels(r, 2)` |
| [Close with a result](/v4/close-modal#returning-a-result) | `back()->closeModal(result: $role)` | `Redirect::back().close_modal_with(role)` | `modal.CloseWith(r, role)` |
| [Close modals from other code](/v4/close-modal#closing-from-other-code) | `Inertia::closeModal()` | `inertiaui_modal::close_modal()?` | `modal.Close(r)` |
| [Build modal options](/v4/configuration#server-side-configuration) | `ModalVisit::make()->navigate()` | `ModalVisit::new().navigate(true)` | `modal.NewVisit().Navigate()` |
| [Assert a modal response](/v4/testing#asserting-modal-responses) | `->assertModal('Users/Edit')` | `.assert_modal("Users/Edit")` | `modaltest.AssertModal(t, res, "Users/Edit")` |
| Assert its base URL | `->assertModal('Users/Edit', '/users')` | `.assert_modal_base_url("/users")` | `modaltest.AssertBaseURL(t, res, "/users")` |

On Laravel Go, the options of `modal.Render` follow the props, such as `modal.Render("Users/Edit", props, modal.BaseRoute("users.index"))`. The close functions take the request and send their instruction with the next page, so the handler returns its redirect as usual.

## Behavior

The base URL comes from the same sources in the same order on every backend, as described in [How the Base URL Is Chosen](/v4/base-route-url#how-the-base-url-is-chosen). All three ignore URLs from the browser on another origin and paths with a backslash, and skip a URL that points to the modal itself. The backends differ in how they reach the page beneath the modals when a request redirects back.

### Redirecting Back

On Laravel PHP, the package listens for the `RouteMatched` event and points the request's `Referer` header at the page beneath the open modals before your controller runs. The `back` helper, `url()->previous()`, and validation redirects then return to that page.

On Laravel Rust, the `HandleModalRequests` middleware points the `Referer` header at the same page before your handler runs. `Redirect::back()` and validation redirects read the `Referer` header the request arrived with, so the middleware also points redirects to that URL at the page beneath the modals once the response is ready.

On Laravel Go, the `modal.Middleware` points the `Referer` header at the same page before your handler runs. `web.Back` and validation redirects read that header, so they return to that page without a change to the response.

### Routes Without the Package

On Laravel PHP, `Inertia::modal` works on any route that renders Inertia pages. On Laravel Rust and Laravel Go, returning a modal from a route without the package's middleware fails the request with a `500` response, because the middleware reads the request before the handler runs. The `ModalServiceProvider` on Laravel Rust and `modal.New` on Laravel Go add the middleware to the `web` group, which is where Inertia's middleware runs as well.

### International Hosts

Laravel PHP maps an international host name in a base URL to ASCII before it compares origins. Laravel Rust and Laravel Go compare host names as they are written. Browsers send host names in ASCII, so every backend accepts the same URLs from the browser.

## Feature Availability

| Feature | Laravel PHP | Laravel Rust | Laravel Go |
| --- | --- | --- | --- |
| Modals and slideovers from any route | Yes | Yes | Yes |
| Base routes and base URLs | Yes, by route name | Yes, by handler | Yes, by route name |
| Props | Arrays, `Arrayable`, and `ProvidesInertiaProperties` | `props!` and any `Serialize` value | `inertia.Props` with any value that encodes as JSON |
| An enum as the component name | Yes | Yes, through `Into<String>` | No, pass a `string` |
| Redirecting back to the page beneath the modals | Yes | Yes | Yes |
| Closing modals from the server | Yes | Yes | Yes |
| `ModalVisit` and `ModalConfig` | Yes | Yes | Yes, `modal.NewVisit` and `modal.NewConfig` |
| A closure for `ModalVisit::config` | Yes | No, pass a `ModalConfig` | No, pass a `*modal.Config` |
| `make` constructors | Yes | No, use `new` | No, use `modal.NewVisit` and `modal.NewConfig` |
| Modal response assertions | Yes | Yes | Yes, in the `modaltest` package |
| `PestModalHelpers` for browser tests | Yes | No, use the [selectors](/v4/testing#browser-testing) with your browser testing tool | No, use the [selectors](/v4/testing#browser-testing) with your browser testing tool |
| [Laravel Boost skill](/v4/ai-assisted-coding) | Yes | No | No |

Laravel Rust and Laravel Go have no modal feature that Laravel PHP lacks.
