# Inertia Modal Reference

The full reference for `inertiaui/modal` 4. The documentation lives at https://inertiaui.com/inertia-modal/docs/introduction.

Contents: Requirements, Installation, App Setup, Styling, Backend, Components, Programmatic Usage, Local Modals, Navigation and History, Direct Visits, Closing Modals, Nested Modals, Event Bus, Reloading Props, Configuration, Testing.

## Requirements

- PHP 8.3+, Laravel 12 or 13, and Inertia Laravel 3.8+.
- `@inertiajs/vue3` or `@inertiajs/react` 3.11+, with Vue 3.5+ or React 19+.
- Tailwind CSS 4.3+.
- The Vue and React packages ship as ES modules only.
- The React package works with the React Compiler, which the Laravel React starter kit turns on.

## Installation

Install the Composer package, then link the frontend package from `vendor`, so it stays in sync with the backend:

```bash
composer require inertiaui/modal:^4.0.0

npm install vendor/inertiaui/modal/vue      # Vue
npm install vendor/inertiaui/modal/react    # React
pnpm add file:vendor/inertiaui/modal/vue    # pnpm needs the file: protocol
```

Alternatively, install `@inertiaui/modal-vue@^4.0.0` or `@inertiaui/modal-react@^4.0.0` from npm and keep its version in step with the Composer package.

## App Setup

Pass `withModal` to the `withApp` option of `createInertiaApp`. It also covers SSR, as `withApp` runs on the server:

```js
import { createInertiaApp } from '@inertiajs/vue3'
import { withModal } from '@inertiaui/modal-vue'

createInertiaApp({
    withApp: withModal,
})
```

```jsx
import { createInertiaApp } from '@inertiajs/react'
import { withModal } from '@inertiaui/modal-react'

createInertiaApp({
    withApp: withModal,
})
```

To combine it with an existing `withApp` function, call `withModal` from it:

```js
// Vue
createInertiaApp({
    withApp(app, options) {
        app.use(i18n)
        withModal(app, options)
    },
})
```

```jsx
// React: withModal finds Inertia's App inside providers and StrictMode
createInertiaApp({
    withApp(app) {
        return withModal(<ThemeProvider>{app}</ThemeProvider>)
    },
})
```

With a custom `setup` function, wrap Inertia's `App` in `ModalRoot` instead. The `App` may sit inside providers, in React's children or in the default slot of a Vue provider. React needs no provider of its own, so `useModal` and `useModalStack` work in any component. `ModalRoot` throws when it finds no `App`:

```js
// Vue
import { ModalRoot } from '@inertiaui/modal-vue'

createInertiaApp({
    setup({ el, App, props, plugin }) {
        createApp({ render: () => h(ModalRoot, () => h(App, props)) })
            .use(plugin)
            .mount(el)
    },
})
```

```jsx
// React
import { ModalRoot } from '@inertiaui/modal-react'

createInertiaApp({
    setup({ el, App, props }) {
        createRoot(el).render(
            <ModalRoot>
                <App {...props} />
            </ModalRoot>
        )
    },
})
```

Never add a layout that renders `ModalRoot`, a `ModalStackProvider`, or a `renderApp` call. They belonged to 3.x.

Modals render next to the pages, inside Inertia's app. Providers and Vue plugins around the app reach the modals, while providers in a persistent layout don't.

## Styling

Import the theme after Tailwind. Apps on a Laravel starter kit also import `shadcn.css`, so the modals use the kit's colors and radius. No `@source` line is needed:

```css
@import 'tailwindcss';
@import '@inertiaui/modal-vue/theme.css';   /* or @inertiaui/modal-react */
@import '@inertiaui/modal-vue/shadcn.css';  /* starter kit apps only */
```

Modals look like the starter kits' shadcn/ui Dialog, and slideovers like the Sheet. Dark mode follows the app's `dark` variant. Customize the look with these tokens:

- Colors: `--color-iui-modal-surface`, `-foreground`, `-muted-foreground` (the description), `-border`, `-backdrop`, `-close`, `-close-hover`, `-ring`, `-ring-offset`, and `-destructive` (the red button of `confirm` and `alert`), each with the `--color-iui-modal-` prefix.
- `--radius-iui-modal` and `--shadow-iui-modal`.
- `--spacing-iui-modal-padding` for modals and `--spacing-iui-modal-slideover-padding` for slideovers.
- `--container-iui-modal-sm` through `--container-iui-modal-7xl`, and `--container-iui-modal-full` (`100%`), the widths of the `maxWidth` values. Redefining a token changes what that value means for every modal.
- `--iui-modal-slideover-max-height` (`80vh`), the tallest a top or bottom slideover gets before its body scrolls.
- `--iui-modal-sheet-max-height` (`85dvh`), the tallest a bottom sheet (`sheetBelow`) gets before its body scrolls.
- Motion: `--iui-modal-duration` (`200ms`) and `--iui-modal-easing` (`ease`) for modals, `--iui-modal-slideover-duration-in` (`300ms`), `--iui-modal-slideover-duration-out` (`200ms`), and `--iui-modal-slideover-easing` (`cubic-bezier(0.32, 0.72, 0, 1)`) for slideovers, and `--iui-modal-backdrop-duration` (`150ms`). The dialog reads them from the panel when it opens or closes, so they also work on a wrapper or in the `panel` part classes of one modal, such as `[--iui-modal-duration:300ms]`. Users who prefer reduced motion get no animations.

```css
:root {
    --color-iui-modal-backdrop: rgb(0 0 0 / 0.6);
    --radius-iui-modal: 1rem;
    --container-iui-modal-xl: 40rem;
}
```

