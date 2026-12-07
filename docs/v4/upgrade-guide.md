# Upgrade Guide

This guide covers upgrading from Inertia Modal 3.x to 4.x. Inertia Modal 4.x is the only supported version, so 3.x no longer receives bug fixes or security fixes.

Inertia Modal 4 is rebuilt on Inertia.js 3.11 and keeps the vocabulary of 3.x: `ModalLink`, `Modal`, `HeadlessModal`, `visitModal`, `useModal`, `Inertia::modal`, `baseRoute`, and `baseUrl` work as before. Most changes are about the app setup, the styling, and how modals behave on direct visits, in the browser history, and after form submissions.

## Upgrading To 4.0 From 3.x

#### High Impact Changes

- [Updating Dependencies](#updating-dependencies)
- [App Setup](#app-setup)
- [Tailwind and Styling](#tailwind-and-styling)
- [Closing Modals After Form Submissions](#closing-modals-after-form-submissions)

#### Medium Impact Changes

- [Default Widths, Animations, and Stacking](#default-widths-and-animations)
- [Redirecting Back From a Modal](#redirecting-back-from-a-modal)
- [Direct Visits to Modal URLs](#direct-visits-to-modal-urls)
- [The `useModalStack` Function](#programmatic-usage-in-react)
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

### Updating Dependencies

**Likelihood Of Impact: High**

Inertia Modal 4.x has new minimum requirements:

| Dependency | 3.x | 4.x |
|------------|-----|-----|
| PHP | 8.2+ | 8.3+ |
| Laravel | 12+ | 12 or 13 |
| Inertia Laravel | 3.0+ | 3.8+ |
| `@inertiajs/vue3` | 3.0+ | 3.11+ |
| `@inertiajs/react` | 3.0+ | 3.11+ |
| Vue | 3.4+ | 3.4+ |
| React | 19+ | 19+ |
| Tailwind CSS | 4+, or 3.x with headless mode | 4.3+ |

Update the Composer package:

```bash
composer require inertiaui/modal:^4.0.0
```

The Composer package ships the frontend packages, so a symlinked frontend package updates along with it. To update a frontend package you installed from npm instead, install the new version:

::: code-group

```bash [Vue]
npm install @inertiaui/modal-vue@^4.0.0
```

```bash [React]
npm install @inertiaui/modal-react@^4.0.0
```

:::

### App Setup

**Likelihood Of Impact: High**

Inertia Modal now hooks into your app through the `withApp` option of `createInertiaApp`, with the new `withModal` function. The `renderApp`, `withInertiaModal`, `initFromPageProps`, and `ModalStackProvider` exports are gone. `ModalRoot` no longer goes in a layout, so the React `setPageLayout` helper that set such a layout is gone as well.

In a Vue app, replace `withInertiaModal` with `withModal`:

```js
import { withInertiaModal } from '@inertiaui/modal-vue' // [!code --]
import { withModal } from '@inertiaui/modal-vue' // [!code ++]

createInertiaApp({
    withApp(app) { // [!code --]
        withInertiaModal(app) // [!code --]
    }, // [!code --]
    withApp: withModal, // [!code ++]
})
```

In a React app, remove the `ModalStackProvider` and the layout that rendered `ModalRoot`:

```jsx
import { ModalRoot, ModalStackProvider } from '@inertiaui/modal-react' // [!code --]
import { withModal } from '@inertiaui/modal-react' // [!code ++]

function ModalLayout({ children }) { // [!code --]
    return <>{children}<ModalRoot /></> // [!code --]
} // [!code --]

createInertiaApp({
    withApp(app) { // [!code --]
        return <ModalStackProvider>{app}</ModalStackProvider> // [!code --]
    }, // [!code --]
    layout: () => ModalLayout, // [!code --]
    withApp: withModal, // [!code ++]
})
```

Apps that call `renderApp` or render `ModalRoot` in their own `setup` function may switch to `withApp: withModal` as well. To keep the `setup` function, wrap the app in `ModalRoot` instead, as described in [Custom App Mounting](/custom-app-mounting). See [Inertia.js Configuration](/installation#inertia-js-configuration) to combine `withModal` with an existing `withApp` function.

### Tailwind and Styling

**Likelihood Of Impact: High**

Inertia Modal 4.x requires Tailwind CSS 4.3 or later, and ships a theme that you import in your application CSS, after Tailwind itself. The theme tells Tailwind where to find the package's classes, so remove the `@source` line or the `content` path you added for 3.x:

::: code-group

```css [Vue]
@import 'tailwindcss';
@import '@inertiaui/modal-vue/theme.css';
```

```css [React]
@import 'tailwindcss';
@import '@inertiaui/modal-react/theme.css';
```

:::

Modals and slideovers now look like the Dialog and Sheet of the Laravel starter kits, with a dark mode that follows your app's `dark` variant. Apps built on a starter kit should also import `shadcn.css`, so the modals use the kit's colors and radius.

Styles you wrote for 3.x may need an update. The colors, radius, shadow, padding, and widths now come from `--*-iui-modal-*` tokens, which you may override in your CSS. The `im-*` class names of 3.x remain. All modals now share one `im-backdrop` element, also with the native dialog, whose own `::backdrop` stays transparent. To change the backdrop, set the `--color-iui-modal-backdrop` token instead of styling `dialog.im-dialog::backdrop`. See [Styling](/styling) for the tokens and the class names you may target.

### Closing Modals After Form Submissions

**Likelihood Of Impact: High**

In 3.x, a form in a modal that redirected back to the page beneath the modals closed every modal. In 4.x, a visit that lands back on that page keeps the modals open, so a redirect with validation errors shows the errors in the modal. A visit to any other page still closes the modals.

To close the modal after a successful submission, add `closeModal` to the redirect:

```php
return back(); // [!code --]
return back()->closeModal(); // [!code ++]
```

The `closeModal` method closes the top modal. To close every modal, pass `all: true`:

```php
return back()->closeModal(all: true);
```

It may also close several modals with `levels`, and hand a `result` back to the code that opened them, as described in [Closing From the Server](/close-modal#closing-from-the-server).

Nested modals no longer need Axios for their forms. A form in a nested modal may submit with Inertia's `useForm` or router, and `closeModal` closes only that modal. See [Closing From the Server](/close-modal#closing-from-the-server) for more. For an endpoint that returns JSON, submit with Inertia's `useHttp` and close the modal with [`closeOnSuccess`](/close-modal#closing-from-the-form).

### Default Widths, Animations, and Stacking {#default-widths-and-animations}

**Likelihood Of Impact: Medium**

The default `maxWidth` of modals changed from `2xl` to `lg`, and the default `maxWidth` of slideovers changed from `md` to `sm`. To keep the 3.x widths, set them in your app's configuration:

```js
putConfig('modal.maxWidth', '2xl')
putConfig('slideover.maxWidth', 'md')
```

A modal fades in and scales up from 95% over 200 ms, like the Dialog of the starter kits, while its backdrop fades over 150 ms. A slideover slides in over 300 ms and out over 200 ms, quicker than the Sheet of the starter kits. You may change the durations and easing with the [animation variables](/styling#animations) of the theme. Modals sit at a z-index of 50.

A modal that the `Esc` key or an outside click doesn't close, such as one with `closeExplicitly`, now pulses its panel briefly. To turn the pulse off, see [Styling the Pulse](/close-modal#styling-the-pulse), or remove its animation:

```css
:is(.im-modal-content, .im-slideover-content)[data-close-prevented] {
    animation: none;
}
```

The modals beneath the top one no longer blur. They cascade instead: they shrink and move up, so their top edge shows above the modal in front. To keep the blur, set the [`stack`](/configuration#stack) option:

```js
putConfig('stack', 'blur')
```

Slideovers now stay within the screen and scroll their content inside, so a [header and footer](/modal-layout#header-and-footer) stay in view. To let the screen scroll the whole slideover again, set the [`scroll`](/configuration#scroll) option:

```js
putConfig('slideover.scroll', 'outside')
```

### Redirecting Back From a Modal

**Likelihood Of Impact: Medium**

Inertia Modal 3.x replaced Laravel's redirector so that `back()` returned to the page beneath the modals. Inertia Modal 4.x instead points the previous URL of requests made while modals are open to that page. Laravel's own `back()` and validation redirects then return there, without a custom redirector.

As a result, the `back_from_modal` helper, the `InertiaUI\Modal\Redirector` class, and the `config/inertiaui-modal.php` configuration file with its `bind_extended_redirector` option are gone. Replace each call to the helper with `back()`, and remove its `use function InertiaUI\Modal\back_from_modal;` import:

```php
return back_from_modal(); // [!code --]
return back(); // [!code ++]
```

You may delete `config/inertiaui-modal.php` from your app if you published it.

### Direct Visits to Modal URLs

**Likelihood Of Impact: Medium**

On a direct visit to a modal URL, Inertia Modal 3.x rendered the base route on the server in a subrequest and sent both pages in one response. Inertia Modal 4.x returns the modal as a regular Inertia page. The browser renders it at once over a skeleton, then loads the base URL beneath it with a regular Inertia visit, so the base route runs in its own request with all of its middleware.

The `Modal::beforeBaseRerender` and `Modal::excludeMiddlewareOnBaseUrl` methods were only needed for the subrequest, and are gone. Remove any calls to them from your service providers.

The Referer header now counts as the base URL only on Inertia requests from the same origin. A direct visit, such as a refresh, a bookmark, or a link from another site, uses the URL from `baseRoute` or `baseUrl`. See [Direct Visits](/base-route-url#direct-visits) to customize the skeleton.

### The `useModalStack` Function {#programmatic-usage-in-react}

**Likelihood Of Impact: Medium**

The `useModalStack` function now returns the same members in Vue and React: the `stack` of open modals, `visitModal`, `prefetch`, `flushPrefetchedModals`, and `closeAll`. The other members of the 3.x stack, such as `push`, `visit`, and `reset`, are gone. Use `visitModal` to open a modal, and the length of `stack` to count the modals. In Vue, `stack` is a computed ref, so read `stack.value` in your script. See [The Modal Stack](/programmatic-usage#the-modal-stack) for more.

In React, the `useModalStack` hook no longer needs a `ModalStackProvider`. You may also import `visitModal` from the package directly, like in Vue:

```jsx
import { visitModal } from '@inertiaui/modal-react'

export default function UserIndex() {
    return <button onClick={() => visitModal('/users/create')}>Create User</button>
}
```

### Part Classes {#panel-and-padding-classes}

**Likelihood Of Impact: Medium**

The `panelClasses` and `paddingClasses` options are replaced by `partClasses`, which sets the classes of each [part](/styling#part-classes) of a modal. Move the classes of both options to the `panel` part:

::: code-group

```vue [Vue]
<Modal panel-classes="bg-white" padding-classes="p-8"> <!-- [!code --] -->
<Modal :part-classes="{ panel: 'bg-white p-8' }"> <!-- [!code ++] -->
```

```jsx [React]
<Modal panelClasses="bg-white" paddingClasses="p-8"> {/* [!code --] */}
<Modal partClasses={{ panel: 'bg-white p-8' }}> {/* [!code ++] */}
```

:::

The same goes for `putConfig`, where `modal.partClasses` and `slideover.partClasses` replace the `panelClasses` and `paddingClasses` of each type. On the server, replace the `panelClasses` and `paddingClasses` methods of `ModalConfig` with `partClass`:

```php
ModalConfig::make()->panelClasses('bg-white')->paddingClasses('p-8'); // [!code --]
ModalConfig::make()->partClass('panel', 'bg-white p-8'); // [!code ++]
```

Your classes no longer replace all default classes of the panel, only the ones they conflict with, so you may drop the token utilities you copied from the defaults. The `false` value that left out the default classes is gone. To remove a default, add a class that undoes it, such as `border-0` or `shadow-none`.

### Removed Exports

**Likelihood Of Impact: Low**

The `modalPropNames` and `dialogUtils` exports are gone, as is the React `useModalIndex` hook. To read a modal's position in the stack, use the `index` property of the [`useModal`](/modal-props#accessing-props-using-usemodal) function. The dialog utilities live in the `@inertiaui/vanilla` package. Import the `CleanupFunction`, `FocusTrapOptions`, and `EscapeKeyOptions` types from that package as well, as Inertia Modal no longer re-exports them.

The Vue `ModalInstance` export is now only a type, as in React, so it no longer works as a value, such as in an `instanceof` check. Types that described the 3.x stack, such as `ModalResponseData`, `ModalStackContextValue`, and `LocalModal`, are gone.

### ES Modules Only

**Likelihood Of Impact: Low**

The Vue and React packages now ship as ES modules only. Vite and other bundlers load them as before, but a `require` call or a `<script>` tag that loaded the UMD build no longer works.

### The `appElement` Option

**Likelihood Of Impact: Low**

The `appElement` configuration option is gone, as Inertia Modal now handles the page beneath the modal itself. The native dialog makes the rest of the page inert. With `useNativeDialog` set to `false`, Inertia Modal marks the elements outside the dialog as inert instead. Remove the option from your `putConfig` call.

### Non-Modal Responses

**Likelihood Of Impact: Low**

The server may redirect a modal request to a page that isn't a modal, such as the login page after the session expired. Inertia Modal 3.x opened that page as a modal. Inertia Modal 4.x renders it as a regular page instead, and the promise that `visitModal` returns rejects. A route that renders its page with `Inertia::render` instead of `Inertia::modal`, without a redirect, still opens as a modal. Error responses go through Inertia's own error handling.

### Modifier Clicks on `ModalLink`

**Likelihood Of Impact: Low**

Cmd-clicking or Ctrl-clicking a `ModalLink` now opens its URL in a new browser tab, like a regular link. The new tab loads the URL as a [direct visit](/base-route-url#direct-visits), so the modal opens there over its base page.

### Reload Callbacks

**Likelihood Of Impact: Low**

The `onSuccess` callback of a modal's `reload` method now receives the modal's props after the reload.

### The `Modal` Class

**Likelihood Of Impact: Low**

`Inertia::modal` now accepts everything `Inertia::render` accepts, such as `Arrayable` props, a `ProvidesInertiaProperties` class, and an enum as the component name. As a result, the `getComponent` method of the `InertiaUI\Modal\Modal` class may return an enum, and the `getProps` method may return an `Arrayable` or `ProvidesInertiaProperties` instance. Code that only returns `Inertia::modal` from controllers needs no change.

### Dusk Macros

**Likelihood Of Impact: Low**

The `InertiaUI\Modal\Testing\DuskModalMacros` class is gone. Remove your `Browser::mixin` call for it. To test that a route responds with a modal, you may use the new `assertModal` assertion, as described in [Testing](/testing).
