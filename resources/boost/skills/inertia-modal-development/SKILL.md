---
name: inertia-modal-development
description: "Build and change modal and slideover features with inertiaui/modal 4: opening Laravel routes in modals with Inertia::modal(), ModalLink and visitModal, closing modals after form submissions, base routes and browser history, nested, replaced, and local modals, prefetching, before-close callbacks and unsaved-change guards, confirm and alert dialogs, sizes, stack styles, swipe to close and bottom sheets, configuration, theme tokens, headless mode, and tests. Supports Vue and React."
license: MIT
metadata:
  author: Inertia UI
---

# Inertia Modal Development

## Overview

Inertia Modal opens any Laravel route in a modal or slideover. The controller returns `Inertia::modal()` instead of `Inertia::render()`, and the frontend opens the route with the `ModalLink` component or the `visitModal` function. The page component wraps its content in the `Modal` component. This skill covers version 4, which requires Inertia 3.11 or later, Laravel 12 or 13, and Tailwind CSS 4.3 or later.

## When to Activate

- Code uses `Inertia::modal()`, `closeModal()`, `Inertia::closeModal()`, `assertModal()`, `ModalConfig`, or `ModalVisit`.
- Code imports from `@inertiaui/modal-vue` or `@inertiaui/modal-react`, such as `ModalLink`, `Modal`, `HeadlessModal`, `useModal`, `useModalStack`, `visitModal`, `confirm`, `alert`, `withModal`, or `ModalRoot`.
- The user wants to open a page in a modal or slideover, close a modal after a form submission, stack or replace modals, keep a form open with unsaved changes, ask for confirmation in a styled dialog, hand a result back from a closed modal, show a modal fullscreen or as a bottom sheet on phones, or style the modals.

Out of scope: Inertia routing and pages without modals, and non-Laravel backends.

## Workflow

1. Identify the task, such as opening a route, closing after a submission, or configuring the look.
2. Read the matching section of `references/inertia-modal-guide.md`.
3. Write the code for the app's framework, Vue or React, and check it against the rules below.

## Version 4 Rules

Most mistakes come from 3.x habits. These APIs are gone in version 4:

- `renderApp`, `withInertiaModal`, `initFromPageProps`, `ModalStackProvider`, `setPageLayout`, and a layout that renders `ModalRoot`. Set up the app with `withApp: withModal` instead.
- `back_from_modal()`, the `InertiaUI\Modal\Redirector` class, and `config/inertiaui-modal.php`. Laravel's own `back()` returns to the page beneath the modals.
- Axios for forms in nested modals. Submit with Inertia's `useForm` or router, and close with `closeModal()`.
- The `appElement` option, the `@source` line for the package, `Modal::beforeBaseRerender`, `Modal::excludeMiddlewareOnBaseUrl`, the Dusk macros, `modalPropNames`, `useModalIndex`, and `dialogUtils`.

Version 4 also changed these behaviors:

- A redirect back to the page beneath the modals keeps the modals open, so validation errors show in the modal. Close the modal on success with `return back()->closeModal();`, or every modal with `closeModal(all: true)`. A visit to any other page closes every modal.
- Modals default to `maxWidth: 'lg'` and slideovers to `'sm'`.
- A modal request that the server redirects to a non-modal page, such as the login page, renders that page as a regular page, and `visitModal` rejects. A route that returns `Inertia::render` without a redirect still opens as a modal, without a base route.
- Use Inertia's `Inertia::optional()` for lazy props, not `Inertia::lazy()`.

## Core Patterns

### Backend

```php
use App\Models\Role;
use Inertia\Inertia;

// $user is the User model of the route...

return Inertia::modal('Users/Edit', [
    'roles' => Role::pluck('name', 'id'),
    'user' => $user,
])->baseRoute('users.index');
```

`baseRoute()` or `baseUrl()` sets the page that loads beneath the modal on a direct visit, such as a refresh. After a form submission, close the modal from the redirect:

```php
return back()->closeModal();
```

### App Setup

```js
// resources/js/app.js (Vue) or app.jsx (React)
import { createInertiaApp } from '@inertiajs/vue3'
import { withModal } from '@inertiaui/modal-vue' // or '@inertiaui/modal-react'

createInertiaApp({
    withApp: withModal,
})
```

```css
/* resources/css/app.css */
@import 'tailwindcss';
@import '@inertiaui/modal-vue/theme.css'; /* or modal-react */
@import '@inertiaui/modal-vue/shadcn.css'; /* only for apps on a Laravel starter kit */
```

### Opening and Rendering

```vue
<!-- Vue page that opens the modal -->
<ModalLink href="/users/create">Create User</ModalLink>

<!-- Vue modal page component -->
<Modal>
    <h1>Create User</h1>
</Modal>
```

```jsx
// React page that opens the modal
<ModalLink href="/users/create">Create User</ModalLink>

// React modal page component
<Modal>
    <h1>Create User</h1>
</Modal>
```

From code, import `visitModal` from the package in both Vue and React: `visitModal('/users/create', { navigate: true })`. It returns a promise for the modal instance.

## Do and Don't

Do:
- Return `Inertia::modal()` from routes that open in a modal, and give them a `baseRoute()` or `baseUrl()` so direct visits show the right page beneath.
- Use the `navigate` option for modals that should get a URL and a history entry.
- Read the modal's props from the component's props or from `useModal()`. Inside a modal, Inertia's `usePage()` returns the page beneath the modals.
- Render popovers and dropdowns in a modal into `useModal()?.portalContainer`, so they show above the native dialog. In Vue, it's a computed ref: `modal?.portalContainer.value`.
- In Vue, read the state of `useModal()` with `.value` in script, such as `modal.isOpen.value`. `props`, `config`, `index`, `isOpen`, `onTopOfStack`, `shouldRender`, and `portalContainer` are computed refs.
- Import `Deferred`, `WhenVisible`, and `InfiniteScroll` from the modal package in components that render inside modals.
- Change colors, radius, shadow, padding, and widths of every modal with the `--*-iui-modal-*` tokens in CSS. Use `partClasses`, such as `{ panel: 'p-8', title: 'text-xl' }`, for the parts of one modal or one type.
- Ask with `await confirm(...)` from the package, or the `confirm` prop of `ModalLink`, instead of `window.confirm` or a hand-built confirm modal.

Don't:
- Don't use any API listed under Version 4 Rules as gone.
- Don't use `router.visit()` to open a modal. Use `ModalLink` or `visitModal()`.
- Don't call `visitModal()` while a component renders. Call it from an event handler or an effect, as modals open in the browser only.
- Don't set `closeOnClickOutside: false` to also block the Esc key. `closeExplicitly` blocks both outside clicks and the Esc key.
- Don't put `modal` from `useModal()` in the dependencies of a React effect that reloads or polls the modal. `useModal()` returns a new object after every reload, so the effect would run again and again. Depend on `modal.id` instead.

## References

- `references/inertia-modal-guide.md`: the full API for the backend, components, functions, configuration, styling, and testing.