All modals share one `.im-backdrop` element, colored by `--color-iui-modal-backdrop`. The native dialog's own `::backdrop` stays transparent, so don't style it. Other class names: `.im-dialog` with `.im-modal-dialog` or `.im-slideover-dialog`, then `.im-{type}-container`, `.im-{type}-positioner`, `.im-{type}-wrapper`, and the panel `.im-{type}-content`, where `{type}` is `modal` or `slideover`. Inside the panel, `.im-{type}-header`, `.im-{type}-title`, `.im-{type}-description`, `.im-{type}-body`, and `.im-{type}-footer` render once the modal has a header, footer, or inside scroll. The close button is `.im-close-button`, the grab handle of a bottom sheet `.im-sheet-handle`, the popover container `.im-modal-portal`, and the default skeleton `.im-skeleton`. The buttons of the `confirm` and `alert` dialog are `.im-alert-dialog-action` and `.im-alert-dialog-cancel`. The dialog has `data-inertiaui-modal-id` and `data-inertiaui-modal-index`, `aria-labelledby` and `aria-describedby` while a title or description renders, and a `role` on the div dialog or for `alertdialog`. The panel has `data-position`, `data-inertiaui-modal-entered`, `data-state` (`open`, or `closed` while it leaves, which the backdrop has too), `data-stack` with its stack style, `data-stack-depth` while other modals are open on top of it, `data-sheet` while it shows as a bottom sheet (with `data-position` set to `bottom`), `data-swiping` while the user swipes it, and `data-close-prevented` while it pulses because the Esc key, an outside click, or a swipe didn't close it. The theme pulses it with a keyframe animation of `transform`, and not for reduced motion. A custom style of `[data-close-prevented]` needs an animation, as the attribute goes once the panel's animations finish. While a blocking modal is open, the `<html>` element has `data-inertiaui-modal-open`, such as for `html[data-inertiaui-modal-open] #chat-widget { display: none }`. It stays while a nested modal closes, goes once the last one closes, and non-blocking modals don't set it. While a blocking modal locks scrolling and removes a classic scrollbar, the backdrop covers the whole window and the page keeps its width, and `<html>` has `--iui-scroll-lock-gap` with the scrollbar's width. Fixed elements that span the window or sit at its right edge add it to stay in place, such as `right: calc(1rem + var(--iui-scroll-lock-gap, 0px))`. The panel also gets the `--iui-modal-stack-depth` and `--iui-modal-stack-offset` variables, for custom stack styles in CSS.

Prefer tokens to restyle every modal. For the parts of one modal, pass `partClasses`, a map of classes by part: `panel`, `header`, `title`, `description`, `body`, `footer`, `closeButton`, and `sheetHandle`. They work on `ModalLink`, `Modal`, `HeadlessModal`, the `config` of `visitModal`, and `putConfig('modal.partClasses', ...)` or `putConfig('slideover.partClasses', ...)`. Classes replace only the default utilities they conflict with (tailwind-merge, which knows the `iui-modal` tokens), so `{ panel: 'p-8' }` keeps the background, border, and radius. The maps merge by part: the link or visit wins over the component, which wins over the config, and `null` brings back a part's default classes. The `header`, `title`, `description`, and `footer` parts also style `ModalHeader`, `ModalTitle`, `ModalDescription`, and `ModalFooter`, and a `class` on those components wins over the part classes. There are no `panelClasses` or `paddingClasses` options.

## Backend

### Rendering a Modal

Return `Inertia::modal()` instead of `Inertia::render()`. It accepts everything `Inertia::render()` accepts, such as `Arrayable` props, a `ProvidesInertiaProperties` class, and an enum as the component name:

```php
use App\Models\Role;
use Inertia\Inertia;

// $user is the User model of the route...

return Inertia::modal('Users/Edit', [
    'roles' => Role::pluck('name', 'id'),
    'user' => $user,
])->baseRoute('users.index');
```

- `baseRoute($name, $parameters = [], $absolute = true)` sets the page beneath the modal on a direct visit, such as a refresh, a bookmark, or a link from another site.
- `baseUrl('/users')` does the same with a URL.
- `replace()` makes the modal replace the top modal instead of stacking on it, also when a form redirects to this route.

The base URL is chosen in this order: the page the modal opens from, or the page beneath the open modals; for a visit made by Inertia's router, such as a redirect, the page the visit came from; then `baseRoute` or `baseUrl`. The Referer header only counts on Inertia requests from the same origin. A base URL that points to the modal itself is skipped.

### Closing From the Server

A redirect back to the page beneath the modals keeps the modals open, so validation errors show in the modal. Close the modal on success with `closeModal()`:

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

- `closeModal()` closes the top modal, so a parent modal stays open. `closeModal(levels: 2)` closes the top two, and `closeModal(all: true)` closes every modal.
- `closeModal(result: ['id' => $role->id])` hands a value to the opener of the lowest modal that closes, through its `close` event and `closed` promise. The modals above it close without one. An `Arrayable` becomes an array, and `null` means no result.
- The full signature is `closeModal(bool $all = false, int $levels = 1, mixed $result = null)`. `levels` below 1 throws an `InvalidArgumentException`.
- `Inertia::closeModal()` takes the same arguments, from code that doesn't build the redirect, such as an action class.
- Both send the instruction as Inertia flash data, so it arrives with the next Inertia page response. A redirect may still chain `with()` to flash a message.
- A visit to any other page than the one beneath the modals closes every modal without `closeModal()`.

### Redirecting Back

Requests made while modals are open carry the URL of the page beneath them, and Inertia Modal uses it as the previous URL. Laravel's own `back()` and validation redirects therefore return to that page. There is no `back_from_modal()` helper, custom redirector, or config file.

### Deferred, Optional, and Scroll Props

Use Inertia's own prop types in `Inertia::modal()`. They load from the modal's URL:

```php
use Inertia\Inertia;

// $team is the Team model of the route...

return Inertia::modal('Teams/Show', [
    'team' => $team,
    'projects' => Inertia::defer(fn () => $team->projects),
    'members' => Inertia::optional(fn () => $team->members),
    'invites' => Inertia::scroll(fn () => $team->invites()->paginate(20)),
]);
```

Use `Inertia::optional()` for lazy props. `Inertia::lazy()` belonged to older Inertia versions.

### Building Options on the Server

`ModalVisit` and `ModalConfig` build the options of `visitModal()` in PHP, such as for a prop that a page passes to `visitModal()`. Options left unset arrive as `null` and keep their defaults:

