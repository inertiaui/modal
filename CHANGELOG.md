# Changelog

All notable changes to `inertiaui/modal` will be documented in this file.

## [Unreleased](https://github.com/inertiaui/modal/compare/4.3.1...4.x)

- Add `useModalStack().reloadAll()`, stack-wide `reloadOnClose`, and opt-in `closeOnError` statuses that close only the unavailable modal.
- Add stack-wide reload and error-closing configuration methods for Laravel Rust and Laravel Go.
- Wait for pending history writes before closing a navigate modal, including close-triggered reloads and modals opened during Back navigation.
- Support Laravel Rust 0.5 and Laravel Go 0.5 in the Laravel Rust crate 0.1.0-beta.6 and the Laravel Go module v0.1.0-beta.4.
- Support Laravel Rust 0.6 and 0.7, and Laravel Go 0.6 and 0.7, in the Laravel Rust crate 0.1.0-beta.7 and the Laravel Go module v0.1.0-beta.5.

## [4.3.1](https://github.com/inertiaui/modal/compare/4.3.0...4.3.1) - 2026-12-27

Closing a built-in `confirm` or `alert` dialog in Vue or React no longer reloads the page or modal beneath it, even with `reloadOnClose` enabled globally. Other modals still follow your `reloadOnClose` configuration (#347, #351).

### What's Changed

* Support Laravel Rust 0.5 and Laravel Go 0.5 by @pascalbaljet in https://github.com/inertiaui/modal/pull/348
* Prepare the Laravel Rust crate 0.1.0-beta.6 and the Laravel Go module v0.1.0-beta.4 by @pascalbaljet in https://github.com/inertiaui/modal/pull/349
* Support Laravel Rust 0.7 and Laravel Go 0.7 by @pascalbaljet in https://github.com/inertiaui/modal/pull/352
* Prepare the Laravel Rust crate 0.1.0-beta.7 and the Laravel Go module v0.1.0-beta.5 by @pascalbaljet in https://github.com/inertiaui/modal/pull/353
* Do not reload beneath confirm() and alert() with reloadOnClose on by @enezmeric in https://github.com/inertiaui/modal/pull/351

### New Contributors

* @enezmeric made their first contribution in https://github.com/inertiaui/modal/pull/351

**Full Changelog**: https://github.com/inertiaui/modal/compare/4.3.0...4.3.1

## [4.3.0](https://github.com/inertiaui/modal/compare/4.2.1...4.3.0) - 2026-12-21

Version 4.3 adds stack-wide reloads and fixes closing navigate modals before their history entries finish writing.

### Stack-Wide Reloads

The new `useModalStack().reloadAll()` method refreshes every open URL-backed modal and the base page without leaving the stack. Local and component modals stay as they are:

```js
const { reloadAll } = useModalStack()

reloadAll({ only: ['appointments'] })
```
To close a reloaded modal whose request returns a selected HTTP error status, you may pass `closeOnError`. Automatic closing is off by default. A matching error closes only that modal and leaves its children open. The base page keeps its usual error handling:

```js
reloadAll({ closeOnError: [404] })
```
The `reloadOnClose` option also accepts `'all'`, or an object such as `{ all: true, only: ['appointments'], closeOnError: [404] }` (#343, #344).

### Navigate Modal History

A navigate modal now waits for its pending history write before stepping back when it closes. Closing a modal immediately after opening it no longer steps back past the page beneath it. Close-triggered reloads wait for the same write, and another modal opened during the close keeps the correct base URL. Failed component resolution also leaves later opens and closes usable (#345).

### Laravel Rust and Laravel Go

The Laravel Rust crate 0.1.0-beta.5 and Laravel Go module v0.1.0-beta.3 add server-side configuration for stack-wide reloads. Use `reload_on_close_all` on Laravel Rust or `ReloadOnCloseAll` on Laravel Go, alongside their existing partial reload methods. The `close_on_reload_error` and `CloseOnReloadError` methods opt in to closing reloaded modals for selected error statuses.

### What's Changed

* Bump the github-actions group with 3 updates by @dependabot\[bot\] in https://github.com/inertiaui/modal/pull/341
* Reload the page beneath a modal that a direct visit or a form submission landed on once it closes by @onlime in https://github.com/inertiaui/modal/pull/340
* Add stack-wide reloads with opt-in error closing by @pascalbaljet in https://github.com/inertiaui/modal/pull/344
* Wait for the history entry of a navigate modal before stepping back over it by @onlime in https://github.com/inertiaui/modal/pull/345
* Add stack-wide reload configuration for Laravel Rust and Go by @pascalbaljet in https://github.com/inertiaui/modal/pull/346

**Full Changelog**: https://github.com/inertiaui/modal/compare/4.2.1...4.3.0

## [4.2.1](https://github.com/inertiaui/modal/compare/4.2.0...4.2.1) - 2026-12-17

Version 4.2.1 fixes dynamic layout props in React and adds support for Laravel Rust 0.4.

### React Layout Props

The React package now requires `@inertiajs/react` 3.12 or later. This includes the Inertia fix that lets `setLayoutProps` update persistent layouts while Inertia Modal wraps the app, including page layouts, default layouts, and named layouts (#305). The Vue adapter's minimum remains 3.11.

### Infinite Scroll

The Vue and React `InfiniteScroll` components now expose the `failed`, `failedPrevious`, and `failedNext` slot props introduced in Inertia 3.12. A failed request pauses automatic loading in that direction until you retry it.

### Laravel Rust 0.4

The Laravel Rust crate 0.1.0-beta.4 adds support for Laravel Rust 0.4 and keeps support for 0.1, 0.2, and 0.3 (#342).

### What's Changed

* Update the docs theme by @pascalbaljet in https://github.com/inertiaui/modal/pull/337
* Keep the archived versions out of `llms.txt` and `llms-full.txt` by @pascalbaljet in https://github.com/inertiaui/modal/pull/338
* Update the docs theme by @pascalbaljet in https://github.com/inertiaui/modal/pull/339
* Support laravel-rust 0.4 by @mattwigham in https://github.com/inertiaui/modal/pull/342

**Full Changelog**: https://github.com/inertiaui/modal/compare/4.2.0...4.2.1

## [4.2.0](https://github.com/inertiaui/modal/compare/4.1.0...4.2.0) - 2026-12-14

Version 4.2 adds a `reload-on-close` option that reloads the page beneath a modal once the user closes it, and a `background` option that pauses the poll of a modal while the browser tab is in the background. It also fixes reloads from the `close` event of a navigate modal, and modals that open after a deploy changed the asset version.

### Reload on Close

The new `reload-on-close` prop reloads the page beneath the modal once the user closes it, so the page shows what the user changed in the modal. A modal on top of another modal reloads that modal instead (#329, #336):

```vue
<ModalLink href="/invoices/1/edit" reload-on-close>
    Edit Invoice
</ModalLink>


```
To reload some props only, you may pass `only` or `except`, like a partial reload:

```vue
<ModalLink href="/invoices/1/edit" :reload-on-close="{ only: ['invoices', 'total'] }">
    Edit Invoice
</ModalLink>


```
The option works on the `Modal` and `HeadlessModal` components, in the config of `visitModal`, and as a default for every modal through `putConfig`. On the server, the `ModalConfig` class has a `reloadOnClose` method. The prop reloads for the close reasons of the user and your own code, and not when the server closes the modal with `closeModal`. Modals that close together reload what stays beneath them once.

### Pausing a Poll in the Background

The `poll` method of a modal now takes a `background` option. With `pause`, the poll skips its reloads while the browser tab is in the background, and makes the reload it skipped at once when the tab shows again (#328):

```js
modal.poll(2000, { only: ['export'] }, { background: 'pause' })


```
A poll still goes on in the background by default.

### Fixes

Calling `router.reload()` from the `close` event of a navigate modal now reloads the page beneath the modal instead of the modal URL, also when Back closed the modal (#335). After a deploy changed the asset version, a modal now opens over the page it was opened from instead of over its base route (#333, #334). Modal requests also fire Inertia's `location` event before that full page visit, so a listener that cancels it, such as one that shows a "new version available" message, covers modals too.

The Laravel Rust crate 0.1.0-beta.3 and the Laravel Go module v0.1.0-beta.2 ship with this release, with the same `reloadOnClose` methods as the `ModalConfig` class.

### What's Changed

* Update golang.org/x/net for GO-2026-7051 and GO-2026-7052 by @pascalbaljet in https://github.com/inertiaui/modal/pull/331
* Support laravel-rust 0.3 by @mattwigham in https://github.com/inertiaui/modal/pull/330
* Keep old docs versions out of search results by @pascalbaljet in https://github.com/inertiaui/modal/pull/332
* Open a modal over its page after a deploy changed the asset version by @pascalbaljet in https://github.com/inertiaui/modal/pull/334
* Reload the page beneath from the close event of a navigate modal by @pascalbaljet in https://github.com/inertiaui/modal/pull/335
* Add a background option to pause a modal's poll in a hidden tab by @onlime in https://github.com/inertiaui/modal/pull/328
* Add a `reloadOnClose` option by @pascalbaljet in https://github.com/inertiaui/modal/pull/336

### New Contributors

* @mattwigham made their first contribution in https://github.com/inertiaui/modal/pull/330

**Full Changelog**: https://github.com/inertiaui/modal/compare/4.1.0...4.2.0

## [4.1.0](https://github.com/inertiaui/modal/compare/4.0.4...4.1.0) - 2026-12-10

Version 4.1 adds a headless entry and a replaceable alert dialog for apps that render their modals with their own UI, and `useModalStack()` now returns the base URL of the stack. It also fixes Back and Forward between navigate modals with encrypted history, kept modals that open again with other options, and modals that never opened while Inertia's progress bar was turned off.

### Headless Entry

An app that renders every modal on the `HeadlessModal` component may now import the package from its `headless` entry, so its bundle leaves out the styled components and tailwind-merge (#326):

```js
import { putConfig, withModal } from '@inertiaui/modal-vue/headless'



```
The entry exports everything the main entry does, apart from the styled components. Its `ModalRoot` has no alert dialog or loading panel, and its default skeleton is an empty element. In a Vite app, the package adds 14.1 kB gzip on Vue and 15.1 kB on React through this entry, down from 39.6 kB and 36.6 kB.

### Your Own Alert Dialog

The `confirm` and `alert` functions, the `confirm` prop of `ModalLink`, and guards for unsaved changes may now open a dialog of your own. To use one, set the `alertDialog` option to a component whose root is a `Modal` or `HeadlessModal` component (#326):

```js
putConfig('alertDialog', MyAlertDialog)



```
The component receives the `title`, `description`, `actionText`, `cancelText`, and `variant` props, and its action button resolves the modal with `true`. The headless entry asks with the browser's own `window.confirm` and `window.alert` until you set the option.

### Base URL of the Modal Stack

`useModalStack()` now also returns `baseUrl`, the URL of the page beneath the modals (#314). It differs from the address bar while a navigate modal shows its own URL there, and it tells where a redirect back from a modal leads. It's a computed ref in Vue, a value in React, and `null` while the stack is empty.

### Fixes

With encrypted history, Back and Forward between navigate modals now keep the page beneath mounted, as they already did without it (#315). A kept local modal that opens again takes the options of that visit, such as another `max-width` or `blocking` value, in both adapters (#323, #324). Modals now open while Inertia's progress bar is turned off with `progress: false` in `createInertiaApp`, where a slow modal request used to throw (#325). The Vue `ModalLink` passes every slot to the component of its `as` prop, including named slots (#322). On React, a `loading` option set after the app mounts now applies to the next instant modal, as it already did on Vue.

### What's Changed

* Return the base URL of the modal stack from useModalStack() by @onlime in https://github.com/inertiaui/modal/pull/314
* Bump the github-actions group with 3 updates by @dependabot\[bot\] in https://github.com/inertiaui/modal/pull/319
* Check the browser tests for direct access to the browser history by @pascalbaljet in https://github.com/inertiaui/modal/pull/316
* Keep the page mounted on Back and Forward between navigate modals with encrypted history by @pascalbaljet in https://github.com/inertiaui/modal/pull/315
* Follow the visit options when a kept Vue modal opens again by @pascalbaljet in https://github.com/inertiaui/modal/pull/323
* Follow the blocking option when a kept modal opens again by @pascalbaljet in https://github.com/inertiaui/modal/pull/324
* Open modals when Inertia's progress bar is turned off by @pascalbaljet in https://github.com/inertiaui/modal/pull/325
* Add a headless entry and a replaceable alert dialog by @pascalbaljet in https://github.com/inertiaui/modal/pull/326
* Pass every slot of the Vue `ModalLink` to its `as` component by @pascalbaljet in https://github.com/inertiaui/modal/pull/322
* Allow composer installs while Packagist flags every Laravel release by @pascalbaljet in https://github.com/inertiaui/modal/pull/327

**Full Changelog**: https://github.com/inertiaui/modal/compare/4.0.4...4.1.0

## [4.0.4](https://github.com/inertiaui/modal/compare/4.0.3...4.0.4) - 2026-12-09

A form that redirects to a modal route over its own page, such as a login form that redirects to a two-factor modal, now opens the modal on top of that page instead of rendering the skeleton first and mounting the page again, so the page keeps its state. The page beneath a modal whose form redirects back to the modal with validation errors stays mounted as well. This applies to submissions that preserve state, which `useForm`, the `Form` component, and the router's `post`, `put`, `patch`, and `delete` methods do by default. The `onSuccess` callback of such a submission, and the router's `navigate` and `success` events, now receive that page at the modal URL instead of the modal page. Pass `preserveState: false` to the submission to keep the previous behavior (#312).

### What's Changed

* Keep the page mounted beneath the modal a form redirects to by @pascalbaljet in https://github.com/inertiaui/modal/pull/312

**Full Changelog**: https://github.com/inertiaui/modal/compare/4.0.3...4.0.4

## [4.0.3](https://github.com/inertiaui/modal/compare/4.0.2...4.0.3) - 2026-12-08

A form in a navigate modal no longer leaves the browser history in a bad state. With encrypted history, Forward no longer opens the submitted form again, and closing the modal or pressing Back keeps the page beneath mounted. A `closeModal()` redirect to another page, or to the page beneath with another query string, now stays on that page (#308).

Reloads of a modal now behave like Inertia's reloads of a page. A full reload is no longer dropped when a deferred group or another partial reload finished while it ran, and it loads the deferred props again, as does a form that redirects back to the modal (#309). Deferred props, polls, `WhenVisible`, and `InfiniteScroll` keep the validation errors of the modal through the new `preserveErrors` reload option, and the response of a reload is dropped once its modal closed or shows another page (#310).

### What's Changed

* Fix the history of navigate modals after a form submits, also with encrypted history by @pascalbaljet in https://github.com/inertiaui/modal/pull/308
* Apply a full reload of a modal when a partial reload finished while it ran by @onlime in https://github.com/inertiaui/modal/pull/309
* Handle the responses of modal reloads like Inertia's async requests by @pascalbaljet in https://github.com/inertiaui/modal/pull/310

### New Contributors

* @onlime made their first contribution in https://github.com/inertiaui/modal/pull/309

**Full Changelog**: https://github.com/inertiaui/modal/compare/4.0.2...4.0.3

## [4.0.2](https://github.com/inertiaui/modal/compare/4.0.1...4.0.2) - 2026-12-08

The page beneath a modal now loads its deferred props from its own URL. Before, these reloads could go to the modal's URL after a direct visit to a modal, after opening a navigate modal, or after a failed form submission in one, which replaced the page beneath with the modal page (#304).

### What's Changed

* Bump the github-actions group with 8 updates by @dependabot\[bot\] in https://github.com/inertiaui/modal/pull/303
* Load the deferred props of the page beneath a modal from its own URL by @pascalbaljet in https://github.com/inertiaui/modal/pull/306

**Full Changelog**: https://github.com/inertiaui/modal/compare/4.0.1...4.0.2

## [4.0.1](https://github.com/inertiaui/modal/compare/4.0.0...4.0.1) - 2026-12-07

The Vue package now requires Vue 3.5 or later, and the README now covers Inertia Modal 4: its Laravel Rust and Laravel Go support, its requirements, and how to work on the package.

**Full Changelog**: https://github.com/inertiaui/modal/compare/4.0.0...4.0.1

## [4.0.0](https://github.com/inertiaui/modal/compare/3.2.0...4.0.0) - 2026-12-07

Inertia Modal 4 is mostly cleanup and modernization under the hood, plus a long list of feature requests and fixes for open issues. The modals are much easier to customize, and the release sneaks in a few new things, such as stack styles. It requires Inertia.js 3.11 and Laravel 12 or 13, and it brings Inertia Modal to Laravel Rust and Laravel Go, both in beta.

Most apps upgrade by changing their app setup and their CSS imports. The [upgrade guide](https://inertiaui.com/inertia-modal/docs/upgrade-guide) lists every change.

Inertia Modal 4 is the only supported version from now on, so 3.x and 2.x no longer receive bug fixes or security fixes.

### Requirements

On Laravel PHP, Inertia Modal 4 requires PHP 8.3 or later, Laravel 12 or 13, and Inertia Laravel 3.8 or later. The frontend packages require Tailwind CSS 4.3 or later and the Inertia adapter of their framework:

- Vue 3.4+ with `@inertiajs/vue3` 3.11+
- React 19+ with `@inertiajs/react` 3.11+

The Vue and React packages now ship as ES modules only. See the [Requirements](https://inertiaui.com/inertia-modal/docs/requirements) page for Laravel Rust and Laravel Go.

### Laravel Rust and Laravel Go

Inertia Modal now works with Laravel Rust and Laravel Go, and all three backends use the same Vue and React packages. Both ports are in beta, like Laravel Rust and Laravel Go themselves, and every page of the docs shows the Laravel Rust and Laravel Go code next to Laravel PHP. On Laravel Rust, add the `inertiaui-modal` crate:

```bash
cargo add inertiaui-modal@0.1.0-beta.1








```
On Laravel Go, add the `github.com/inertiaui/modal/go` module:

```bash
go get github.com/inertiaui/modal/go@v0.1.0-beta.1








```
A handler then returns a modal with a base route, as a Laravel PHP controller does with `Inertia::modal`:

```rust
use inertiaui_modal::{Modal, modal};
use laravel::inertia::props;

use crate::http::handlers::users;
use crate::models::User;

pub async fn edit(user: User) -> Modal {
    modal("Users/Edit", props! { user })
        .base_route(users::index, ())
}








```
The Go module takes the base route as an option of `modal.Render`:

```go
func Edit(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	return modal.Render("Users/Edit", inertia.Props{
		"user": user,
	}, modal.BaseRoute("users.index"))
}








```
Both ports cover the server side of Laravel PHP, including closing modals with a result, server-side options, and the test assertions. The [Laravel PHP, Rust, and Go](https://inertiaui.com/inertia-modal/docs/laravel-php-rust-and-go) page compares the three.

### One Line of Setup

Inertia Modal hooks into your app through the `withApp` option of `createInertiaApp`, in Vue and React, and during server-side rendering as well. The `renderApp` and `withInertiaModal` functions, the `ModalStackProvider`, and the React layout are gone:

```js
import { createInertiaApp } from '@inertiajs/vue3'
import { withModal } from '@inertiaui/modal-vue'

createInertiaApp({
    withApp: withModal,
    // ...
})








```
The React package exports the same `withModal` function from `@inertiaui/modal-react`.

### Base Routes Without a Subrequest

A direct visit to a modal URL, such as a refresh or a bookmark, no longer renders the base route through an internal Laravel subrequest. The modal shows at once over a skeleton page, and the base URL loads beneath it with a regular Inertia visit, through all of its middleware. Your controllers don't change:

```php
use App\Models\User;
use Inertia\Inertia;

class UserController
{
    public function edit(User $user)
    {
        return Inertia::modal('Users/Edit', ['user' => $user])
            ->baseRoute('users.index');
    }
}








```
The `Modal::beforeBaseRerender` and `Modal::excludeMiddlewareOnBaseUrl` methods and the URL spoofing are gone along with the subrequest. You may give the skeleton your app's layout with the `skeleton` option, so the navigation is in place before the base page loads. See [Direct Visits](https://inertiaui.com/inertia-modal/docs/base-route-url#direct-visits) for more.

### Closing Modals After a Form Submission

A form in a modal submits with Inertia's form helper, at any depth of the stack, without Axios. Once the controller redirects back with `closeModal`, the top modal closes, and the modals beneath it stay open:

```php
use App\Http\Requests\StoreRoleRequest;
use App\Models\Role;

class RoleController
{
    public function store(StoreRoleRequest $request)
    {
        Role::create($request->validated());

        return back()->closeModal();
    }
}








```
The form may also close the modal itself, which works for `useForm`, the router, and Inertia's `useHttp` alike. The `closeOnSuccess` method of the `useModal` function returns the options for the submit, and it accepts the other options of the submit as well. A validation error keeps the modal open:

```js
const { closeOnSuccess } = useModal()

form.post('/roles', closeOnSuccess({ preserveScroll: true }))








```
You never have to know where a modal or its form sits in the stack. See [Close Modal](https://inertiaui.com/inertia-modal/docs/close-modal) for closing several levels at once and for closing with a result.

### Stack Styles

The modals beneath the top one now cascade by default: they shrink a little and move up, so their top edge shows above the modal in front. The `dim`, `hide`, and `blur` styles are built in, and `blur` is how Inertia Modal 3.x looked. You may set the style per modal with the `stack` prop:

```vue
<ModalLink href="/users/create" stack="dim">
    Create User
</ModalLink>








```
To change the style of every modal, set the `stack` option:

```js
putConfig('stack', 'blur')








```
A style of your own may hook into the `data-stack-depth` attribute and the stack CSS variables. See [Stacked Modals](https://inertiaui.com/inertia-modal/docs/styling#stacked-modals) for both.

### Theming With CSS Variables

The modals and slideovers now look like the Dialog and Sheet of the Laravel starter kits. Their colors, radius, shadow, padding, widths, and motion come from CSS variables in the package's `theme.css`, and `shadcn.css` maps them onto the variables of a starter kit, including dark mode:

```css
@import 'tailwindcss';
@import '@inertiaui/modal-vue/theme.css';
@import '@inertiaui/modal-vue/shadcn.css';








```
The theme also tells Tailwind where to find the package's classes, so your CSS needs no `@source` line for Inertia Modal. To customize a token, override it after the imports. Redefining a width token changes what that width means for every modal:

```css
:root {
    --radius-iui-modal: 1rem;
    --container-iui-modal-xl: 40rem;
}








```
See [Styling](https://inertiaui.com/inertia-modal/docs/styling) for every token.

To restyle one part of a modal, such as its panel or title, pass a map of classes to the `partClasses` prop. Your classes replace only the default classes they conflict with, so `p-8` replaces the padding and the background, border, and radius stay. It replaces the `panelClasses` and `paddingClasses` options:

```vue
<ModalLink href="/users/create" :part-classes="{ panel: 'rounded-2xl p-8', title: 'text-2xl' }">
    Create User
</ModalLink>








```
### Confirm and Alert Dialogs

The `confirm` and `alert` functions open a styled dialog on top of any open modals and return a promise. Unlike `window.confirm`, they don't block the page while they wait:

```js
import { router } from '@inertiajs/vue3'
import { confirm } from '@inertiaui/modal-vue'

async function deleteUser(user) {
    if (await confirm(`Delete ${user.name}?`)) {
        router.delete(`/users/${user.id}`)
    }
}








```
The `confirm` prop of `ModalLink` asks before the modal opens, and the guard for unsaved changes asks with the same dialog by default. See [Confirm and Alert Dialogs](https://inertiaui.com/inertia-modal/docs/confirm-dialogs) for the `destructive` variant and the button texts.

### Results and Programmatic Modals

A modal may close with a result, which the code that opened it receives. The `visitModal` function resolves to the modal once it opens, and its `closed` promise resolves with the result. It also opens a component directly, without a route:

```js
import ConfirmDelete from './ConfirmDelete.vue'

const modal = await visitModal(ConfirmDelete, { props: { name: user.name } })
const { result } = await modal.closed

if (result) {
    router.delete(`/users/${user.id}`)
}








```
A server may close modals with a result as well, through the `result` argument of `closeModal`. See [Programmatic Usage](https://inertiaui.com/inertia-modal/docs/programmatic-usage) for the options of `visitModal`.

### Swipe to Close and Bottom Sheets

On touch screens, slideovers close with a swipe toward their edge. The `sheet-below` prop shows a modal or slideover as a bottom sheet with a grab handle on screens narrower than a breakpoint, and the sheet swipes down to close:

```vue
<ModalLink href="/posts/1/share" sheet-below="sm">
    Share
</ModalLink>








```
A swipe goes through your before-close callbacks with the `swipe` reason, and `swipe-to-close` turns it off. Slideovers may now open from the top and the bottom as well.

### Prefetching and Instant Modals

The `prefetch` prop loads a modal before the user clicks its link, on hover, on mousedown, or on mount. The `instant` prop opens the modal at once with a loading panel and shows the page in its place once the response arrives:

```vue
<ModalLink href="/users/create" instant>
    Create User
</ModalLink>








```
See [Prefetching and Instant Modals](https://inertiaui.com/inertia-modal/docs/prefetching) for both, and for the `progress` option that delays or hides the progress bar.

### Nested Modals in the Browser History

With the `navigate` option, each modal gets its own history entry, nested modals included. The Back button closes the top modal and the Forward button opens it again, at any depth of the stack, while the page beneath keeps its state. To swap the top modal instead of stacking a new one, such as for the steps of a wizard, you may add the `replace` prop to `ModalLink`, or chain the `replace` method to `Inertia::modal` on the server.

### Header and Footer

The `title` and `description` props render a header in the look of the starter kits' Dialog, which screen readers announce. The `ModalTitle` and `ModalDescription` components do the same inside a header of your own. With `scroll` set to `inside`, the header and footer stay in view and only the body scrolls:

```vue
<Modal scroll="inside">
    <template #header>
        <ModalTitle>Edit Profile</ModalTitle>
        <ModalDescription>Change your contact details.</ModalDescription>
    </template>

    <!-- Many form fields -->

    <template #footer="{ close }">
        <button type="button" @click="close">Cancel</button>
    </template>
</Modal>








```
Popovers and dropdowns inside a modal may render into its `portalContainer`, so they show above the panel. See [Modal Layout](https://inertiaui.com/inertia-modal/docs/modal-layout) for more.

### Testing

The `assertModal` method checks that a route responds with a modal, and its second argument checks the base URL. It replaces the `whereModal` helpers and the Dusk macros:

```php
// $user is a User the test created...

$this->get(route('users.edit', $user))
    ->assertModal('Users/Edit', '/users');








```
The Rust crate and the Go module ship the same assertions. See [Testing](https://inertiaui.com/inertia-modal/docs/testing) for the Pest browser helpers and for Laravel Rust and Laravel Go.

### More Options

Inertia Modal 4 adds a few more options for less common cases:

- `blocking: false` keeps the page usable while a modal is open.
- `portal` renders a modal into another element.
- `role: 'alertdialog'` marks a modal as an alert dialog.
- `closeOnEscape: false` keeps a modal open on the `Esc` key.
- `initialFocus` and `finalFocus` take an element or a selector.
- `fullscreen` and `fullscreenBelow` show a modal across the whole screen.
- `keepMounted` keeps a local modal mounted between opens.
- The `guard` method of `useModal` asks before the user loses unsaved changes.
- A before-close callback receives the close reason and may keep the modal open.

See [Configuration](https://inertiaui.com/inertia-modal/docs/configuration) for every option.

### Fixed Issues

This release fixes the following issues:

- Nested modals with `navigate` update the URL, and Back and Forward move through the stack. (#149, #195)
- `InfiniteScroll` loads more items inside a modal. (#156)
- A base URL that is itself a modal route opens beneath the modal. (#157)
- The `replace` method of `Inertia::modal` swaps the top modal instead of stacking a new one. (#184)
- `blocking: false` keeps the page usable while a modal is open. (#187)
- The `portal` option renders a modal into another element. (#189)
- The theme is a CSS file you import, so there's no `@source` path to get wrong. (#196)
- The close button and `useModal` work in local modals. (#203)
- A click outside closes the modal only when the press starts and ends outside the panel, also with the native dialog. (#207)
- Cmd, Ctrl, and middle clicks on a `ModalLink` open the URL in a new tab. (#209)
- Popovers render above the modal through its `portalContainer`. (#213)
- Direct visits work with the Blade components of Inertia. (#215)
- `closeModal` closes the modal from the server after a form submission. (#228)
- The base route runs in its own request, so Octane has no stale container. (#247)
- A Referer from another origin is ignored. (#259)
- A modal request that redirects to a page renders that page with its shared props. (#263)
- A before-close callback may keep a modal open. (#267)
- A Referer that points at a Blade page is never rendered. (#273)
- The request interceptor is registered once, and only in the browser. (#284)
- Failed modal requests go through Inertia's error handling. (#285)
- Reopening a local modal while it closes works. (#290)
- The `autofocus` field of a modal gets focus. (#293)
- Modal requests send Inertia's own headers, so once props aren't sent again. (#294)
- A local modal in a persistent layout closes once you navigate away. (#297)
- Reloading nested modals reloads the top one. (#298)
- A page that fails to render shows the error once instead of remounting. (#299)

It also covers the pull requests #162, #180, #212, #220, #248, #260, #274, #277, #278, #288, and #289. Thanks to everyone who reported an issue or opened a pull request.

### Upgrading

Read the [upgrade guide](https://inertiaui.com/inertia-modal/docs/upgrade-guide) before you upgrade. It lists every change by impact, starting with the dependencies, the app setup, and the styling.

### What's Changed

* Inertia Modal v4 by @pascalbaljet in https://github.com/inertiaui/modal/pull/302

**Full Changelog**: https://github.com/inertiaui/modal/compare/3.2.0...4.0.0

## [3.2.0](https://github.com/inertiaui/modal/compare/3.1.2...3.2.0) - 2026-11-21

### What's Changed

* VitePress theme by @pascalbaljet in https://github.com/inertiaui/modal/pull/264
* Improved CI + Boost docs by @pascalbaljet in https://github.com/inertiaui/modal/pull/268
* \[3.x\] CI improvements by @pascalbaljet in https://github.com/inertiaui/modal/pull/270
* Bump the github-actions group across 1 directory with 9 updates by @dependabot\[bot\] in https://github.com/inertiaui/modal/pull/269
* \[3.x\] Add PHP 8.6 support by @pascalbaljet in https://github.com/inertiaui/modal/pull/296

**Full Changelog**: https://github.com/inertiaui/modal/compare/3.1.2...3.2.0

## 3.1.2 - 2026-06-04

### What's Changed

* Configure dependabot to also target 2.x branch by @pascalbaljet in https://github.com/inertiaui/modal/pull/225
* \[3.x\] Remove build devDependencies from shipped packages by @pascalbaljet in https://github.com/inertiaui/modal/pull/236
* \[3.x\] Workflow hardening, dependabot cooldown, migrate to oxlint/oxfmt by @pascalbaljet in https://github.com/inertiaui/modal/pull/241
* Bump pnpm/action-setup from 4.3.0 to 6.0.8 in the github-actions group across 1 directory by @dependabot\[bot\] in https://github.com/inertiaui/modal/pull/242

**Full Changelog**: https://github.com/inertiaui/modal/compare/3.1.1...3.1.2

## 3.1.1 - 2026-05-18

### What's Changed

* Harden CI workflows, bump @inertiaui/vanilla to ^1.0.2 by @pascalbaljet in https://github.com/inertiaui/modal/pull/221

**Full Changelog**: https://github.com/inertiaui/modal/compare/3.1.0...3.1.1

## 3.1.0 - 2026-04-26

### What's Changed

* Bump @inertiaui/vanilla to ^1.0.0 by @pascalbaljet in https://github.com/inertiaui/modal/pull/217

**Full Changelog**: https://github.com/inertiaui/modal/compare/3.0.1...3.1.0

## 3.0.1 - 2026-03-31

### What's Changed

* \[3.x\] Fix re-render on closing non-navigate modals by @pascalbaljet in https://github.com/inertiaui/modal/pull/205
* \[3.x\] Fix `HeadlessModal` crash when modal URL is visited directly by @pascalbaljet in https://github.com/inertiaui/modal/pull/206

**Full Changelog**: https://github.com/inertiaui/modal/compare/3.0.0...3.0.1

## 2.0.2 - 2026-03-22

**Full Changelog**: https://github.com/inertiaui/modal/compare/2.0.1...2.0.2

## 2.0.1 - 2026-03-22

### What's Changed

* Bump actions/upload-artifact from 6 to 7 by @dependabot\[bot\] in https://github.com/inertiaui/modal/pull/190

**Full Changelog**: https://github.com/inertiaui/modal/compare/2.0.0...2.0.1

## 2.0.0 - 2026-03-22

### What's Changed

* Fix umd path in package.json by @pascalbaljet in https://github.com/inertiaui/modal/pull/174
* Bump dependencies by @pascalbaljet in https://github.com/inertiaui/modal/pull/175
* Fix request loop caused by resolved Base URL by @pascalbaljet in https://github.com/inertiaui/modal/pull/176
* Bump dependabot/fetch-metadata from 2.4.0 to 2.5.0 by @dependabot\[bot\] in https://github.com/inertiaui/modal/pull/185
* Bump actions/cache from 4 to 5 by @dependabot\[bot\] in https://github.com/inertiaui/modal/pull/181
* Bump actions/upload-artifact from 5 to 6 by @dependabot\[bot\] in https://github.com/inertiaui/modal/pull/182
* Laravel 13.x Compatibility by @laravel-shift in https://github.com/inertiaui/modal/pull/192
* v2 by @pascalbaljet in https://github.com/inertiaui/modal/pull/188

### New Contributors

* @laravel-shift made their first contribution in https://github.com/inertiaui/modal/pull/192

**Full Changelog**: https://github.com/inertiaui/modal/compare/v1.0.0-beta.5...2.0.0

## 0.21.1 - 2025-06-17

### What's Changed

* Bump dependabot/fetch-metadata from 2.3.0 to 2.4.0 by @dependabot in https://github.com/inertiaui/modal/pull/119
* Bump stefanzweifel/git-auto-commit-action from 5 to 6 by @dependabot in https://github.com/inertiaui/modal/pull/122
* Remove Pint conflict (see #120) by @pascalbaljet in https://github.com/inertiaui/modal/pull/123

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.21.0...0.21.1

## 0.21.0 - 2025-03-28

### What's Changed

* Support for deferred, lazy, and optional props by @pascalbaljet in https://github.com/inertiaui/modal/pull/110
* Support lazy props in Inertia v1 by @pascalbaljet in https://github.com/inertiaui/modal/pull/111

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.20.5...0.21.0

## 0.20.5 - 2025-03-28

### What's Changed

* Deferred props improvements: Added more tests + improvements for loading directly by @pascalbaljet in https://github.com/inertiaui/modal/pull/109

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.20.4...0.20.5

## 0.20.4 - 2025-03-27

### What's Changed

* Match baseRoute parameters with Laravel route parameters by @SuperDJ in https://github.com/inertiaui/modal/pull/98
* Fixes react programmatic usage example by @PedroAugustoRamalhoDuarte in https://github.com/inertiaui/modal/pull/108
* Undefined array key with deferred prop by @SuperDJ in https://github.com/inertiaui/modal/pull/89

### New Contributors

* @SuperDJ made their first contribution in https://github.com/inertiaui/modal/pull/98
* @PedroAugustoRamalhoDuarte made their first contribution in https://github.com/inertiaui/modal/pull/108

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.20.3...0.20.4

## 0.20.3 - 2025-03-27

### What's Changed

* Restore `VerifyCsrfToken` middleware

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.20.2...0.20.3

## 0.20.2 - 2025-03-27

### What's Changed

* Better middleware resolving by @pascalbaljet

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.20.1...0.20.2

## 0.20.1 - 2025-03-27

### What's Changed

* Improve middleware exclusion by @pascalbaljet in https://github.com/inertiaui/modal/pull/107

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.20.0...0.20.1

## 0.20.0 - 2025-03-26

### What's Changed

* Take `referer` header into account when resolving Base URL by @pascalbaljet in https://github.com/inertiaui/modal/pull/104
* Further improvement of modal prop filtering by @pascalbaljet in https://github.com/inertiaui/modal/pull/105
* Add support for `data` and `headers` when reloading modal props by @pascalbaljet in https://github.com/inertiaui/modal/pull/106

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.19.5...0.20.0

## 0.19.5 - 2025-03-26

### What's Changed

* Upgrade to Vite 6 by @pascalbaljet in https://github.com/inertiaui/modal/pull/102
* Filter modal props (fix for #101) by @pascalbaljet in https://github.com/inertiaui/modal/pull/103

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.19.4...0.19.5

## 0.19.4 - 2025-02-18

### What's Changed

* Bump dependabot/fetch-metadata from 2.2.0 to 2.3.0 by @dependabot in https://github.com/inertiaui/modal/pull/88
* Support for Laravel 12 by @pascalbaljet in https://github.com/inertiaui/modal/pull/95

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.19.3...0.19.4

## 0.19.3 - 2025-01-22

### What's Changed

* Improve visiting same url by @pascalbaljet in https://github.com/inertiaui/modal/pull/86

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.19.2...0.19.3

## 0.19.2 - 2025-01-22

### What's Changed

* Improve visiting a similar Modal URL by @pascalbaljet in https://github.com/inertiaui/modal/pull/85

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.19.1...0.19.2

## 0.19.1 - 2025-01-22

* [Call toArray() on modal props](https://github.com/inertiaui/modal/commit/b33b6ab1cbc3ab9bedf4a43d49766ebedad476eb)

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.19.0...0.19.1

## 0.19.0 - 2025-01-22

### What's Changed

* Revert #77 by @pascalbaljet in https://github.com/inertiaui/modal/pull/84

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.18.1...0.19.0

## 0.18.1 - 2025-01-19

### What's Changed

* Update docs by @yoeriboven in https://github.com/inertiaui/modal/pull/69
* Remove manual `Router` binding by @pascalbaljet in 9914962
* Remove `pointer-events*` classes by @pascalbaljet in 71d51d3

### New Contributors

* @yoeriboven made their first contribution in https://github.com/inertiaui/modal/pull/69

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.18.0...0.18.1

## 0.17.0 - 2025-01-08

### What's Changed

* Reduce dependencies by @pascalbaljet in https://github.com/inertiaui/modal/pull/77

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.16.0...0.17.0

## 0.16.0 - 2025-01-07

Revert #70

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.15.0...0.16.0

## 0.15.0 - 2025-01-07

### What's Changed

* Remove `radix-vue` dependency by @pascalbaljet in https://github.com/inertiaui/modal/pull/70

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.14.0...0.15.0

## 0.14.0 - 2024-12-17

### What's Changed

* Bump Inertia.js versions by @pascalbaljet in https://github.com/inertiaui/modal/pull/67

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.13.1...0.14.0

## 0.13.1 - 2024-11-20

### What's Changed

* Fix for referring local modal (see #53) by @pascalbaljet in https://github.com/inertiaui/modal/pull/57

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.13.0...0.13.1

## 0.13.0 - 2024-11-19

### What's Changed

* Custom app mounting by @pascalbaljet in https://github.com/inertiaui/modal/pull/56

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.12.1...0.13.0

## 0.12.1 - 2024-11-19

* Allow Inertia v2 as dev dependency (see #46)

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.12.0...0.12.1

## 0.12.0 - 2024-11-19

### What's Changed

* Prevent double cookie encryption (see #20) by @pascalbaljet in https://github.com/inertiaui/modal/pull/55

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.11.1...0.12.0

## 0.11.1 - 2024-11-06

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.11.0...0.11.1

## 0.11.0 - 2024-11-06

### What's Changed

* Improve GitHub build by @pascalbaljet in https://github.com/inertiaui/modal/pull/48

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.10.0...0.11.0

## 0.10.0 - 2024-11-06

### What's Changed

* Introduced `DuskModalMacros` for better testing by @pascalbaljet in https://github.com/inertiaui/modal/pull/47

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.9.1...0.10.0

## 0.9.1 - 2024-11-03

* Support callable in `ModalVisit::config()`

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.9.0...0.9.1

## 0.9.0 - 2024-11-03

* Introduced `ModalVisit` class

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.8.0...0.9.0

## 0.8.0 - 2024-11-02

* Added `ModalConfig` class

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.7.0...0.8.0

## 0.7.0 - 2024-10-31

### What's Changed

* Listen for events using `visitModal()` by @pascalbaljet in https://github.com/inertiaui/modal/pull/44

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.6.4...0.7.0

## 0.6.4 - 2024-10-31

Rerelease of v0.6.3

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.6.3...0.6.4

## 0.6.3 - 2024-10-31

### What's Changed

* Don't send the Base URL header on unrelated Axios requests by @pascalbaljet in https://github.com/inertiaui/modal/pull/43

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.6.2...0.6.3

## 0.6.2 - 2024-10-29

### What's Changed

* Update props when redirecting back to same modal by @pascalbaljet in https://github.com/inertiaui/modal/pull/39
* Fix `close-explicitly` in Vue + update tests (see #36) by @pascalbaljet in https://github.com/inertiaui/modal/pull/40

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.6.1...0.6.2

## 0.6.1 - 2024-10-28

* Fix `navigate` config option (as object) (see #35)
* Added `rtl` classes for slideover (see #34)

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.6.0...0.6.1

## 0.6.0 - 2024-10-28

### What's Changed

* Added `useModal()` helper + renamed some props by @pascalbaljet in https://github.com/inertiaui/modal/pull/29
* Sync React/Vue navigate hook by @pascalbaljet in https://github.com/inertiaui/modal/pull/33

### New Contributors

* @dependabot made their first contribution in https://github.com/inertiaui/modal/pull/30

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.5.4...0.6.0

## 0.5.4 - 2024-10-25

### What's Changed

* Session test by @pascalbaljet in https://github.com/inertiaui/modal/pull/26
* Nested modal redirect fix by @pascalbaljet in https://github.com/inertiaui/modal/pull/27

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.5.3...0.5.4

## 0.5.3 - 2024-10-25

### What's Changed

* Update basic-usage.md by @Froelund in https://github.com/inertiaui/modal/pull/10
* Fix for `navigate` option in `visitModal()` by @pascalbaljet in https://github.com/inertiaui/modal/pull/21

### New Contributors

* @Froelund made their first contribution in https://github.com/inertiaui/modal/pull/10

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.5.2...0.5.3

## 0.5.2 - 2024-10-23

* Support for callbacks before rerendering the base route / url

**Full Changelog**: https://github.com/inertiaui/modal/compare/0.5.0...0.5.2

## 0.5.0 - 2024-10-23

### What's Changed

* Base Route / URL by @pascalbaljet in https://github.com/inertiaui/modal/pull/18

**Full Changelog**: https://github.com/inertiaui/modal/commits/0.5.0

## 0.3.0 - 2024-10-02

* Introduced `ModalRoot` component (breaking change!)
* Introduced `visitModal` method

## 0.2.0 - 2024-09-30

* Support for other HTTP methods and data in `ModalLink`
