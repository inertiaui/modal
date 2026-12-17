# Upgrading

- [Upgrading To 4.0 From 3.x](#upgrade-4.0)
- [From < v0.6 to v0.6](#upgrade-0.6)

<a name="upgrade-4.0"></a>
## Upgrading To 4.0 From 3.x

Inertia Modal 4.x is the only supported version, so 3.x no longer receives bug fixes or security fixes.

Inertia Modal 4 is rebuilt on Inertia.js 3.11 and keeps the vocabulary of 3.x: `ModalLink`, `Modal`, `HeadlessModal`, `visitModal`, `useModal`, `Inertia::modal`, `baseRoute`, and `baseUrl` work as before. Most changes are about the app setup, the styling, and how modals behave on direct visits, in the browser history, and after form submissions. The [upgrade guide in the documentation](https://inertiaui.com/inertia-modal/docs/upgrade-guide) has the same steps.

#### High Impact Changes

- [Updating Dependencies](#updating-dependencies)
- [App Setup](#app-setup)
- [Tailwind and Styling](#tailwind-and-styling)
- [Closing Modals After Form Submissions](#closing-modals-after-form-submissions)

#### Medium Impact Changes

- [Default Widths and Animations](#default-widths-and-animations)
- [Redirecting Back From a Modal](#redirecting-back-from-a-modal)
- [Direct Visits to Modal URLs](#direct-visits-to-modal-urls)
- [The `useModalStack` Function](#the-usemodalstack-function)
- [Part Classes](#panel-and-padding-classes)

#### Low Impact Changes

- [Removed Exports](#removed-exports)
- [ES Modules Only](#es-modules-only)
- [The `appElement` Option](#the-appelement-option)
- [Non-Modal Responses](#non-modal-responses)
- [Modifier Clicks on `ModalLink`](#modifier-clicks-on-modallink)
- [Reload Callbacks](#reload-callbacks)
- [The `Modal` Class](#the-modal-class)
- [Dusk Macros](#dusk-macros)

<a name="updating-dependencies"></a>
### Updating Dependencies

**Likelihood Of Impact: High**

Inertia Modal 4.x requires PHP 8.3 or later, Laravel 12 or 13, Inertia Laravel 3.8 or later, and Tailwind CSS 4.3 or later. The frontend requires `@inertiajs/vue3` 3.11 or later with Vue, or `@inertiajs/react` 3.12 or later with React. Headless mode no longer supports Tailwind CSS 3. The Vue and React requirements are unchanged.

Update the Composer package:

```bash
composer require inertiaui/modal:^4.0.0
```

The Composer package ships the frontend packages, so a symlinked frontend package updates along with it. To update a frontend package you installed from npm instead, install the new version:

```bash
npm install @inertiaui/modal-vue@^4.0.0
npm install @inertiaui/modal-react@^4.0.0
```

<a name="app-setup"></a>
### App Setup

**Likelihood Of Impact: High**

Inertia Modal now hooks into your app through the `withApp` option of `createInertiaApp`, with the new `withModal` function. The `renderApp`, `withInertiaModal`, `initFromPageProps`, and `ModalStackProvider` exports are gone. `ModalRoot` no longer goes in a layout, so the React `setPageLayout` helper that set such a layout is gone as well.

In a Vue app, replace the `withApp` function that called `withInertiaModal` with `withModal`:

```js
import { withModal } from '@inertiaui/modal-vue'

createInertiaApp({
    withApp: withModal,
})
```

In a React app, remove the `ModalStackProvider` from `withApp`, and the `layout` option that rendered `ModalRoot`. Then pass `withModal` to `withApp`:

```jsx
import { withModal } from '@inertiaui/modal-react'

createInertiaApp({
    withApp: withModal,
})
```

Apps that call `renderApp` or render `ModalRoot` in their own `setup` function may switch to `withApp: withModal` as well. To keep the `setup` function, wrap the app in `ModalRoot` instead, as described in [Custom App Mounting](https://inertiaui.com/inertia-modal/docs/custom-app-mounting). The `withApp` option also runs during server-side rendering, so `withModal` covers SSR too.

<a name="tailwind-and-styling"></a>
### Tailwind and Styling

**Likelihood Of Impact: High**

Inertia Modal 4.x ships a theme that you import in your application CSS, after Tailwind itself. The theme tells Tailwind where to find the package's classes, so remove the `@source` line or the `content` path you added for 3.x:

```css
@import 'tailwindcss';
@import '@inertiaui/modal-vue/theme.css';
```

React apps import `@inertiaui/modal-react/theme.css` instead.

Modals and slideovers now look like the Dialog and Sheet of the Laravel starter kits, with a dark mode that follows your app's `dark` variant. Apps built on a starter kit should also import `shadcn.css` after the theme, so the modals use the kit's colors and radius:

```css
@import '@inertiaui/modal-vue/shadcn.css';
```

Styles you wrote for 3.x may need an update. The colors, radius, shadow, padding, and widths now come from `--*-iui-modal-*` tokens, which you may override in your CSS. The `im-*` class names of 3.x remain. All modals now share one `im-backdrop` element, also with the native dialog, whose own `::backdrop` stays transparent. To change the backdrop, set the `--color-iui-modal-backdrop` token instead of styling `dialog.im-dialog::backdrop`. See [Styling](https://inertiaui.com/inertia-modal/docs/styling) for the tokens and the class names you may target.

<a name="closing-modals-after-form-submissions"></a>
### Closing Modals After Form Submissions

**Likelihood Of Impact: High**

In 3.x, a form in a modal that redirected back to the page beneath the modals closed every modal. In 4.x, a visit that lands back on that page keeps the modals open, so a redirect with validation errors shows the errors in the modal. A visit to any other page still closes the modals.

To close the modal after a successful submission, add `closeModal` to the redirect:

```php
return back()->closeModal();
```

The `closeModal` method closes the top modal. To close every modal, pass `all: true`:

```php
return back()->closeModal(all: true);
```

Nested modals no longer need Axios for their forms. A form in a nested modal may submit with Inertia's `useForm` or router, and `closeModal` closes only that modal. See [Closing From the Server](https://inertiaui.com/inertia-modal/docs/close-modal#closing-from-the-server) for more.

<a name="default-widths-and-animations"></a>
### Default Widths and Animations

**Likelihood Of Impact: Medium**

The default `maxWidth` of modals changed from `2xl` to `lg`, and the default `maxWidth` of slideovers changed from `md` to `sm`. To keep the 3.x widths, set them in your app's configuration:

```js
putConfig('modal.maxWidth', '2xl')
putConfig('slideover.maxWidth', 'md')
```

The animations follow the starter kits as well. A modal fades in and scales up from 95% over 200 ms, while its backdrop fades over 150 ms. A slideover slides in over 500 ms and out over 300 ms. Modals sit at a z-index of 50.

<a name="redirecting-back-from-a-modal"></a>
### Redirecting Back From a Modal

**Likelihood Of Impact: Medium**

Inertia Modal 3.x replaced Laravel's redirector so that `back()` returned to the page beneath the modals. Inertia Modal 4.x instead points the previous URL of requests made while modals are open to that page. Laravel's own `back()` and validation redirects then return there, without a custom redirector.

As a result, the `back_from_modal` helper, the `InertiaUI\Modal\Redirector` class, and the `config/inertiaui-modal.php` configuration file with its `bind_extended_redirector` option are gone. Replace each call to the helper with `back()`, and remove its `use function InertiaUI\Modal\back_from_modal;` import:

```php
return back();
```

You may delete `config/inertiaui-modal.php` from your app if you published it.

<a name="direct-visits-to-modal-urls"></a>
### Direct Visits to Modal URLs

**Likelihood Of Impact: Medium**

On a direct visit to a modal URL, Inertia Modal 3.x rendered the base route on the server in a subrequest and sent both pages in one response. Inertia Modal 4.x returns the modal as a regular Inertia page. The browser renders it at once over a skeleton, then loads the base URL beneath it with a regular Inertia visit, so the base route runs in its own request with all of its middleware.

The `Modal::beforeBaseRerender` and `Modal::excludeMiddlewareOnBaseUrl` methods were only needed for the subrequest, and are gone. Remove any calls to them from your service providers.

The Referer header now counts as the base URL only on Inertia requests from the same origin. A direct visit, such as a refresh, a bookmark, or a link from another site, uses the URL from `baseRoute` or `baseUrl`. See [Direct Visits](https://inertiaui.com/inertia-modal/docs/base-route-url#direct-visits) to customize the skeleton.

<a name="the-usemodalstack-function"></a>
<a name="programmatic-usage-in-react"></a>
### The `useModalStack` Function

**Likelihood Of Impact: Medium**

The `useModalStack` function now returns the same members in Vue and React: the `stack` of open modals, `visitModal`, `prefetch`, `flushPrefetchedModals`, and `closeAll`. The other members of the 3.x stack, such as `push`, `visit`, and `reset`, are gone. Use `visitModal` to open a modal, and the length of `stack` to count the modals. In Vue, `stack` is a computed ref, so read `stack.value` in your script. See [The Modal Stack](https://inertiaui.com/inertia-modal/docs/programmatic-usage#the-modal-stack) for more.

In React, the `useModalStack` hook no longer needs a `ModalStackProvider`. You may also import `visitModal` from the package directly, like in Vue:

```jsx
import { visitModal } from '@inertiaui/modal-react'

export default function UserIndex() {
    return <button onClick={() => visitModal('/users/create')}>Create User</button>
}
```

<a name="panel-and-padding-classes"></a>
### Part Classes

**Likelihood Of Impact: Medium**

The `panelClasses` and `paddingClasses` options are replaced by `partClasses`, which sets the classes of each part of a modal. Move the classes of both options to the `panel` part:

```vue
<!-- Before -->
<Modal panel-classes="bg-white" padding-classes="p-8">

<!-- After -->
<Modal :part-classes="{ panel: 'bg-white p-8' }">
```

In React, pass `partClasses={{ panel: 'bg-white p-8' }}` instead. The same goes for `putConfig`, where `modal.partClasses` and `slideover.partClasses` replace the `panelClasses` and `paddingClasses` of each type. On the server, replace the `panelClasses` and `paddingClasses` methods of `ModalConfig` with `partClass`:

```php
// Before
ModalConfig::make()->panelClasses('bg-white')->paddingClasses('p-8');

// After
ModalConfig::make()->partClass('panel', 'bg-white p-8');
```

Your classes no longer replace all default classes of the panel, only the ones they conflict with, so you may drop the token utilities you copied from the defaults. The `false` value that left out the default classes is gone. To remove a default, add a class that undoes it, such as `border-0` or `shadow-none`.

<a name="removed-exports"></a>
### Removed Exports

**Likelihood Of Impact: Low**

The `modalPropNames` and `dialogUtils` exports are gone, as is the React `useModalIndex` hook. To read a modal's position in the stack, use the `index` property of the [`useModal`](https://inertiaui.com/inertia-modal/docs/modal-props#accessing-props-using-usemodal) function. The dialog utilities live in the `@inertiaui/vanilla` package. Import the `CleanupFunction`, `FocusTrapOptions`, and `EscapeKeyOptions` types from that package as well, as Inertia Modal no longer re-exports them.

The Vue `ModalInstance` export is now only a type, as in React, so it no longer works as a value, such as in an `instanceof` check. Types that described the 3.x stack, such as `ModalResponseData`, `ModalStackContextValue`, and `LocalModal`, are gone.

<a name="es-modules-only"></a>
### ES Modules Only

**Likelihood Of Impact: Low**

The Vue and React packages now ship as ES modules only. Vite and other bundlers load them as before, but a `require` call or a `<script>` tag that loaded the UMD build no longer works.

<a name="the-appelement-option"></a>
### The `appElement` Option

**Likelihood Of Impact: Low**

The `appElement` configuration option is gone, as Inertia Modal now handles the page beneath the modal itself. The native dialog makes the rest of the page inert. With `useNativeDialog` set to `false`, Inertia Modal marks the elements outside the dialog as inert instead. Remove the option from your `putConfig` call.

<a name="non-modal-responses"></a>
### Non-Modal Responses

**Likelihood Of Impact: Low**

The server may redirect a modal request to a page that isn't a modal, such as the login page after the session expired. Inertia Modal 3.x opened that page as a modal. Inertia Modal 4.x renders it as a regular page instead, and the promise that `visitModal` returns rejects. A route that renders its page with `Inertia::render` instead of `Inertia::modal`, without a redirect, still opens as a modal. Error responses go through Inertia's own error handling.

<a name="modifier-clicks-on-modallink"></a>
### Modifier Clicks on `ModalLink`

**Likelihood Of Impact: Low**

Cmd-clicking or Ctrl-clicking a `ModalLink` now opens its URL in a new browser tab, like a regular link. The new tab loads the URL as a direct visit, so the modal opens there over its base page.

<a name="reload-callbacks"></a>
### Reload Callbacks

**Likelihood Of Impact: Low**

The `onSuccess` callback of a modal's `reload` method now receives the modal's props after the reload.

<a name="the-modal-class"></a>
### The `Modal` Class

**Likelihood Of Impact: Low**

`Inertia::modal` now accepts everything `Inertia::render` accepts, such as `Arrayable` props, a `ProvidesInertiaProperties` class, and an enum as the component name. As a result, the `getComponent` method of the `InertiaUI\Modal\Modal` class may return an enum, and the `getProps` method may return an `Arrayable` or `ProvidesInertiaProperties` instance. Code that only returns `Inertia::modal` from controllers needs no change.

<a name="dusk-macros"></a>
### Dusk Macros

**Likelihood Of Impact: Low**

The `InertiaUI\Modal\Testing\DuskModalMacros` class is gone. Remove your `Browser::mixin` call for it. To test that a route responds with a modal, you may use the new `assertModal` assertion, as described in [Testing](https://inertiaui.com/inertia-modal/docs/testing).

<a name="upgrade-0.6"></a>
## From < v0.6 to v0.6

* `componentProps` (in `modelContext` object) has been renamed to `props`.
* `modalProps` has been renamed to `config`.