```php
use App\Models\User;
use Inertia\Inertia;
use InertiaUI\Modal\ModalConfig;
use InertiaUI\Modal\ModalVisit;

return Inertia::render('Users/Index', [
    'users' => User::paginate(),
    'editModal' => ModalVisit::make()
        ->navigate()
        ->config(
            ModalConfig::make()
                ->slideover()
                ->maxWidth('xl')
        ),
]);
```

- `ModalVisit` methods: `method`, `navigate`, `replace`, `instant` (open at once with a loading panel), `progress(bool $show = true, ?int $delay = null)`, `data`, `headers`, `config` (a `ModalConfig` or a closure that receives one), and `queryStringArrayFormat`.
- `ModalConfig` methods: `modal`, `slideover`, `closeButton`, `closeExplicitly`, `closeOnClickOutside`, `closeOnEscape`, `blocking`, `fullscreen`, `initialFocus` and `finalFocus` with a CSS selector, `maxWidth` (`sm` to `7xl` or `full`, anything else throws), `fullscreenBelow` and `sheetBelow` (`sm` to `2xl` or `false`, any other breakpoint throws), `swipeToClose`, `reloadOnClose` with a boolean or the `only` or `except` named argument, `position` with a `ModalPosition` enum or the `top`, `center`, `bottom`, `left`, and `right` shortcuts (slideovers take all but `center`), `partClass` with a part and its classes (a string, a list, or `null` to remove them) and `partClasses` with an array of them by part, `stack`, `role` with a `ModalRole` enum (`Dialog` or `AlertDialog`), and `scroll` with a `ModalScroll` enum (`Outside` or `Inside`).

## Components

Import everything from `@inertiaui/modal-vue` or `@inertiaui/modal-react`: `ModalLink`, `Modal`, `HeadlessModal`, `ModalTitle`, `ModalDescription`, `ModalHeader`, `ModalFooter`, `Deferred`, `WhenVisible`, `InfiniteScroll`, `useModal`, `useModalStack`, `visitModal`, `prefetch`, `flushPrefetchedModals`, `putConfig`, `getConfig`, `resetConfig`, `withModal`, and `ModalRoot`. Types include `ModalInstance`, `ModalConfig`, `ModalTypeConfig`, `VisitOptions`, `ReloadOptions`, `BeforeCloseEvent`, and `CloseReason`, plus `HeadlessModalSlotProps` and `ModalContext` in Vue, or `HeadlessModalRenderProps`, `ModalContext`, and `StyledModalProps` in React. `ModalInstance` is a type only.

An app that renders every modal with its own UI on `HeadlessModal` may import from `@inertiaui/modal-vue/headless` or `@inertiaui/modal-react/headless` instead, in its app setup and its components alike. It exports the same, minus `Modal`, `ModalHeader`, `ModalTitle`, `ModalDescription`, and `ModalFooter`, and bundles no styled markup, built-in alert dialog, loading panel, or tailwind-merge, so the app needs no `theme.css`. Both entries share one modal stack, but any import from the main entry brings the styled components back. Its `withModal` and `ModalRoot` differ from the main entry's: `confirm`, `alert`, the `confirm` prop of `ModalLink`, and guards ask with the browser's own dialog until `alertDialog` is set; an instant modal opens once its page arrives until `loading` is set; the Vue `loading` slot of `ModalRoot` is the loading panel itself, with a `HeadlessModal` at its root; the default skeleton is an unstyled `<div class="im-skeleton">`; and no backdrop renders.

### `ModalLink`

Works like Inertia's `Link`, but opens the URL in a modal. It renders an `<a>` by default:

```vue
<ModalLink href="/users/create" navigate :prefetch="['hover', 'click']" #default="{ loading }">
    {{ loading ? 'Loading...' : 'Create User' }}
</ModalLink>
```

```jsx
<ModalLink href="/users/create" navigate prefetch={['hover', 'click']}>
    {({ loading }) => <span>{loading ? 'Loading...' : 'Create User'}</span>}
</ModalLink>
```

- Request props: `method` (default `get`), `data`, `headers`, and `queryStringArrayFormat` (`brackets` or `indices`).
- Behavior props: `navigate`, `replace`, `instant`, `progress` (`{ delay }` in milliseconds, or `false`), `beforeClose`, `confirm`, and `as` for another element or component.
- `confirm` asks with the [`confirm` function](#confirm-and-alert) before the modal opens, as a title string or an options object. When the user cancels, the link sends no request and the modal stays closed.
- `instant` opens the modal on click with a loading panel, in the link's config, and shows the page in the same modal once it arrives. It closes the modal when the request fails (reason `error`) or the server responds with a page that isn't a modal. The page's own `Modal` props aren't known while loading, so put `maxWidth` and `slideover` on the link.
- Prefetch props: `prefetch` (`true` for `hover`, `hover` after 75 ms, `click` on mousedown, `mount`, or an array), `cacheFor` (default 30 seconds, in milliseconds, a duration such as `'1m'`, or a `[stale, expire]` pair), and `cacheTags`.
- Every [configuration](#configuration) prop, such as `slideover` or `maxWidth`. Props on `ModalLink` win over props on `Modal`, which win over the defaults.
- Events: `start`, `success`, `error` (also when the server redirects to a non-modal page), `after-enter` (once the enter animation finished), `close`, `close-prevented`, `after-leave`, `focus`, `blur`, `prefetching`, and `prefetched`. `close` receives `{ reason, result }`, with the result the modal closed with. Other listeners, such as `@user-created` in Vue or `onUserCreated` in React, receive the events the modal emits.
- A click with a modifier key or the middle button opens the URL in a new tab, like a regular link. The new tab loads it as a direct visit. A `ModalLink` rendered as a button always opens the modal.
- An `href` of `#name` opens a [local modal](#local-modals).

### `Modal`

Wraps the content of a modal page component. Add `slideover` for a slideover. Its slot props in Vue, and render function props in React, hold the modal's own props, under `props` and each by name, plus `close`, `resolve`, `loading`, `reload`, `emit`, `getParentModal`, `getChildModal`, `setOpen`, `afterEnter`, `afterLeave`, `id`, `index`, `isOpen`, `onTopOfStack`, `shouldRender`, `config`, `titleId`, `descriptionId`, and `modalContext`, the same object `useModal()` returns. A modal prop with the same name as one of these, such as `id`, is only in `props`:

```vue
<Modal v-slot="{ close, reload }">
    <button type="button" @click="close">Cancel</button>
</Modal>
```

```jsx
<Modal>
    {({ close, reload }) => <button type="button" onClick={close}>Cancel</button>}
</Modal>
```

- Events: `success`, `after-enter`, `close` (with `{ reason, result }`), `close-prevented`, `focus`, `blur`, and `after-leave`, as `onSuccess` and so on in React. Other listeners receive the events the modal emits.
- A ref on `Modal` has the same methods and state, such as `modalRef.value.close()` in Vue or `modalRef.current.close()` in React.
- `Modal` also takes every [configuration](#configuration) prop.
- `title` and `description` props render a header with the title and description, and the dialog's `aria-labelledby` and `aria-describedby` point to them. For your own markup, use `<ModalTitle>` (an `h2`) and `<ModalDescription>` (a `p`) anywhere in the modal instead. One of each per modal.
- `role="alertdialog"` for confirmations and other urgent messages. Give an alert dialog a title and description.
- For a long form, set `scroll="inside"` and pass the header and footer separately: the `header` and `footer` slots in Vue, which receive the slot props, or the `header` and `footer` props in React, which take an element or a function of the render props. The modal stays within the screen and only the body scrolls, so the footer's buttons stay in view. Slideovers scroll inside by default. A submit button in the footer sits outside the form, so give the form an `id` and the button `form="that-id"`:

```vue
<Modal scroll="inside" title="Edit profile">
    <form id="profile-form" @submit.prevent="submit"><!-- many fields --></form>

    <template #footer="{ close }">
        <button type="button" @click="close">Cancel</button>
        <button type="submit" form="profile-form">Save</button>
    </template>
</Modal>
```

```jsx
<Modal
    scroll="inside"
    title="Edit profile"
    footer={({ close }) => (
        <>
            <button type="button" onClick={close}>Cancel</button>
            <button type="submit" form="profile-form">Save</button>
        </>
    )}
>
    <form id="profile-form" onSubmit={submit}>{/* many fields */}</form>
</Modal>
```

- `ModalHeader` and `ModalFooter` render the look of the header and footer anywhere in the default slot, but scroll along with the body.
- `putConfig('closeLabel', '...')` translates the close button's screen reader text.

### `HeadlessModal`

Has the same props, slot props, events, and ref as `Modal`, but renders no dialog. A custom UI renders the dialog and backdrop, moves focus, locks scrolling, and handles the Esc key and outside clicks itself, only while `onTopOfStack` is true and as far as `config.closeExplicitly`, `config.closeOnEscape`, and `config.closeOnClickOutside` allow. Pass the reason to `close`, such as `close('escape')`. Call `afterEnter` once the enter transition finished, or the `after-enter` event never fires. To tell listeners that it kept the modal open, it may call `emit('close-prevented', { reason, preventedBy })`. It focuses `config.initialFocus` and `config.finalFocus` itself, a selector, an element, or `null`. `HeadlessModal` sets the `data-inertiaui-modal-open` attribute on its own. Once `isOpen` turns `false`, play the leave transition, then call `afterLeave` to remove the modal from the stack. Set the dialog's `role` from `config.role`, and its `aria-labelledby` and `aria-describedby` to the `titleId` and `descriptionId` slot props. `ModalTitle` and `ModalDescription` render with those ids.

### `useModal`

Returns the modal from any component rendered inside a modal, including local modals, and `null` outside a modal. The component that declares a local `<Modal name>` sits outside it, so use the slot props or a ref there. In React, it returns a new object whenever the modal changes, such as after a reload or once it starts closing, and the component re-renders. An effect with `modal` in its dependencies therefore runs again after every reload, so an effect that calls `modal.reload()` must depend on `modal.id` instead, or it loops. Compare modals by `id`, not by identity.

In Vue, `props`, `config`, `index`, `isOpen`, `onTopOfStack`, `shouldRender`, `loading`, and `portalContainer` are computed refs. Read `.value` in script, such as `modal.isOpen.value`. Templates unwrap only refs you destructured, such as `const { props } = useModal()`. The `id`, `name`, `titleId`, and `descriptionId` are plain values, and `instance` holds the modal instance that `visitModal` resolves to.

- State: `id`, `name`, `titleId`, `descriptionId`, `props`, `config`, `index`, `isOpen`, `onTopOfStack`, `shouldRender`, `loading` (an instant modal waiting for its page), `portalContainer`, and `closed`, a promise for `{ reason, result }` once the modal closes.
- Methods: `close(reason?, { result, force, immediate }?)`, which resolves to `false` when a before-close callback kept the modal open; `resolve(result)`, which closes with a result for the opener; `closeOnSuccess(options?)`, which returns the options for a `useForm`, router, or `useHttp` submit that close the modal once it succeeds, passing the other options on, with an optional `result` value or a function of what `onSuccess` receives, and without asking guards; `guard(isDirty, message?)`, which protects unsaved changes and returns a function that removes the guard; `onBeforeClose(callback)`, which returns a function that removes the callback; `emit`, `on`, `off`, `reload`, `poll`, `getParentModal`, and `getChildModal`.

Inside a modal, Inertia's `usePage()`, and `$page` in Vue templates, return the page beneath the modals. Read the modal's props from the component's props or `useModal().props`.

A popover, dropdown, or select that renders into `body` ends up behind the native dialog. Render it into `portalContainer`, which is also excluded from outside-click detection:

```jsx
import { useModal } from '@inertiaui/modal-react'
import * as Popover from '@radix-ui/react-popover'

export default function RoleSelect() {
    const modal = useModal()

    return (
        <Popover.Root>
            <Popover.Trigger>Choose a role</Popover.Trigger>
            <Popover.Portal container={modal?.portalContainer}>
                <Popover.Content>{/* ... */}</Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    )
}
```

In Vue with Reka UI, use `<PopoverPortal :to="modal?.portalContainer.value ?? 'body'">`, as `portalContainer` is a computed ref.

Clicks inside any element with the `data-inertiaui-portal` attribute don't count as outside clicks either. Put it on the element that a toast library or third-party popover renders into outside the panel, so clicking a toast doesn't close the modal.

### `Deferred`, `WhenVisible`, and `InfiniteScroll`

Import these from the modal package, not from Inertia, in components that render inside a modal. Inertia's own components read the page beneath the modals. They take the same props and slots as Inertia's, load from the modal's URL, and fall back to Inertia's own outside a modal. `InfiniteScroll` never updates the URL in a modal.

```vue
<script setup>
import { Deferred, Modal } from '@inertiaui/modal-vue'

defineProps({ invoice: Object, lines: Array })
</script>

<template>
    <Modal>
        <Deferred data="lines">
            <template #fallback>Loading...</template>
            <InvoiceLines :lines="lines" />
        </Deferred>
    </Modal>
</template>
```

## Programmatic Usage

Import `visitModal` from the package in both Vue and React. It runs in the browser only, so call it from an event handler or an effect. It returns a promise for the modal instance, which rejects when the response isn't a modal. It also opens a component, without a route, as described below:

```js
import { visitModal } from '@inertiaui/modal-vue' // or '@inertiaui/modal-react'

const modal = await visitModal('/users/create', {
    method: 'get',
    data: {},
    headers: {},
    queryStringArrayFormat: 'brackets',
    navigate: true,
    replace: false,
    instant: false,            // open at once with a loading panel
    progress: { delay: 250 },
    config: { slideover: true, maxWidth: 'xl' },
    props: {},                 // local modals and component modals only
    listeners: { userCreated: (user) => {} },
    beforeClose: ({ reason, cancelable, cancel }) => {},
    onStart: () => {},
    onSuccess: () => {},
    onError: (error) => {},
    onAfterEnter: () => {},     // once the enter animation finished
    onClose: ({ reason, result }) => {},
    onAfterLeave: () => {},
    onClosePrevented: ({ reason, preventedBy }) => {},
})

const { reason, result } = await modal.closed
```

- `modal.closed` resolves once the modal really closes, after the before-close callbacks let it, with the `reason` and the `result` from `resolve(value)`, `close(reason, { result })`, or the server's `closeModal(result: ...)`. The modals stacked on it close first, without a result.
- `visitModal(Component, { props, config, replace, listeners, beforeClose, onClose })` opens a component whose root is a `Modal` or `HeadlessModal`, from anywhere, such as a store, a composable, or a toast action. It needs no route and no `Modal` on the page, renders inside Inertia's app, stacks, replaces, closes, and returns results like any modal:

```js
import ConfirmDelete from './ConfirmDelete.vue' // its root is <Modal>, its slot calls resolve(true)

const modal = await visitModal(ConfirmDelete, { props: { name: user.name } })
const { result } = await modal.closed

if (result) {
    router.delete(`/users/${user.id}`)
}
```

- An instant modal resolves once its page shows, or to the closed modal when the user closed the loading panel first.

- `prefetch(url, options)` loads a modal ahead of time. It takes `method`, `data`, `headers`, `queryStringArrayFormat`, `cacheFor`, `cacheTags`, `onPrefetching`, and `onPrefetched`. A later `visitModal` with the same method, URL, and data opens it without waiting for the server.
- `flushPrefetchedModals('users')` flushes the prefetched modals with that tag, and without arguments every prefetched modal. A visit with Inertia's `invalidateCacheTags` option flushes them as well.
- `useModalStack()` returns `{ stack, visitModal, prefetch, flushPrefetchedModals, closeAll }`, with the modals from bottom to top in `stack`. In Vue, `stack` is a computed ref of the modal instances, so read `stack.value`. In React, `stack` is a new array whenever the stack or one of its modals changes. `closeAll()` runs the before-close callbacks, and `closeAll(true)` skips them and the leave transitions. It needs no provider.

## Confirm and Alert

`confirm` and `alert` open a styled alert dialog, in the look of the starter kits' shadcn/ui AlertDialog, on top of any open modals. Import them from the package, not the browser globals:

```js
import { alert, confirm } from '@inertiaui/modal-vue' // or '@inertiaui/modal-react'

if (await confirm('Delete Wade Warren?')) {
    router.delete(`/users/${user.id}`)
}

const confirmed = await confirm({
    title: 'Delete Wade Warren?',
    description: 'This permanently deletes the user and their posts.',
    confirmText: 'Delete',      // defaults to the confirmText config, 'Confirm'
    cancelText: 'Keep',         // defaults to the cancelText config, 'Cancel'
    variant: 'destructive',     // or 'default'
})

await alert({ title: 'Export started', description: "We'll email you once it's ready.", okText: 'OK' })
```

- `confirm` resolves to `true` once the user clicks the confirm button, and to `false` on Cancel, the Esc key, or a click outside. `alert` resolves once the user dismisses it in any of these ways.
- Both are built on `visitModal(Component)`: the dialog is a component modal with `role="alertdialog"`, the title and description as its `aria-labelledby` and `aria-describedby`, no close button, and the `lg` width. It never opens as a slideover or fullscreen, and Esc and outside clicks always close it, whatever the config.
- Focus starts on the cancel button of a confirm, and on the only button of an alert.
- They need the app set up with `withModal` or `ModalRoot`, and reject before that.
- To ask with your own dialog, such as in a custom UI, set `putConfig('alertDialog', Component)` to a component whose root is a `Modal` or `HeadlessModal`. The `confirm` and `alert` functions, the `confirm` prop of `ModalLink`, and guards then open it with the props `title`, `description`, `actionText`, `cancelText` (`undefined` for an alert), and `variant`. Its action button calls `resolve(true)`, and any other close resolves `confirm` to `false`. In Vue, declare the props. The headless entry has no built-in dialog, so until `alertDialog` is set they ask with `window.confirm` and `window.alert`, the description beneath the title, without the button texts or variant.
- For anything beyond a title, a description, and buttons, open your own component with `visitModal(Component)` and await `modal.closed`.

## Local Modals

A local modal lives in the page instead of behind a URL, such as a confirmation dialog. Declare it with a `name`, and open it with a `#` in front of the name:

```vue
<ModalLink href="#confirm-delete">Delete</ModalLink>

<Modal name="confirm-delete" v-slot="{ close, user }">
    <p>Delete {{ user?.name }}?</p>
    <button type="button" @click="close">Cancel</button>
</Modal>
```

```js
visitModal('#confirm-delete', { props: { user } })
```

The page must render the named `Modal` before it opens. Local modals stack, replace, run before-close callbacks, and support `useModal()` like any other modal. They have no URL, so `navigate` doesn't apply.

`keep-mounted` (`keepMounted` in React) keeps the content of a local modal mounted between opens, so typed filters or a draft survive closing and reopening. While closed, the dialog has the `hidden` attribute, so it's out of the tab order and hidden from assistive technology. It opens again as the same modal with the same `id`, with the props and config of the new visit:

```vue
<Modal name="filters" keep-mounted v-slot="{ close }">
    <input v-model="search" type="search" />
    <button type="button" @click="close">Done</button>
</Modal>
```

## Navigation and History

- `navigate` on `ModalLink`, `visitModal`, `ModalVisit`, or `putConfig('navigate', true)` puts the modal URL in the address bar and gives each modal a history entry.
- Back closes the top modal, and Forward reopens it, at any depth. The page beneath doesn't remount.
- A visit that lands back on the page beneath the modals keeps them open. A visit anywhere else closes every modal, with the `navigation` close reason. A GET visit to another page asks the before-close callbacks first, and a callback that keeps a modal open cancels the visit. Back and Forward ask as well, and go forward again when a modal stays open.
- A visit from a `navigate` modal replaces its history entry, so Back doesn't return to a submitted form.
- Partial reloads and polls of the page beneath go to its own URL while a modal URL shows.

## Direct Visits

A direct visit to a modal URL, such as a refresh, renders the modal at once over a skeleton, then loads the base URL beneath it with a regular Inertia visit. The modal URL stays in the address bar, and the base route runs in its own request with all of its middleware. A base URL that is itself a modal route opens beneath the first modal, up to five levels deep. Without a base URL, the skeleton stays beneath the modal, and closing the modal visits `/`.

The default skeleton is an empty screen with the `im-skeleton` class. To show your layout instead, pass a page component with an empty body. It receives the props of the modal page, including shared data:

```js
import { putConfig } from '@inertiaui/modal-vue' // or '@inertiaui/modal-react'
import AppSkeleton from './Layouts/AppSkeleton.vue'

putConfig('skeleton', AppSkeleton)
```

The `skeleton` prop of `ModalRoot` takes precedence over the option. In Vue, a `skeleton` slot on `ModalRoot` comes between the two, and receives no page props. During SSR, the server renders the skeleton, and the modal opens once the page hydrates.

## Closing Modals

- The close button, the Esc key, and outside clicks close the modal, depending on its configuration. `closeExplicitly` blocks both the Esc key and outside clicks and wins over the other two, `closeOnEscape: false` blocks only the Esc key, and `closeOnClickOutside: false` blocks only outside clicks.
- On touch screens, swiping a slideover toward its edge, or a bottom sheet down, closes it with the `swipe` reason (`swipeToClose`, on by default). Only touch and pen swipe, never a mouse, so mouse drags keep selecting text. A swipe ignores fields, sliders, editable content, selected text, elements with `data-inertiaui-no-swipe`, and content that can still scroll toward the edge. Only `closeExplicitly` and before-close callbacks keep a swiped modal open, and the panel then springs back. A centered modal doesn't swipe unless it shows as a sheet.
- When the Esc key, an outside click, or a swipe doesn't close the modal, because of one of these options or a before-close callback, the panel pulses and the modal emits `close-prevented` with `{ reason, preventedBy }`. The `reason` is `escape`, `outside`, or `swipe`, and `preventedBy` is `closeExplicitly`, `closeOnEscape`, `closeOnClickOutside`, or `beforeClose`. Listen with `@close-prevented` in Vue or `onClosePrevented` in React on `ModalLink`, `Modal`, and `HeadlessModal`, or with the `onClosePrevented` option of `visitModal`.
- `close` from the slot props, a ref, or `useModal()` closes the modal and every modal stacked on it, top first.
- `closeModal()` on the server closes the top modal after a redirect, or more with `levels` or `all`. See [Closing From the Server](#closing-from-the-server).
- `resolve(value)`, or `close(reason, { result: value })`, closes with a result for the opener.
- `form.post(url, closeOnSuccess(options))` closes the modal from the client once the submit succeeds, such as when the controller redirects back without `closeModal()` or returns JSON to `useHttp`. Guards don't ask, and a validation error keeps the modal open.

For unsaved changes, use `guard`. While its callback returns `true`, closing the modal, a visit to another page, and Back or Forward ask the user with the `confirm` config, which defaults to the styled [`confirm` dialog](#confirm-and-alert) with the guard's message as its title, and a reload or closing the tab shows the browser's own dialog (`beforeunload`). A visit the user confirms starts again, and on Back the address bar shows the previous URL while the dialog asks, then returns to the modal's URL when the user stays. Vue removes a guard added during setup when the component unmounts. In React, return it from an effect:

```vue
<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal, useModal } from '@inertiaui/modal-vue'

const form = useForm({ name: '' })

useModal().guard(() => form.isDirty)
</script>
```

```jsx
const modal = useModal()
const form = useForm({ name: '' })

useEffect(() => modal.guard(() => form.isDirty), [modal.id, form.isDirty])
```

For other conditions, register a before-close callback. Returning `false` or calling `cancel()` keeps the modal open, and a callback may return a promise:

```vue
<script setup>
import { useForm } from '@inertiajs/vue3'
import { Modal, useModal } from '@inertiaui/modal-vue'

const modal = useModal()
const form = useForm({ name: '' })

modal.onBeforeClose(({ cancelable, cancel }) => {
    if (cancelable && form.isDirty && !confirm('Discard your changes?')) {
        cancel()
    }
})
</script>
```

```jsx
import { useForm } from '@inertiajs/react'
import { Modal, useModal } from '@inertiaui/modal-react'
import { useEffect } from 'react'

export default function CreateRole() {
    const modal = useModal()
    const form = useForm({ name: '' })

    useEffect(
        () =>
            modal.onBeforeClose(({ cancelable, cancel }) => {
                if (cancelable && form.isDirty && !confirm('Discard your changes?')) {
                    cancel()
                }
            }),
        [modal, form.isDirty],
    )

    return <Modal>{/* ... */}</Modal>
}
```

The opening page may pass `beforeClose` to `ModalLink` or `visitModal` as well. The close reasons are `escape`, `outside`, `close-button`, `swipe`, `back`, `navigation`, `server`, `replace`, `programmatic`, and `error` (the failed request of an instant modal). Before a GET visit to another page, and on Back or Forward, the callbacks run with `navigation` or `back` and `cancelable: true`, so they may keep the modal open. Once the modals really close, and for `server`, `replace`, and `error`, `cancelable` is `false` and `cancel()` does nothing. Visits that submit data don't ask, as they may redirect back. A child modal that stays open keeps its parent open.

## Nested Modals

A `ModalLink` inside a modal opens a new modal on top of it. Only the top modal handles the Esc key, outside clicks, and focus. The modals beneath it take their `stack` style: `cascade` by default, which shrinks them and moves them until their edge shows past the modal in front, or `dim`, `hide`, or `blur`.

- Forms in nested modals submit with Inertia's `useForm` or router. `return back()->closeModal();` closes only the top modal. Don't use Axios for this.
- To hand a value to the parent, such as a created role it should select, close the child with `resolve(role)` or `back()->closeModal(result: [...])`, and read it in the parent from `<ModalLink @close="({ result }) => ...">` (`onClose` in React). Each `ModalLink` receives the result of the modal it opened.
- `closeModal(levels: 2, result: ...)` closes the top two modals and gives the result to the opener of the second one.
- `replace` on `ModalLink` or `visitModal`, or `Inertia::modal()->replace()` on the server, swaps the top modal for the new one, such as for the steps of a wizard. The client option wins over the server.
- `getParentModal()` and `getChildModal()` return the modal beneath or on top, or `null`. A child may call `getParentModal().emit('roleCreated', role)` or `getParentModal().reload({ only: ['roles'] })`.
- The `focus` and `blur` events tell the parent when a child modal opens or closes.

## Event Bus

A modal emits events to the page that opened it. Event names match in kebab case, so `emit('userCreated')` reaches `@user-created` in Vue and `onUserCreated` in React:

```vue
<!-- In the modal -->
<Modal v-slot="{ emit }">
    <button type="button" @click="emit('userCreated', user)">Done</button>
</Modal>

<!-- On the page -->
<ModalLink href="/users/create" @user-created="refresh">Create User</ModalLink>
```

```jsx
// On the page
<ModalLink href="/users/create" onUserCreated={(user) => refresh(user)}>Create User</ModalLink>
```

Listeners named like a standard DOM event, such as `@change` or `onChange`, stay on the `ModalLink` element and never receive modal events, so give modal events other names.

From code, use the `listeners` option of `visitModal`, or `modal.on('userCreated', callback)` on the instance, which returns a function that removes the listener. Listeners are removed once the modal has closed.

## Reloading Props

`reload` reloads the modal's props from its own URL, while the page beneath stays as it is:

```js
reload()
reload({ only: ['permissions'] })
reload({ except: ['roles'] })
reload({ method: 'post', data: { search: 'admin' }, headers: {}, preserveUrl: true })
reload({ onStart, onSuccess: (props) => {}, onError, onFinish })
```

`poll(interval, reloadOptions, { autoStart, background })` reloads on an interval while the modal is open, and returns `{ start, stop }`. Polling stops once the modal closes. With `background: 'pause'`, it skips its reloads while the browser tab is in the background, and reloads at once when the tab shows again after it skipped one. In React, call it in an effect that depends on `modal.id`: `useEffect(() => modal.poll(2000, { only: ['export'] }).stop, [modal.id])`.

## Configuration

Set the defaults with `putConfig`, such as in `app.js`. An object resets the keys it leaves out, while a dot notation key changes one option:

```js
import { putConfig } from '@inertiaui/modal-vue' // or '@inertiaui/modal-react'

putConfig({
    type: 'modal',              // 'slideover' opens every modal as a slideover
    navigate: false,
    useNativeDialog: true,      // false renders a div dialog, which marks the page inert itself
    progress: { delay: 250 },   // or false
    portal: 'body',             // a selector or an element
    skeleton: null,             // a page component
    loading: null,              // the loading panel of instant modals: a component whose root is Modal or HeadlessModal
    alertDialog: null,          // the dialog of confirm() and alert(): a component whose root is Modal or HeadlessModal
    confirm: (message, { modal, reason }) => confirm(message), // asks for guards, may return a promise; the styled confirm dialog by default
    stack: 'cascade',           // how modals beneath another look: cascade, dim, hide, blur, or your own name
    role: 'dialog',             // or 'alertdialog'
    reloadOnClose: false,       // reload what's beneath a modal once the user closes it, or { only } or { except }
    closeLabel: 'Close',        // the close button's text for screen readers
    confirmText: 'Confirm',     // the default button texts of confirm() and alert()
    cancelText: 'Cancel',
    okText: 'OK',
    modal: {
        closeButton: true,
        closeExplicitly: false,
        closeOnClickOutside: true,
        closeOnEscape: true,
        maxWidth: 'lg',
        partClasses: {},        // classes by part, such as { panel: 'p-8', title: 'text-xl' }
        position: 'center',     // top, center, or bottom
        scroll: 'outside',      // the screen scrolls the whole modal
        fullscreen: false,      // fill the screen, without margin, radius, border, or shadow
        fullscreenBelow: false, // or a breakpoint, sm to 2xl, below which it fills the screen
        sheetBelow: false,      // or a breakpoint, sm to 2xl, below which it shows as a bottom sheet
        swipeToClose: true,     // swipe a slideover toward its edge, or a sheet down, to close it
    },
    slideover: {
        closeButton: true,
        closeExplicitly: false,
        closeOnClickOutside: true,
        closeOnEscape: true,
        maxWidth: 'sm',
        partClasses: {},
        position: 'right',      // left, right, top, or bottom
        scroll: 'inside',       // only the body scrolls, between the header and footer
        fullscreen: false,
        fullscreenBelow: false,
        sheetBelow: false,
        swipeToClose: true,
    },
})

putConfig('modal.maxWidth', 'xl')
```

`getConfig('modal.maxWidth')` reads an option, and `resetConfig()` restores the defaults. There is no `appElement` option.

The per-modal props, on `ModalLink`, `Modal`, `HeadlessModal`, or the `config` option of `visitModal`, are `slideover`, `closeButton`, `closeExplicitly`, `closeOnClickOutside`, `closeOnEscape`, `initialFocus`, `finalFocus`, `maxWidth` (`sm` to `7xl`, or `full`), `position`, `partClasses`, `portal`, `blocking`, `stack`, `role` (`dialog` or `alertdialog`), `scroll` (`outside` or `inside`), `fullscreen`, `fullscreenBelow` and `sheetBelow` (`sm` to `2xl`, or `false` to opt out of a configured breakpoint), `swipeToClose`, and `reloadOnClose`. On `ModalLink`, a `role` other than these two stays on the link element. `initialFocus` is a selector of an element in the modal, or an element in it, to focus instead of the `autofocus` element or the first control, and falls back to them when nothing matches. `finalFocus` is a selector or an element on the page to focus once the modal closes, for when the trigger is gone, such as a deleted row, or never existed, such as on a direct visit. Vue templates may write them in kebab case, such as `:close-explicitly="true"`.

A slideover at the `top` or `bottom` spans the width of the screen, ignores `maxWidth`, and takes its height from its content up to `--iui-modal-slideover-max-height`. With `maxWidth: 'full'`, a modal spans the screen minus its margin, and a left or right slideover keeps three quarters of the width. `fullscreen` fills the screen, and `fullscreenBelow: 'md'` does so only on screens narrower than Tailwind's `md` breakpoint, in CSS. Use `scroll: 'inside'` with them so the header and footer stay in view.

`sheetBelow: 'sm'` shows a modal or slideover as a bottom sheet on screens narrower than `sm`: full width, anchored to the bottom, with rounded top corners and a grab handle, as tall as its content up to `--iui-modal-sheet-max-height`, with its body scrolling inside whatever `scroll` says. It follows a media query, so an open modal switches as the screen crosses the breakpoint. Filling the screen wins: `fullscreen` never shows a sheet, and with `fullscreenBelow: 'sm'` and `sheetBelow: 'md'` the modal fills the screen below `sm` and is a sheet from `sm` to `md`. The `confirm` and `alert` dialogs never show as sheets. A sheet on top of another moves the one beneath up, like stacked bottom slideovers.

`reloadOnClose: true` reloads the page beneath once the user closes the modal, or the modal beneath when it's stacked on one, with its `reload` method. `{ only: ['invoices'] }` or `{ except: [...] }` reloads some props. It reloads for the `escape`, `outside`, `close-button`, `swipe`, `back`, and `programmatic` close reasons, not for `navigation`, `server`, `replace`, or `error`, and modals that close together reload what stays beneath them once. Prefer it over `router.reload()` in a `close` handler.

`blocking: false` makes a non-modal dialog. The page stays interactive and scrollable, there is no backdrop, the Esc key works only while focus is inside the dialog, and outside clicks never close it.

## Testing

`assertModal` asserts that a response renders a modal, and optionally its component and base URL. A test request is a direct visit, so the base URL comes from `baseRoute` or `baseUrl`. Pass `null` to assert that there is none:

```php
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('the edit form opens in a modal', function () {
    $user = User::factory()->create();

    $this->get(route('users.edit', $user))
        ->assertModal('Users/Edit', '/users')
        ->assertInertia(fn (Assert $page) => $page
            ->where('user.id', $user->id)
        );
});
```

To assert that a response closes the modal, use Inertia's `assertInertiaFlash` with the `ModalServiceProvider::FLASH_CLOSE` key. Its value is `'top'` for the top modal and `'all'` for every modal. With `levels` above `1` or a `result`, it's an array instead: `['levels' => 2]` or `['all' => true]`, with a `result` key when there is one. Use dot notation to check one part:

```php
use InertiaUI\Modal\ModalServiceProvider;

$this->post(route('roles.store'), ['name' => 'Editor'])
    ->assertRedirect()
    ->assertInertiaFlash(ModalServiceProvider::FLASH_CLOSE, 'top');

$this->post(route('roles.store'), ['name' => 'Admin'])
    ->assertInertiaFlash(ModalServiceProvider::FLASH_CLOSE.'.result.name', 'Admin');
```

For Pest browser tests, `InertiaUI\Modal\Testing\PestModalHelpers` returns selectors by stack position, starting at `0`: `waitForModalSelector`, which matches once the enter animation has finished, plus `modalSelector`, `closeButtonSelector`, `modalContentSelector`, and `slideoverContentSelector`.

```php
use InertiaUI\Modal\Testing\PestModalHelpers;

it('edits a user in a modal', function () {
    visit('/users')
        ->click('Edit')
        ->assertPresent(PestModalHelpers::waitForModalSelector())
        ->assertSeeIn(PestModalHelpers::modalContentSelector(), 'Edit User');
});
```

The dialog of `confirm`, `alert`, and guards is a modal in the stack too, so answer it with `PestModalHelpers::modalSelector($index).' .im-alert-dialog-action'` or `' .im-alert-dialog-cancel'`. A guard's dialog opens one position above the guarded modal. Don't stub `window.confirm` for guards, as they no longer ask with it by default.
